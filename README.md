# ORY — Simulation des flux de production

Interface de travail pour explorer les ateliers d’une unité de catering aérien,
suivre les départs simulés et préparer des essais de capacité.

**Statut : prototype non calibré.** Le plan provient du fichier de l’unité ;
les vols embarqués et les calculs sont des exemples. Les résultats ne permettent
pas encore de dimensionner les équipes ou de prédire la ponctualité réelle.

## Ouvrir l’application

Ouvrir `index.html` dans un navigateur récent. Aucun serveur, aucune installation
et aucune dépendance réseau ne sont nécessaires à l’utilisation. Conserver les
fichiers JavaScript, CSS et le dossier `moteur` à côté du HTML. Le fond privé
est facultatif ; aucun dossier `assets` n’est nécessaire.

**Deux versions.** La racine est la version 1, stable. `v2/index.html` (en
ligne : `…/v2/`) est la version 2, en construction : une copie complète qui
reçoit les nouveautés (coûts de la main-d’œuvre et des retards, heures sup,
aléas, optimisation). Ses données restent à part ; à la première ouverture,
elle part d’une copie de votre travail, et un bandeau discret dit la date de
cette copie, avec « Reprendre les données de la version 1 ». Voir [docs/V2.md](docs/V2.md).

## 🌐 Ouvrir l'application depuis GitHub (sans rien télécharger)

Le dépôt est **public** et sa branche par défaut est la branche de travail :
**GitHub Pages** peut donc le servir tel quel. À activer une seule fois :

> **Settings** → **Pages** → *Build and deployment* → Source : **Deploy from a
> branch** → Branch : `claude/factory-management-system-b1e0am` → dossier
> `/ (root)` → **Save**. Le site est en ligne au bout d'une minute environ.

Ensuite, chaque `push` republie automatiquement. Les adresses :

| Page | Adresse |
|---|---|
| **Accueil** (point d'entrée, à mettre en favori) | `https://basileseguin-afk.github.io/SIMMMMMSS/accueil.html` |
| Simulateur des flux | `https://basileseguin-afk.github.io/SIMMMMMSS/` |

Pour ouvrir **n'importe quel autre fichier**, reprenez son chemin sur GitHub et
remplacez `github.com/basileseguin-afk/SIMMMMMSS/blob/<branche>/` par
`basileseguin-afk.github.io/SIMMMMMSS/`. Un dossier contenant un `index.html`
s'ouvre sans nommer le fichier.

Le fichier `.nojekyll` à la racine désactive le traitement Jekyll : les fichiers
sont servis tels quels.

**Sans activer Pages**, pour ouvrir un fichier ponctuellement, remplacez
`github.com` par `raw.githack.com` et `/blob/` par rien :
`https://raw.githack.com/basileseguin-afk/SIMMMMMSS/claude/factory-management-system-b1e0am/index.html`
(service tiers, pratique pour un essai, pas pour un usage durable).

> ⚠️ **Le dépôt est public.** Aucune donnée confidentielle ne doit y être
> commitée — voir *Données confidentielles* ci-dessous.

## 🔒 Données confidentielles

Le dépôt est **public**. Le plan de l'unité et les exports de vols **n'y sont
pas** et ne doivent jamais y être commités. Ils se travaillent en local.

| Donnée | Où la mettre | État |
|---|---|---|
| Plan de l'unité (tuiles + classeur source) | `plan-prive/` | ignoré par Git |
| Exports de vols, man-hours, tout classeur | `prive/` | ignoré par Git |

`.gitignore` bloque `plan-prive/`, `prive/`, `*.xlsx`, `vols*.csv`, tout fichier
contenant « winrest », tout `moteur/procede-*.json`,
et les **sauvegardes de l’unité** (`ory-sauvegarde*.json`, `plan-ory-*.json`,
`ateliers-ory.json`, `centre-flux-*.json`, `ory-postes.json`).

### Sauvegarder son tracé

Le plan, les ateliers, les personnes, les flux et la bibliothèque vivent **dans
le navigateur**, et son stockage est cloisonné par adresse : un tracé fait sur
GitHub Pages n’apparaît pas dans un fichier ouvert depuis le disque.
**Sauvegarde** (en haut à droite) **› Tout sauvegarder** réunit tout dans un seul fichier, relu en
entier ou refusé en entier. Ce fichier contient le plan réel : il reste hors du
dépôt. Plusieurs onglets ouverts ne s'écrasent pas : quand un autre onglet
enregistre, celui-ci le dit par un bandeau et n'enregistre plus rien tant qu'il
n'est pas rechargé (correction 14, [§ 11 du banc d'essai](docs/BANC_ESSAI.md)).
L'onglet qui restaure un fichier ou remet l'outil à zéro n'affiche jamais ce
bandeau, et enregistre dès le premier réglage (évolution 53).

Dans la version 1, la barre du haut dit **s'il reste des changements non
sauvegardés** (correction 24 b) : « Sauvegardé à 14:32 », « Non sauvegardé
depuis 14:32 » ou « Jamais sauvegardé », à côté de « Calcul à jour ». Un clic
sur ce bouton fait ce que fait « Tout sauvegarder », sans changer de page.
S'il reste des changements, le navigateur pose sa question avant de fermer
ou de recharger l'onglet.

### Afficher le fond de plan

Créez un dossier `plan-prive/` à la racine et déposez-y les 12 tuiles nommées
`tuile1.png` … `tuile12.png`. Le fond apparaît alors automatiquement.

**Sans ce dossier, l'application fonctionne normalement** : les zones, la
simulation et les indicateurs sont inchangés, seul le fond d'architecte manque.
La case « Fond de plan » ne s'affiche alors pas (évolution 14) : elle n'apparaît
que si les tuiles sont là.
Aucun test ne dépend de ce dossier : celui qui a besoin d'un fond crée une
tuile fictive, hors du dépôt (`tests/plan-fictif.cjs`).

Les **coordonnées** des zones et des tuiles restent dans le code : ce sont des
nombres, pas le dessin. Les **vols embarqués sont fictifs** ; aucun export réel
n'est présent dans ce dépôt.

> **Où en est-on ?** Le [cahier des charges consolidé](docs/CAHIER_DES_CHARGES.md)
> reprend tout ce qui a été demandé, l’état de chaque point et les écarts restants.

## Parcours d’utilisation

Le site raconte une histoire simple, pour qu’une personne qui n’est pas du
métier de l’informatique comprenne ce qu’elle regarde : **vos compagnies
commandent, des équipes préparent chaque commande de service en service, les
vols donnent l’heure, et le site calcule si chaque commande est prête à
l’heure.** L’accueil la raconte en quatre images (évolution 26 f : dans
l’ordre du travail, les compagnies d’abord).

**Le menu** (version 1, évolution 22 a ; évolution 26 f). La **barre latérale**
montre toutes ses entrées, sans partie à ouvrir ni mention « Plus » :
l’accueil en tête, puis deux blocs.

| Bloc | Entrées |
|---|---|
| en tête | Accueil |
| **Lire** | Synthèse, En direct, Planning, Période (seulement avec un programme daté), Détails (quatre onglets), Comparer |
| **Régler** | Commandes, Services et équipes, Chemins, Programme des vols, Planche retour, Réglages, Contrôles — dans l’ordre du travail, sans sous-groupes |
| en bas | Fichiers |

Une entrée est une page, ou un **groupe** de pages qui se suivent en onglets
internes, en tête de page : « Détails », et — en attendant leur fusion par les
parties suivantes de l’évolution 22 — « Services et équipes » (six pages),
« Chemins » (cinq) et « Contrôles » (deux). Aucune page n’a disparu ; chacune
garde son identifiant, et ses anciens noms se cherchent toujours par
« Aller à… », comme le nom des parties d’avant (« Résultats », « Équipes »,
« Sauvegarde »).

L’application **s’ouvre sur la Synthèse** quand une journée se calcule ; sinon
sur l’**accueil**, que son entrée, en tête du menu, et la marque rouvrent à
tout moment. L’accueil guide dans l’ordre du travail (évolution 26 f), une
rangée par étape : les compagnies et leurs commandes, les services et leurs
équipes, les chemins, les contrôles, le programme des vols, puis lire le
résultat. Chaque rangée dit son état en clair (✓ fait, · à faire,
~ provisoire — des chiffres d’exemple, par exemple —, ! à vérifier, réservé
aux vrais problèmes) et mène à sa page ; au-dessus, ce qu’il y a « à faire
ensuite » (sur une unité vide : « Ajouter une première compagnie »).

La **pastille des problèmes** est sur l’entrée « Contrôles », et nulle part
ailleurs : elle compte les points bloquants et à corriger de toute l’unité,
jamais les informations. Au pied de la barre : **Fichiers** et le thème (le
bouton **Problèmes** a rejoint « Contrôles », évolution 22 d). La version 2,
gelée, garde le menu d’avant : cinq parties, celle qui est ouverte dépliant
ses pages.

**Fichiers** (version 1, évolution 22 e), en bas du menu, réunit tous les
fichiers. **En haut**, « Tout sauvegarder » et « Restaurer un fichier », la
date de la dernière sauvegarde (une préférence du navigateur, hors du
fichier) et les limites du calcul. **Dessous, le tableau des classeurs** :
une ligne par classeur — le programme des vols, les retours, les équipes et
les chemins, les horaires, les équipes et leurs horaires, les temps par vol
(vue d’ensemble, service par service), les résultats de la journée, ceux de
la période, les liens entre services — et trois colonnes : « Importer »,
« Exporter », « Classeur vide à remplir » ; « sans objet » quand le sens
n’existe pas. Un export qui ne peut pas se faire (une période à relancer,
une planche vide) est grisé, et dit pourquoi. **Les boutons d’import et
d’export ont quitté la tête des autres pages** : chacune garde un seul lien
discret vers « Fichiers ». L’import des vols reste aussi sur « Programme ».
La page tient dans l’écran : le tableau défile seul.

**Lecture seule** (version 1, évolution 22 f) : un interrupteur, en bas du
menu, entre « Fichiers » et le thème. En marche, les résultats se lisent et
le paramétrage est verrouillé :

- le bloc « Régler » du menu se replie en une ligne, « Paramétrage
  verrouillé », et ses pages ne s’ouvrent pas — ni par un lien, ni par
  « Aller à… », ni par le nom d’une page d’avant ; la page le dit. L’accueil
  replie le bloc de même ;
- « Contrôles » se lit (évolution 23 d) : la page reste au menu, sous
  « Lire », avec sa pastille ; ses boutons vers un réglage sont grisés (voir
  plus bas) ;
- un lien d’un résultat vers un réglage est grisé et dit « Paramétrage
  verrouillé » ;
- dans « Fichiers », « Restaurer un fichier » et tous les « Importer » sont
  grisés, avec la raison ; « Tout sauvegarder », les exports et les
  classeurs vides marchent ;
- les pages de résultats restent intactes ; les quelques gestes qui y
  changent un réglage ne se montrent plus (ajouter ou retirer une commande,
  les étapes de chaque commande, mettre en place le handling, disposer les
  zones, les stockages d’un service, modifier le plan) ; le calage sur le
  réel, qui garde des réglages, attend ; « Annuler » et « Rétablir » sont
  éteints.

C’est une préférence de ce navigateur, gardée comme le thème (clé
`ory-ui-lecture-seule`) : hors des données, hors de la sauvegarde ; elle
survit au rechargement. À l’arrêt, tout revient. Sans elle, rien ne change.

**Le plan hors de l’écran** (version 1, évolution 23 a). Le plan de l’unité
ne sert pas au calcul : ni la page qui le dessine, ni la vue qui rejoue la
journée dessus. Ils quittent l’écran, pas l’application.

- **Le menu a treize entrées** (quatorze avant) : dans « L’unité », il reste
  « Services et équipes » et « Chemins ».
- **La page du plan** garde ses données et son éditeur. Elle s’ouvre par
  « Aller à… », et par un lien discret, « Placer ce service sur le plan »,
  en bas des « Réglages avancés » d’un service. « Voir sur le plan » et « Le
  déplacer sur le plan » quittent la fiche.
- **« En direct » s’ouvre toujours en relief** : le choix « En relief / À
  plat » n’est plus sur la page. La vue à plat s’ouvre par « Aller à… »
  (« En direct, à plat »), et nulle part ailleurs ; l’entrée « En direct »
  ramène au relief.
- En lecture seule, la page du plan reste verrouillée ; la vue à plat, qui
  se lit, s’ouvre.

Une sauvegarde d’avant se restaure telle quelle : ses services et son plan
sont intacts. Sans rien d’autre, aucun calcul ne change.

**La barre « Journée de vols »** (version 1, évolution 23 b). Avec un
programme daté, la barre du jour — son sélecteur, « Simuler la période » —
ne s’affiche que là où le jour compte : sur les pages du bloc « Lire », sur
« Programme », « Retours » et « Contrôles ». Elle n’est plus sur « Services
et équipes », « Chemins », « Liens entre services », « Réglages »,
« Fichiers » ni sur le plan, où elle prenait une bande de l’écran sans
servir. Depuis l’évolution 44 (a), elle n’est plus sur « Période » non plus,
qui lit toute la période (`jour: false` dans `onglets.js`) : son en-tête dit
l’état de la période. Le jour choisi se garde d’une page à l’autre, « Période »
comprise. Sans programme daté, rien ne change.

**Les fournisseurs** (version 1, évolution 24 a ; depuis l’évolution 33, ils
se règlent commande par commande, dans la fiche d’une commande : le tableau
« Qui se fournit où » décrit ci-dessous n’existe plus, voir « Les fournisseurs
se règlent commande par commande »). Un fournisseur est un
service de mise à disposition où rien n’arrive : aucun lien n’y entre, dans
aucun chemin (le magasin, la réception). Être son client ne dépend pas du
chemin : ses clients se cochent **une fois pour toute l’unité**, dans
« Chemins », par l’entrée « Fournisseurs » — à part, au-dessus des chemins —,
qui ouvre le tableau « Qui se fournit où » (une ligne par service, une colonne
par fournisseur). Cocher un service écrit le lien « fournisseur → service »
dans chaque chemin où il est une étape ; décocher le retire de tous ; une
étape ajoutée ensuite à un chemin reçoit aussitôt les liens de ses
fournisseurs. Une sauvegarde d’avant s’ouvre sans qu’aucun lien ne bouge : un
client qui ne l’est que dans une partie des chemins s’affiche « en partie :
n chemins sur m », avec « Partout » et « Nulle part », et « Contrôles » le dit
en information. **Le calcul ne change pas** — il lit toujours les liens des
chemins ; la liste de ce qui est coché se garde avec les équipes
(`fournisseurs`, dans `ory-ateliers-v1`). Avec un fournisseur toujours ouvert,
un client de plus ne change aucune heure ; avec un fournisseur à horaires, il
attend son ouverture, et c’est voulu. Le détail est dans
`docs/CAHIER_DES_CHARGES.md` (« Les fournisseurs »). `fournisseurs.js` est un
module de la version 1 : `parcours.js` et `unite.js`, communs avec la
version 2, ne sont pas modifiés.

**Le contrôle de la correction 23.** `tests/captures-correction-23-browser.cjs`
fait les captures de contrôle, sur une unité fictive, à 1 366 × 768 et
1 920 × 1 080 : le Planning qui garde le jour de travail choisi (a),
« Détails › Heures sup et renforts » avec des heures sup et des renforts (b),
« Contrôles » avec une commande sans équipe à trois étapes puis la fiche
ouverte par son bouton (c), la fiche d’un service par compagnie et son encart
« Lié au handling » (e), « Tous les temps par vol » (g), « Chemins » (j).
Chacune est vérifiée (sa taille, ce qu’elle montre, la fenêtre qui ne défile
pas, aucun texte sous 13 px) ; elles sont gardées hors du dépôt
(`ORY_CAPTURES=… node tests/captures-correction-23-browser.cjs`).

**Le contrôle de l’évolution 24.** `tests/captures-evolution-24-browser.cjs`
fait les captures de contrôle, sur une unité fictive, en clair et en sombre,
aux deux tailles : « Chemins » sans et avec les fournisseurs sur le schéma,
la ligne des fournisseurs, la fiche d’un fournisseur (le tableau « Qui se
fournit où », jusqu’à l’évolution 33). Elles sont
gardées hors du dépôt (`ORY_CAPTURES=… node
tests/captures-evolution-24-browser.cjs`).

**Le schéma sans les fournisseurs** (version 1, évolution 24 b). Le schéma
d’un chemin ne dessine plus les fournisseurs ni leurs liens — sur une vraie
unité, près d’un tiers des liens d’un chemin. Une étape cliente porte une
pastille au nom de son fournisseur ; une ligne qui se lit, « Fournisseurs de
ce chemin : … », et « Régler les clients », qui ouvre l’entrée
« Fournisseurs ». Le compte d’un chemin distingue les deux : « 12
commandes · 8 étapes · 2 fournisseurs ». L’interrupteur « Montrer les
fournisseurs sur le schéma », éteint par défaut, redonne le dessin complet :
leurs liens s’y lisent, en pointillé, sans s’y modifier — un geste dessus
mène au tableau. C’est une préférence d’affichage
(`ory-ui-chemins-fournisseurs`), hors de la sauvegarde. `graphe.js`, commun
avec la version 2, n’est pas modifié.

Correction 23 (j), deux retouches :

- **La pastille dit le nom entier du fournisseur**, jamais coupé par « … ».
  Un nom court garde sa place, à droite du rond de l’étape ; un nom plus long
  prend la largeur de la case ; s’il n’y tient pas, il passe à la ligne, entre
  deux mots (deux lignes, davantage pour un nom très long). Deux pastilles
  larges se posent l’une sous l’autre. Le rond de l’étape reste par-dessus :
  tirer un lien se fait comme avant. Sous la dernière rangée, le dessin
  s’allonge de ce qu’il faut.
- **La ligne « Fournisseurs de ce chemin : … », son lien et l’interrupteur
  sont au-dessus du schéma**, dans l’en-tête du chemin, sous son nom et son
  compte. Sous le schéma, ils étaient hors de l’écran à l’ouverture d’un long
  chemin : à 1 366 × 768, l’interrupteur se voit maintenant sans défiler.

**Le schéma d’un chemin** (version 1, évolution 23 c). Dans « Chemins », le
schéma ne se réduit plus pour tenir dans son cadre : il s’affiche à la taille
où son plus petit texte fait 12 px à l’écran, et, plus grand que son cadre,
il y défile. « Tout voir », dans sa barre d’outils, le réduit à la demande
pour qu’il tienne entier ; « Taille lisible » y revient ; un chemin court,
qui tient déjà, n’a pas ce bouton. La barre d’outils (« Ajouter une étape »,
« Réorganiser », « Tout voir », « En ligne ») est au-dessus du cadre, plus
sur le dessin. `graphe.js` et `graphe.css`, communs avec la version 2, ne
sont pas modifiés : `chemins-page.js` règle l’échelle du dessin
(`echelleSchema`), `chemins-page.css` place la barre.

**« Contrôles » en lecture seule** (version 1, évolution 23 d). Celui qui lit
les résultats doit savoir s’il reste des points à corriger : en lecture
seule, « Contrôles » n’est plus verrouillée avec le reste du paramétrage.
Elle reste au menu, à la suite des entrées de « Lire », avec sa pastille ;
l’accueil, le fil d’Ariane et « Aller à… » la rangent de même. La page
s’ouvre et se lit en entier : la ligne d’état, les trois colonnes, chaque
point. Ses boutons « Régler dans… » (qui mènent à une page verrouillée) et
« C’est voulu » (qui retient un choix) sont grisés, et leur raison,
« Paramétrage verrouillé », se lit à leur suite ; « Voir dans Synthèse », qui
mène à un résultat, marche. Aucun bouton de la page ne change un réglage.
Hors lecture seule, rien ne change.

**« Réglages » : une liste à gauche, une fiche à droite** (version 1,
évolution 23 e). La page alignait tous les réglages de la simulation dans une
seule colonne, sur plusieurs écrans. Elle prend le rangement de « Services et
équipes » :

- à gauche, la liste de ses sections, par leur titre d’aujourd’hui : Horaires
  des vols, Retours des vols à la plonge, Matériel en boucle, Rythme de
  travail, Pauses et présence, Heures supplémentaires, Renforts, Ordre des
  lots, Repas spéciaux par cabine, Seuils d’alerte ;
- à droite, la section choisie, seule, sur toute la largeur. La page tient en
  un écran : la liste et la fiche défilent seules, au besoin. La section
  choisie se retient dans ce navigateur (clé `ory-ui-reglages-section`, une
  préférence d’affichage, hors de la sauvegarde) ;
- les réglages rares d’une section sont à sa suite, sous le titre « Réglages
  avancés » (repliés jusqu’à l’évolution 36) : le délai après atterrissage et
  le sale de la veille (retours) ;
  les efficacités, le délai d’arrivée et les heures supplémentaires d’un
  renfort (renforts) ; l’occupation et la durée maximale d’un stock (seuils) ;
- aucun résultat sur la page : le bilan du matériel (revenu des vols, lavé,
  emporté, reste propre, plus bas niveau, attente de matériel) se lit dans
  « Détails › Stocks et retours », sous « Le matériel en boucle » ; la page y
  mène par un lien ;
- sous la liste : où se règle ce qui est propre à une équipe, et « Remettre
  les temps par vol d’exemple ».

Chaque champ d’avant est là, à un seul endroit, écrit par qui l’écrivait :
`reglages.js` (commun avec la version 2) n’est pas modifié. Aucun calcul ne
change, ni le format de la sauvegarde.

**« Tous les temps par vol » : le tableau revient** (version 1, correction
23 g). L’évolution 22 (b) avait sorti de l’écran le tableau qui montrait
d’un coup tous les temps par vol ; il servait à saisir vite des dizaines de
valeurs. Dans « Services et équipes », la liste de gauche a une entrée à
part, au-dessus des services, sous « Pour toute l’unité » — comme
« Fournisseurs » dans « Chemins ». Elle ouvre à droite le tableau d’avant :
un bloc par compagnie, une colonne par service, sa recherche par compagnie,
sa légende, « Par vol » ou « Sur la journée ». Il défile dans son cadre, ses
deux rangées d’en-tête et sa première colonne figées, sans faire défiler la
fenêtre ; sa longue explication est derrière son « ? ». « Annuler » et
« Rétablir » sont ceux de la barre du haut, comme pour toute la page.
**C’est une exception voulue à « une chose se règle à un seul endroit »** :
une seconde vue des mêmes champs que la section « Ses temps par vol » de
chaque fiche — une valeur changée ici se lit là-bas, et l’inverse ; la même
valeur changée d’un côté ou de l’autre donne la même sauvegarde. « Aller
à… » : « Temps par vol » ouvre cette entrée (« Temps par vol par service »
mène toujours à la section d’une fiche). L’import et l’export du classeur
restent dans « Fichiers ». En lecture seule, comme le reste de « Régler ».
Le panneau est celui de `reglages.js` (commun avec la version 2, non
modifié) : la version 1 le gardait hors de la page, elle le pose dans la
sienne.
**Depuis l’évolution 28 (e)**, ce tableau est le récap des temps de
« Commandes » : une rangée par commande de la liste ; l’entrée « Tous les
temps par vol » et « Aller à… » y mènent (voir « La fiche d’une commande »).

**« Programme » et « Retours » : l’essentiel en un écran** (version 1,
évolution 23 f). Après un import daté, le compte rendu écrivait le nombre de
vols de chaque jour en une longue phrase, et repoussait le tableau des vols
sous l’écran. Maintenant :

- le compte rendu tient en deux lignes : le fichier et son format ; puis la
  période, le nombre de jours et de vols, la fourchette par jour (« Du
  03/03/2031 au 01/04/2031 : 30 jours, 660 vols (480 départs, 180 retours),
  22 par jour. »). Un jour sans vol se lit à la suite, sans rien déplier ;
- le détail jour par jour est replié sous « Le détail jour par jour » : il
  porte les phrases d’avant, mot pour mot ;
- la page ne défile plus : le tableau des vols du jour occupe le reste de
  l’écran et défile dans son cadre, en-tête figé. À 1 366 × 768, les six
  premiers vols du jour se voient sans défiler ; « Formats reconnus » est à
  la suite des boutons (depuis l’évolution 34, derrière le « ? » de la page) ;
- « Retours » suit la même forme : la planche défile dans son cadre, en-tête
  figé, sous deux lignes au plus.

Un programme sans date garde sa phrase (« n lignes importées… »). Aucun
calcul ne change ; `moteur/periode.js`, qui écrit le détail, n’est pas
modifié.

**Partout : un texte lisible, un écran, moins de mots** (version 1,
évolution 23 g). Trois règles, que toute page du menu tient aux deux tailles
de référence, et qu’un test parcourt (`docs/DESIGN_SYSTEM.md`, « Les trois
règles d’une page ») :

1. aucun texte sous 13 px, résultats compris ; dans un dessin (un schéma, un
   graphique, la scène en direct), 12 px au moins à l’écran ;
2. la fenêtre ne défile pas, ni la page : seules défilent ses zones — une
   liste, une fiche, un tableau —, une par colonne, jamais l’une dans
   l’autre ;
3. les colonnes prennent la largeur : plus de page dans une demi-largeur.

Ce qui change à l’écran : les textes de 11 et 12 px passent à 13 px, partout
(le menu, les tableaux, les étiquettes, les unités des champs) ; sur la
Synthèse, les phrases de la journée restent en tête et le reste défile dans
sa zone, la légende du tableau des services passe derrière « Comment lire ce
tableau » ; « Détails › Commandes » a son tableau dans un cadre, en-tête
figé ; « Détails › Vols » garde ses comptes en tête ; le planning prend la
hauteur qui reste ; « Comparer », « Période » et « Détails › Heures sup et
renforts » vont d’un bord à l’autre ; « Postes de travail », vide, dit « sans
limite » en entier ; chaque page a une phrase d’introduction au plus. Aucun
calcul ne change.

Correction 23 (i) : **dans « Période », l’en-tête du tableau jour par jour
reste figé.** Le tableau défile dans son cadre, comme avant l’évolution 23 :
sa première rangée (« Jour de travail », « Unité », les services) et sa
première colonne (les jours) restent en place pendant le défilement. Le cadre
n’est jamais plus haut que la zone de la page : il s’y voit en entier ; la
zone défile encore, pour la courbe au-dessus (« Réel et calage », dessous
jusqu’à l’évolution 29 d, s’ouvrait ensuite dans un panneau à côté du
tableau ; depuis l’évolution 32, il est dans la page « Calage »).
Une période courte ne défile pas. C’est la seule zone qui défile dans une
autre (`docs/DESIGN_SYSTEM.md`, règle 2) : un en-tête ne se fige que dans le
cadre qui défile.

Correction 23 (b) : « Détails › Heures sup et renforts » est mise en forme
comme les trois autres onglets. Ses deux cartes (« Heures supplémentaires »,
« Renforts ») ont une marge intérieure, une bordure fine et le rayon d’une
carte (8 px alors ; 14 px depuis l’évolution 25)
(`docs/DESIGN_SYSTEM.md`) : plus de titre ni de tableau collé au bord. Leurs
tableaux de trois colonnes ne s’étirent plus sur toute la largeur : chaque
colonne prend la largeur de son contenu, les nombres à droite. Le titre de la
page (« Détails ») et sa phrase sont au-dessus de la rangée d’onglets, comme
sur les autres pages.

**L’étape C de l’audit : alléger** (version 1, évolution 23) — un écran par
page, un texte lisible, rien d’affiché qui ne serve pas — est résumée dans
`docs/CAHIER_DES_CHARGES.md` (§ 9) ; ses trois règles sont dans
`docs/DESIGN_SYSTEM.md` (§ 5, « Les trois règles d’une page »).
`tests/pages-menu-browser.cjs` les vérifie sur chaque page du menu, et
`tests/captures-evolution-23-browser.cjs` en fait les captures de contrôle
(le menu, « Chemins », « Réglages », « Programme », « Contrôles » en lecture
seule, la Synthèse ; en clair et en sombre, aux deux tailles).

**Les pages « Lire » tiennent la charte** (version 1, évolution 29) : la
Synthèse, En direct, le Planning, la Période et Comparer tiennent le budget
de `docs/CHARTE_INTERFACE.md` (règle 8) : une phrase d’explication, le reste
derrière un « ? », aucune section à déplier, douze boutons et sept colonnes au
plus (huit pour la Synthèse). Ce qui sert à chaque visite reste sur la page ;
le reste s’ouvre dans un panneau, à côté : le panneau d’un service de la
Synthèse et « Tout le détail » ; « En ce moment », fermé à l’arrivée sur la
scène en relief, et une ligne qui résume l’heure rejouée ; le panneau d’une
barre du Planning, « Tableau des équipes » et « ? » ; le détail d’un jour de
la Période, « ? » et « Réel et calage » (depuis l’évolution 32, la page
« Calage ») ; le « ? » de Comparer. Rien ne se
perd : ce qu’une page montrait et ne montre plus se lit dans un de ses
panneaux, avec la même valeur. La légende d’« En direct » reste dans le coin
de la scène. Le détail, page par page : `docs/CAHIER_DES_CHARGES.md`, § 9 ;
les captures de contrôle : `tests/captures-evolution-29-browser.cjs`. Aucun
calcul ne change.

**Le rangement d’ensemble** (version 1, évolution 22) — le menu en deux
blocs, ce que chaque page d’avant est devenue, la règle des nouvelles pages
(la liste à gauche, la fiche à droite, sur un écran de portable) — est décrit
dans `docs/CAHIER_DES_CHARGES.md` (§ 9) et `docs/DESIGN_SYSTEM.md` (§ 5).
`tests/captures-evolution-22-browser.cjs` en fait les captures de contrôle.

**Contrôles** (version 1, évolution 22 d) réunit deux pages et un panneau —
« Prêt à simuler ? », « Contrôles détaillés » et le panneau « Problèmes ».
En tête, **une ligne d’état** : « Le calcul est à jour » (ou « Rien à
calculer », ou « Le calcul est arrêté par un point bloquant »), **le dernier
réglage changé et son heure**, et un lien vers la Synthèse. Dessous, **trois
colonnes** : « Bloquant », « À corriger », « Information » — les mêmes avis
qu’avant, au même niveau ; une colonne vide le dit en une phrase. **Chaque
avis a un bouton nommé par sa destination** (« Régler dans Chemins », « Régler
dans Services et équipes », « Voir dans Synthèse » pour une information), qui
mène à la page **et à l’endroit** où il se règle : le tableau de l’étape et sa
commande dans « Chemins », la fiche de l’équipe ou du service (ses temps par
vol dépliés) dans « Services et équipes », les services supprimés, « Liens
entre services », « Programme des vols ». Une compagnie qu’aucun handling ne
charge a aussi **« C’est voulu »**. **Au-delà de trois, les informations sont
repliées.** La page tient dans l’écran : chaque colonne défile seule. Les
noms d’avant (« Prêt à simuler ? », « Contrôles détaillés », « Problèmes ») se
cherchent toujours par « Aller à… » et mènent ici. Le dernier réglage changé
est une préférence du navigateur, hors de la sauvegarde. Ce que le calcul lit
des liens entre services (ce que portait « Contrôles détaillés ») se lit
avec eux, dans « Liens entre services », sous le diagramme, dans un repli
qui s’ouvre de lui-même quand ces liens servent (une commande sans chemin).

**Chaque point dit quoi faire, et son bouton mène à l’endroit exact**
(version 1, correction 23 c) :

- **Un point nomme ce qui est en cause** : les commandes ou les compagnies,
  quatre au plus, puis « et n autres ». Le point bloquant ne dit plus
  « 2 compagnies n’ont personne à… » mais « NORD et SUD n’ont personne à
  « Armement » ».
- **Un point qui porte sur plusieurs services a un bouton par service**, au
  nom du service ; chacun ouvre la fiche de ce service.
- **Dans la fiche d’un service, l’encart « à compléter » nomme** les
  compagnies ou les commandes. Chaque nom se clique : il ouvre l’endroit
  exact — la case à cocher, dans la fiche de l’équipe ; le champ du temps par
  vol —, mis en évidence, le clavier dessus. Une ligne qui n’a qu’un endroit
  (« Ajouter une équipe », une équipe qui ne prépare rien) se clique en
  entier. Quand le service a plusieurs équipes, la case s’ouvre dans celle
  qui prépare déjà le plus de commandes de la même compagnie (à défaut, la
  première) ; le nom le dit au survol.
- **Le clavier suit le bouton** : après « Régler dans Chemins », il est sur le
  choix de l’équipe de la ligne ; après un point d’une équipe, sur la case de
  la commande ou le champ en cause ; pour un lien de fournisseur, sur sa case
  dans la fiche d’une commande (avant l’évolution 33, sur le tableau « Qui se
  fournit où ») ; pour ce que la journée montre dans un
  service, sur la ligne de ce service dans la Synthèse. Il ne reste jamais sur
  le bouton qu’on vient de quitter.
- **Une même commande sans équipe à deux étapes ou plus de son chemin** : ses
  points se regroupent en un seul, « <commande> n’a pas d’équipe à n étapes du
  chemin <nom> », qui nomme ces étapes et dit quoi faire — elle suit ce chemin
  par défaut, celui de sa classe : s’il n’est pas le sien, lui en donner un
  autre. Deux boutons : « Choisir ses équipes » (la première étape en cause)
  et « Lui donner un autre chemin » (la section « Qui le suit » du chemin, le
  clavier sur le chemin de cette commande). Le niveau ne change pas ; le
  nombre de points baisse, la pastille suit. Des commandes du même chemin,
  sans équipe aux mêmes étapes, font un seul point. La page garde le plus
  petit nombre de points qui dise tout — un par étape, ou un par groupe de
  commandes ; à égalité, par étape, comme avant : il n’y a jamais plus de
  points qu’avant.
- **« Vos services et leurs équipes » ne se répète pas** : le point ne
  s’affiche pas quand chacun de ses services est déjà cité par un autre point
  à régler de la page.

En version 2, **Problèmes** est le seul compte de ce qui reste à faire (refonte du 09/10) :
il s’ouvre à côté de la barre et range chaque problème en trois niveaux — **à
corriger** (un point que le calcul refuse, un service supprimé encore cité),
**à compléter** (les étapes à faire de « Prêt à simuler ? »), **ce que la
journée montre** (retards, postes trop courts). Chacun mène à la page où il
se règle ; celui d’un service, à sa fiche. Les nombres des pages en dérivent. Les pages principales
d’abord ; les **outils fins** du sujet (ceux qu’on ouvre rarement) suivent, en
plus discret, après la mention **« Plus »** — il n’y a plus de partie cachée
« Outils avancés ». Toute page s’atteint en deux clics : sa partie, puis
elle. La dernière page ouverte de chaque partie est retenue.

La **barre du haut** dit où l’on est (le fil d’Ariane : la partie, qui mène à
sa première page, puis la page ; en version 1, depuis l’évolution 46, le groupe
du menu, « Lire » ou « Régler », qui mène à sa première page ; depuis l’évolution 48, un lien souligné comme les autres), que le **calcul est à jour** (il se refait à
chaque changement ; son point bat une fois quand il vient de suivre ; un clic
mène à la synthèse), ouvre **la palette « Aller à… »** et porte **un seul
Annuler / Rétablir**. La palette (**Ctrl K**, ⌘ K sur Mac) : quelques lettres,
sans accents ni majuscules, et elle propose une page, un service, une équipe,
une commande (« af eco » : AF · Économie) ou un geste (rejouer la journée,
annuler, les problèmes, le thème, exporter les résultats) ; les flèches
choisissent, Entrée ouvre, Échap ferme. La touche **?** (hors d’un champ)
ouvre la **fiche des raccourcis** ; sur la page « En direct », **Espace** lit
la journée ou la met en pause. Les mouvements sont courts (une page qui arrive,
une fenêtre qui s’ouvre) et s’arrêtent quand le système demande de réduire
les animations. Annuler / Rétablir
agit sur ce que la page ouverte modifie (les cases, chemins et équipes ; le
barème ; les heures de travail ; les liens ; le plan pendant son édition).
**Ctrl Z** (⌘ Z) annule, **Ctrl Maj Z** ou **Ctrl Y** rétablit, hors d’un
champ de saisie, qui garde sa propre annulation. Ce qui vient de se passer
s’affiche en **notification**, en bas à droite, quelques secondes, avec
**« Annuler »** quand le geste se défait : supprimer une case, importer un
classeur, changer la nature d’un service se font sans question, et
s’annulent d’un clic. Une **question** du site reste pour ce qui ne se défait
pas : restaurer une sauvegarde, recharger la démo, supprimer un service qui
porte des équipes. Au pied de la barre latérale,
**Thème sombre** passe l’interface en sombre (le dessin du bâtiment aussi) :
une préférence de ce navigateur, qui ne touche à aucune donnée. Sous elle, une phrase dit ce
que la page montre, et ses outils (exporter, importer) se rangent à droite ;
chaque export dit ce qu’il contient. Pendant l’édition du plan, la barre
latérale se replie sur ses pictogrammes et attend qu’on la termine.

**Le vocabulaire.** Chaque vol **commande** ses repas : une **commande** par
compagnie et par classe (« AF · Business », 88 passagers), pour la journée.
Chaque chiffre dit son unité (vols, commandes, services) et son moment (« à
07:00 », « sur toute la journée »). Ce qui n’est pas encore rempli est gris ;
le rouge ne sert qu’aux retards.

1. **Vols** — ce qu’on importe.
   - *Programme des vols* : importer le programme (un seul bouton, qui reconnaît le format du
     fichier), ou garder les vols d’exemple ; d’où viennent les vols est dit en tête, et le
     tableau des vols du jour est sous l’import (évolution 19 e).
   - *Planche retour* : quand chaque vol revient à l’unité, pour la plonge.
2. **Chemins** — par où passe chaque commande.
   - *Chemins* (version 1, évolution 22 c : la page réunit cinq pages
     d’avant) : **à gauche, la liste des chemins**, avec pour chacun son
     nombre de commandes et d’étapes — les chemins que suivent des classes,
     leurs variantes, puis les chemins à part (celui d’une seule commande) ;
     en tête, « Ajouter un chemin » ; en bas, « Toutes les commandes ont un
     chemin », ou le nombre de celles qui n’en ont pas, avec un lien qui les
     montre (chacune y choisit son chemin ; les liens entre services ne
     s’ouvrent que de là). **À droite, le chemin choisi** : son nom,
     « Dupliquer », « Supprimer », puis **ses étapes en cases reliées**, dans
     l’éditeur d’avant (ajouter une étape, tirer un lien, retirer,
     réorganiser). **Un clic sur une étape montre, dessous, le tableau
     « commande, équipe à cette étape, temps par vol »** : l’équipe d’une
     commande se choisit là (aucune, une équipe du service, une nouvelle) ;
     **le nom d’une équipe mène à sa fiche**, dans « Services et équipes », où
     elle se règle ; une commande sans équipe à cette étape est « à
     corriger » ; le temps par vol se lit, et se règle dans la fiche du
     service. Repliées : « Qui le suit » (ses classes, ses exceptions, le
     chemin de chacune de ses commandes, une variante pour l’une d’elles) et
     « Commandes exclues et ajoutées » (depuis l’évolution 35 : trois vues,
     « Schéma », « Qui le suit », « Commandes retirées », sans repli). « Suivre ces commandes dans les
     résultats » mène à « Détails › Commandes ». La page ne défile pas :
     chaque colonne défile seule ; texte de 13 px au moins. **« Chemins »
     est une seule entrée du menu, sans onglets internes** (c2) : « Vue
     d’ensemble », « Chemin d’une commande » et « Étapes de chaque commande »
     ne sont plus des pages en version 1. Leurs noms se cherchent toujours
     par « Aller à… » et mènent ici, au bon endroit (la liste, ou une étape
     ouverte), comme un lien vers l’une d’elles ou la page que le navigateur
     avait retenue ; le chemin d’une commande, demandé depuis une équipe ou
     un tableau, s’ouvre ici sur son étape, la commande en évidence. **Il n’y
     a plus qu’un éditeur de chemin dans l’application.** Dans le tableau
     d’une étape, « Relier à… » relie deux étapes sans la souris ; dans un
     service encore sans équipe qui sert toutes les commandes (handling, mise
     à disposition, plonge), « + » crée l’équipe du service, pas celle d’une
     commande.
   - *Vue d’ensemble* (**en version 2 seulement** depuis l’évolution 22 c —
     en version 1, la liste des chemins de « Chemins » en tient lieu) : tous les chemins d’un coup d’œil, comme un plan de
     métro. Une colonne par flux (puis les variantes et les chemins à part),
     avec sa couleur, ses commandes et ses classes ; une ligne par service,
     rangée par **étape** de haut en bas ; une pastille là où le chemin passe,
     reliées par un trait de sa couleur. Une pastille ouvre le flux sur ce
     service (sa chaîne éclairée) ; une case vide (+) y fait passer le chemin,
     à sa place ; le nom d’un service ouvre sa fiche.
   - **Les diagrammes en étapes** (flux, chemin d’une commande, liens) : de
     haut en bas, une bande numérotée par étape. La **chaîne principale**
     (la plus longue) descend **tout droit** ; les branches se rangent de part
     et d’autre, juste au-dessus du service qu’elles livrent (plonge →
     dotation → montage). Les traits vont **à angle droit**, comme un plan de
     métro, et chacun arrive **à sa place** sur le bord du service (un trait
     qui descend tout droit garde le milieu). Un lien qui saute des étapes
     passe par un couloir droit sur le côté ; dans une boucle (le matériel :
     quais → plonge → … → quais), seul le vrai retour remonte, par la droite.
     Un service relié à rien se met à part (« Sans lien ») ; le « + » pour
     relier n’apparaît qu’au survol ; le diagramme tient dans la largeur de
     l’écran. **Survoler (ou choisir) un
     service éclaire sa chaîne** — ce qui y mène et ce qui en part — et pâlit
     le reste. Sur le diagramme, une barre flotte en haut à droite :
     « Ajouter un service », « Réorganiser » (les services se rangent
     d’eux-mêmes) et « → En ligne », qui revient à la disposition de gauche à
     droite (le choix est retenu, chaque sens garde sa propre disposition).
     Le service ou le lien choisi s’affiche au-dessus, avec ce qu’on peut en
     faire ; dans *Chemin d’une commande*, la case d’un service s’ouvre à
     droite, comme l’inspecteur du plan.
   - *Chemins de production* (« Flux de production » avant l’évolution 19 ; **en version 2 seulement** — en version 1, la page « Chemins », évolution 22 c) : un flux par type de production (Économie,
     Business…), partagé par ses commandes. À gauche les flux et leurs
     variantes ; à droite, **par où passe** celui qu'on choisit (un diagramme :
     on tire une flèche d’un service à l’autre, on ajoute ou retire un service)
     et **qui le suit** : les classes (une case par classe, qui se coche et
     se décoche), puis les exceptions en clair (« TX · Économie suit … »),
     chacune avec son bouton pour revenir en arrière, et une liste pour faire
     suivre ce flux à une autre commande. Une commande qui
     s’écarte du flux de sa classe suit une variante (« Sans cuisine + Robot
     sans Montage »), partagée par celles qui s’écartent pareil. « Regrouper »
     range d’un clic les commandes qui avaient chacune leur chemin.
   - *Chemin d’une commande* (**en version 2 seulement** depuis l’évolution
     22 c — en version 1, le chemin d’une commande s’ouvre dans « Chemins »,
     sur son étape) : son chemin de bout en bout. Si elle suit un
     flux partagé, un bandeau le dit (« AF · Business suit le flux
     « Complet », comme 12 autres commandes ») avec deux gestes : **Modifier
     ce flux** (ouvre Chemins de production, pour toutes ses commandes) ou
     **lui faire sa variante** (une copie à elle, modifiable sur place). Le
     diagramme montre, sur chaque service, l’équipe qui la prépare ; un clic
     sur un service, puis « Ouvrir le service → », mène à sa fiche. Le
     diagramme d’un flux garde la même disposition ici et dans Flux de
     production.
     Les trois pages se répondent : la fiche d’un service liste les **flux
     qui y passent** (un clic ouvre le flux) ; dans une équipe, chaque
     commande de « Dans l’ordre » ouvre son chemin sur ce service ; un flux
     propose « Voir le chemin d’une de ses commandes » et, sur un service
     choisi, « Ses équipes → ».
     Une commande peut aussi avoir son **chemin à elle** (« Complet TX BC »),
     créé à la main — vide, copié d’un modèle, ou copié du chemin d’une autre
     commande — puis « Dupliquer pour… » d’autres commandes. À gauche la liste des
     commandes, au centre le chemin **en diagramme de nœuds** : on tire le `+`
     d’un service jusqu’à un autre (ou on clique le `+`, puis l’autre) pour dire
     qu’il le livre ; un lien ne vaut que pour ce chemin. **Chaque nœud porte
     une case** : l’équipe qui y prépare la commande, avec son nom, ses
     personnes, son heure et ses heures de travail (celles du barème, modifiables
     pour la case). Une case se partage : « TX BC/PC » en cuisine prépare TX BC
     puis TX PC, et le chemin de TX BC n’attend que la ligne de TX BC. Une
     commande sans chemin suit le modèle de sa classe.
   - *Liens entre services* : qui livre qui dans l’unité, dans le même diagramme
     de nœuds ; ces liens ne servent qu’aux commandes qui n’ont pas de chemin.
     En version 1 (évolution 22 c), la page n’est jamais au menu : elle
     s’ouvre depuis les commandes sans chemin de « Chemins » (ou par « Aller
     à… »), et « Chemins » reste marquée.
3. **Équipes** — qui prépare quoi, quand, en combien de temps : tout le
   paramétrage, **service par service**, pour quelqu’un qui connaît l’unité sans
   connaître le site.
   - *Services et équipes* (version 1, évolution 22 b : la page réunit six
     pages d’avant) : **à gauche, la liste des services**, de l’amont vers
     l’aval, avec pour chacun son nombre d’équipes ou « toujours ouvert » (un
     point orange s’il manque quelque chose) ; en tête, « Ajouter un
     service » ; en bas, les services supprimés et les zones du plan qui n’en
     sont pas. **À droite, la fiche du service choisi** : son nom et son type
     en tête, « Voir ce service dans les résultats », puis « Ses équipes » —
     un tableau (équipe, début, jour, personnes, ce qu’elle prépare),
     « Ajouter une équipe », et l’effectif du service, replié —, « Ses temps
     par vol » (ou ses minutes par compagnie, ses débits, ses durées de
     lavage : ce qui joue pour lui, rien d’autre) et « Réglages avancés »,
     repliés (en parallèle, encadrement, rattachement, place sur le plan, part
     de surface et poste de travail de la vue en direct, supprimer). **Un clic
     sur la ligne d’une équipe ouvre sa fiche au même endroit**, avec tous ses
     réglages et un retour au service ; une équipe ajoutée ouvre la sienne.
     La page ne montre **aucun résultat** — ni heure de fin, ni attente, ni
     charge ; un effectif calculé se dit « calculé », sans nombre —, sauf
     l'onglet « Temps par vol » d'un service où ne travaillent que des robots
     (évolution 54 e) : une rangée par commande, ses plateaux par vol et la
     durée d'un vol, calculés sur la journée chargée, son débit et le temps
     par vol des personnes ; « Le débit donne la durée de la ligne ; le temps
     par vol des personnes donne leur nombre. » Elle ne
     défile pas : chaque colonne défile seule ; son texte fait 13 px au
     moins ; la fiche d’un service de quatre équipes tient en un écran à
     1 366 × 768, sections repliées. **Les cinq pages d’avant n’existent
     plus en version 1** (évolution 22 b2) — « Horaires des équipes »,
     « Équipes une par une », « Temps par vol », « Temps par vol par
     service », « Liste des services » : leurs noms, et leurs noms plus
     anciens, se cherchent toujours par « Aller à… » et mènent ici, au bon
     endroit (« Ses équipes », les temps du service — du premier service qui
     en a, si le service choisi n’en a pas —, la liste) ; un lien vers l’une
     d’elles aussi. Les deux vues d’ensemble (tous les horaires d’un coup,
     tous les temps par vol d’un coup) ont quitté l’écran : **leurs classeurs
     Excel sont dans « Fichiers »** (le tableau « Classeurs Excel » : une
     ligne par classeur, « Importer », « Exporter »). « Annuler », en tête,
     y défait le dernier geste de la page, qu’il règle une équipe ou un
     temps par vol. Ce que la fiche d’un handling 24 h/24 montrait du dernier
     calcul (ses tournées, le plan de ses chauffeurs) se lit dans « Détails ›
     Vols ». Les réglages eux-mêmes sont ceux d’avant, décrits ci-dessous
     (en version 2, gelée, la fiche du service porte encore ses équipes à la
     suite, sous une section « Ce qu’il fait ») :
     1. *Ce qu’il fait* : des équipes préparent les commandes, un robot, il
        sert tout le monde (légumerie, magasin, réception), plonge, ou il
        charge les vols (handling) ;
     2. *Ses équipes* : pour chacune, son nom, son heure d’arrivée (en 24 h :
        « 0430 », « 4:30 » ou « 4h30 » ; un refus se lit sous le champ), le jour
        (du vol ou la veille), ses personnes (l’unité est dans le champ :
        « 3 pers. », « 120 pl/h », « 480 min »), et une **grille à cocher**
        compagnies × classes : ce qu’elle prépare — une matrice dont les
        compagnies et les classes restent à l’écran quand elle défile, la
        ligne et la colonne survolées s’éclairent, Espace coche au clavier.
        L’ordre suit les départs
        (la plus pressée d’abord) ; un clic sur une compagnie ou une classe
        coche toute la ligne ou la colonne. Une commande ne se prépare qu’une
        fois par service : la cocher dans une autre équipe l’y déplace. Une
        case orange pointillée : la commande passe par ce service et personne
        ne l’y prépare. **D’un bloc** (ex. le Montage qui fait aussi la
        Prépa ; « à la chaîne » avant l’évolution 45) se règle sous la grille de l’équipe, à la vue, et se voit
        partout en rose ⛓ : un badge sur l’équipe, une ligne dans la liste
        des services, un encadré dans les deux fiches (« Prépa + Montage, d’un
        bloc… »), un halo autour des deux services et un trait épais entre
        eux dans chaque diagramme (flux, commande, liens de l’unité), une barre
        rose au planning. Une ligne robot partagée a aussi son badge.
        **Par compagnie** (l’armement) : une case par compagnie, oui ou
        non, liée au handling — chaque compagnie dont le chemin passe par
        l’armement a sa case, avec ou sans vol, et le handling l’attend ;
        dans chaque chemin, c’est une branche à part, reliée seulement au
        handling (on arme un vol, pas une classe). Heures par vol par compagnie.
        En version 1 (correction 23 e), l’encart « Lié au handling » de sa
        fiche dit le service par son nom — « Le handling attend <nom du
        service> avant de charger un vol, pour les compagnies qui passent par
        lui : celles dont un chemin passe par ce service, ou qu’une de ses
        équipes a cochées. Il charge les autres sans l’attendre. » — sans le
        mot « armement », sauf si c’est le nom du service. Les liens se
        règlent dans « Chemins » : la fiche n’a plus de bouton qui en écrit
        (« Le relier au seul handling », « L’ajouter à tous les chemins… »,
        que la version 2 garde) ; « À reprendre dans ces chemins : … » reste,
        chaque chemin cité étant un lien qui l’ouvre dans « Chemins », ce
        service choisi. Les migrations d’ouverture ne changent pas.
        **⚡ Certains jours seulement** : une équipe peut ne travailler que
        si une compagnie a assez de vols (« ne travaille que si AF a au
        moins 6 vols ce jour-là ; sinon, ses commandes passent au Montage
        général », qui absorbe la charge — ou que ses personnes y viennent en
        renfort, ou aillent ailleurs) — une phrase à compléter dans « Plus de
        réglages », un badge ⚡ qui dit si elle travaille aujourd’hui.
        « Plus de réglages », replié (sans repli depuis l’évolution 35) : certains jours ⚡, l’ordre à la main,
        les pauses, les arrêts, les heures propres, la ligne robot ; sa ligne
        dit ce qui y est réglé (« ⚡ certains jours · 1 pause »). **Le robot à
        shifts** (évolution 47) : la fiche d’une équipe Robot a « Ses shifts »
        (chacun son nom, 30 caractères au plus depuis l’évolution 48, son
        heure, son jour, ses personnes ; « + Ajouter un shift »),
        une seule grille ; la ligne passe d’un shift au suivant sans
        s’arrêter, sauf qu’un shift ne commence pas un vol qu’il ne finirait
        pas dans sa présence quand le suivant peut le prendre : la ligne
        l’attend (évolution 51) ; le temps libre de ses personnes aide les
        autres services (« 5 (6 sans le robot) »), et un shift calculé
        compte au moins son minimum, même sans vol ; deux équipes de robot d’une
        ligne se réunissent en une par « Contrôles » (« Réunir en une
        équipe »). Un service qui sert tout le monde se règle en une fiche
        (horaires, vagues) et une grille « Qui en a besoin ? » ; la plonge et
        le handling n’ont rien à cocher. **La plonge se règle sur l’arrivée
        des retours**, pas sur le départ des vols : chaque équipe de plonge
        travaille la veille, le jour même ou le lendemain de l’arrivée
        (J-1, J, J+1). Sa fiche met face à face les retours qui arrivent, heure
        par heure, et les équipes de plonge sur leur plage ; elle dit ce qui
        arrive sans équipe (et qui le reprend), ce qui arrive après la
        dernière (et reste sale), et quand deux équipes se chevauchent.
        **« + Ajouter une équipe de plonge »** reste quand la plonge a déjà
        la sienne : l’équipe du matin ou du soir lave comme la première (même
        façon, mêmes tunnels, mêmes temps par vol), à ses heures, et se place
        d’elle-même au premier retour sans équipe. Les tunnels du même nom
        sont les mêmes machines : quand deux équipes se chevauchent, chacun ne
        lave qu’un vol à la fois ;
     3. *Heures de travail pour un vol* : le barème du service ;
     4. *Avancé*, replié : « Il travaille en même temps que… » et les
        superviseurs ; son titre dit ce qui y est réglé (« 1 réglage :
        2 superviseurs »).
     **Le travail se lit et se saisit en heures** d’une personne (0,25 h par
     vol = un quart d’heure), partout, Excel compris ; le calcul et les
     sauvegardes gardent les minutes. Les durées (handling, plonge, pauses)
     restent en minutes.
     Créer un service (un nom, près de quel service du plan), le renommer, le
     voir ou le déplacer sur le plan, le supprimer : tout se fait ici. **La
     grille ne change pas le flux d’elle-même** : cocher une commande dans un
     service que son flux ne traverse pas demande s’il faut l’ajouter à tout
     le flux, seulement pour cette commande (une variante), ou ne rien
     changer ; le service se place alors entre ceux qui le livrent et ceux
     qu’il livre (d’après les autres flux, les modèles types, puis les liens
     de l’unité ; une salle annexe se place comme son service).
   - *Horaires des équipes* et *Temps par vol* (« Heures de travail » avant ; **en version 2 seulement** — en version 1, leurs classeurs sont dans « Fichiers », évolution 22 b2) : toutes les équipes (et
     leurs horaires), tout le travail par vol, d’un coup d’œil, modifiables sur place
     ou dans Excel. *Chemins de production › Qui suit quel chemin* : chaque
     compagnie × classe et la liste de tous les chemins (flux, variantes,
     chemins créés de toutes pièces) ; la même liste « Chemin suivi » en tête
     de *Chemin d’une commande*. *Heures de travail* se lit par compagnie : un bloc
     chacune, sa ligne en tête est son total (la somme de ses classes,
     service par service, et l’armement, réglé là) ; un clic la déplie sur
     ses classes (« Tout déplier / Tout replier »). Première colonne et total
     de la journée restent visibles au défilement ; dans *Horaires*, la case
     reste à gauche et son service en haut. **Au clavier**, dans ces tableaux
     comme dans le barème, la planche retour et les temps par compagnie :
     Entrée enregistre et descend à la ligne suivante (Maj+Entrée remonte),
     Tab avance ; les nombres s’alignent à droite.
   - *Plan de l’unité* : la place et la forme de chaque service, en pleine
     page : les calques à gauche (les zones rangées par type), le plan au
     centre avec sa barre d’outils, la zone choisie à droite. La page s’ouvre
     en édition ; « Terminer » ramène à la page d’où l’on venait. En version 1,
     depuis l’évolution 23 (a), elle n’est plus au menu : on l’ouvre par
     « Aller à… », ou par « Placer ce service sur le plan », en bas des
     « Réglages avancés » d’un service.
   - **Plus ›** *Liste des services* (**en version 2 seulement** — en version 1, la liste de « Services et équipes », évolution 22 b2) : un service par ligne — son nom (qui se change ici), ses
     équipes, les commandes qui y passent et ce qui lui manque, en tête de liste.
     « + Une équipe » crée une case dans ce service et l’ouvre ; « Voir sur le
     plan » ; « Modifier le plan de l’unité » pour la forme et la place.
     En dessous : les zones dessinées qui ne sont pas des services (des
     « locaux »), avec « En faire un service », et les équipes dont le service
     a disparu, à rattacher. Un service, c’est un service du plan ou une zone
     de production — masquée ou non sur le plan, elle est partout.
     Tout le cycle de vie d’un service se fait ici : **créer** (« Nouveau
     service » : un nom, un service de rattachement dont il reprend les liens) ;
     **renommer** (le champ du nom) ; **changer de rattachement** (« rattaché
     à ») ; **supprimer** un service créé (ses équipes et ses étapes de chemin
     passent dans son service de rattachement) ; **retirer** un service du plan
     d’origine, qui sort des listes, des liens, du calcul et du plan, puis le
     **remettre** (« Services retirés de l’unité », en bas de page).
   - **Plus ›** *Équipes une par une* (**en version 2 seulement** — en version 1, la fiche d’une équipe dans « Services et équipes », évolution 22 b2) : chaque case avec ses commandes dans l’ordre, qui mènent à leur
     chemin ; « + Case hors chemin » pour une plonge ou une mise à disposition
     qui sert tout le monde. La **légumerie, le magasin et la réception**
     ont **une seule case, partagée**, qui sert toutes les commandes à la
     fois **par vagues** (ex. J-1 14:00, puis J 04:00) : chaque commande prend
     la vague qui précède son besoin. Sur chaque chemin, une seule question :
     « Besoin de Légumerie / Magasin / Réception ? ». Des cases d’avant, une par
     commande (qui préparent, ou déjà en mise à disposition), se fondent en
     une d’elles-mêmes à l’ouverture et à l’import — « Annuler » revient en
     arrière : leurs heures deviennent ses vagues. Une case **Handling (par vol)** ne prépare pas de
     commande : elle réunit les classes d’un même vol et le charge,
     strictement dans l’ordre des départs, avec une durée par compagnie, un
     nombre de vols en même temps et une heure au plus tôt (« pas avant 3 h
     avant le départ »). Il travaille le jour J des vols, jamais la veille. Ajouter le handling à un chemin crée cette case, une
     seule pour toutes les commandes. Plus simple : **Résultats › Détails › Vols ›
     « Mettre en place le handling »** crée la case et l’ajoute au bout de
     tous les chemins d’un coup ; le même bandeau dit ensuite combien de vols
     sont chargés à l’heure et ouvre la fiche (« Régler le handling »). Des cases de handling d’avant, une par
     commande, sont signalées (Départs, et points à regarder de
     l’Organisation) : « Passer au handling par vol » les fond en une seule. Les commandes doivent être au handling
     au départ moins le délai de chargement (« Repas prêts combien de minutes
     avant le départ ? », de 10 à 720 minutes dans « Réglages », ou celui de
     la compagnie, de 0 à 720, dans son panneau de « Commandes » : évolution
     52) ; en 24 h/24, à l’heure la plus tôt de celle-là et de celle que
     demande la tournée. Le vol doit être chargé à son
     départ. En version 1, la fiche d’une équipe de handling se range en trois
     onglets, « Chargement », « Temps par compagnie », « Réglages avancés »
     (évolution 50), et **« Comment il charge »** choisit « dans l’ordre des
     départs » ou **« 24 h/24, en tournées »** (pour le banc d’essai) :
     le handling travaille jour et nuit, en tournées qui chargent un ou
     plusieurs départs puis déchargent un avion arrivé (escales, quais, gros
     camions et VL par compagnie) ; voir [le banc d’essai](docs/BANC_ESSAI.md), § 3. Ses chauffeurs
     peuvent y être **calculés au plus juste** (le plus petit plan de vacations qui sert tous les
     avions à l’heure, avec sa borne basse) plutôt que saisis par créneaux (§ 4).
   - **Plus ›** *Temps par vol par service* (« Barème par service » avant ; **en version 2 seulement** — en version 1, la section des temps de la fiche du service, évolution 22 b2) : les minutes d’un vol, service par service et classe
     par classe (une valeur commune, des valeurs propres à une compagnie, ou une
     grille compagnie par classe).
4. **Simulation** — vérifier, régler, lancer.
   - *Prêt à simuler ?* (**en version 2 seulement** depuis l’évolution 22 d —
     en version 1, « Contrôles ») : ce qu’il reste à faire avant de simuler, dans l’ordre
     (vols, services et équipes, commandes que personne ne prépare, réglages,
     résultats) ; chaque point mène là où il se règle, chaque service à sa
     fiche.
   - *Réglages de la simulation* : ce qu’on essaie, sur une seule page.
     - *Horaires des vols* : décaler tous les vols ; « repas prêts combien de
     minutes avant le départ ? ».
     - *Retours des vols à la plonge* : d’où ils viennent — les lignes
     « retour » du programme, chaque départ le lendemain (J+1), ou la planche
     retour du handling ; le délai après atterrissage ; la boucle du matériel.
     « ⇄ Comparer J+1 et planche retour » calcule les deux et les met côte à
     côte dans Résultats › Comparer.
     - *Rythme et pauses* : rythme de travail, pauses et temps de présence.
     - *Retours des vols à la plonge › Sale de la veille* (v1, pour le banc
     d’essai) : le sale que la journée d’avant n’a pas lavé ; une équipe de
     plonge peut ne venir que s’il reste du sale (un shift de nuit, dans sa
     fiche) ; voir [le banc d’essai](docs/BANC_ESSAI.md), § 6.
     - *Repas spéciaux par cabine* (v1, pour le banc d’essai) : les cabines
     dont chaque service prépare les SPML (colonnes nb_SPML_BC, nb_SPML_PC,
     nb_SPML_YC du programme) ; voir [le banc d’essai](docs/BANC_ESSAI.md), § 7.
     - *Renforts* (v1, pour le banc d’essai) : une équipe qui a fini va aider
     une équipe qui n’a pas fini, jusqu’à la fin de sa présence ; ce que compte
     un renfort, son délai d’arrivée, et qui peut aider qui, service par
     service ; voir [le banc d’essai](docs/BANC_ESSAI.md), § 5.
   - **Plus ›** *Contrôles détaillés* (**en version 2 seulement** depuis l’évolution 22 d — en version 1,
     « Contrôles » pour les avis, « Liens entre services » pour la lecture des liens) : ce que le calcul comprend de l’organisation, et ce qu’il faut
     corriger ; un service sans équipe s’y corrige d’un clic (« + Une équipe
     dans… »).
5. **Résultats** — ce que la journée donne.
   - *Synthèse* : la journée répond à cinq questions, dans cet ordre
     (évolution 15 ; le contrat : `docs/CAHIER_DES_CHARGES.md`, § 6 bis).
     **Lire la Synthèse**, de haut en bas :
     1. **Deux phrases.** La première dit combien de personnes il faut,
        combien sont présentes, et combien d'entre elles ne comptent pas dans
        le besoin (« Il faut 16 personnes, 37,8 sont présentes, dont 12,5 en
        postes fixes ou non mesurés. ») : un poste fixe — un service
        permanent, d'appui, un handling — n'a pas de besoin calculé depuis
        une charge ; une équipe d'un service mesuré dont le besoin ne se
        mesure pas (pas de travail au barème) se range avec eux. La seconde
        dit ce qui coince et ce qui part en retard (« Montage coince : il
        finit 40 min après son horaire (et 2 autres services) ; 15 vols et
        14 commandes partent en retard. »), ou que rien ne coince.
     2. **Trois cartes** : *Où ça coince* se juge sur les conséquences, sans
        seuil à régler. Un service coince, un jour de travail donné, s'il
        finit après son horaire d'**au moins un quart d'heure** (une règle
        fixe : en dessous, le dépassement s'affiche mais ne compte pas), ou
        si un de ses lots fait partir une commande ou un vol en retard. Ils
        se rangent par heures sup du dépassement (personnes × heures), puis
        par cumul d'attente : le premier est le goulot, la carte en montre
        trois au plus. Chacun dit son jour, son dépassement et sa cause :
        « attend l'ouverture de …, à 07:00 » (une mise à disposition réglée
        comme une boutique) ou « attend … » (son amont) quand le temps perdu
        avant son premier lot explique le dépassement ou le retard ; son
        matériel ; « la charge du jour ne tient pas dans l'horaire » ;
        « finit dans son horaire, mais après la limite d'une commande ou
        d'un vol » ; ou, pour un service dont les lots finissent à temps sur
        le chemin d'une commande en retard, « la commande prend son retard
        en aval ». Sinon : « Rien ne coince » — un arrivage qui attend plus
        que le seuil, sans retard ni dépassement, y est nommé sans devenir
        un goulot ;
        *Ce qui part en retard* (les seules exceptions, chacune avec son
        retard et sa cause, puis les comptes : les vols que le handling
        charge, les commandes de repas, celles d'équipement, chacun avec son
        périmètre) ; *L'essai* (avec deux essais retenus dans « Comparer deux
        essais » : ce qui change entre A et B). Une carte mène à son détail.
     3. **Les services**, de l'amont vers l'aval — l'ordre tiré de tous les
        chemins à la fois : un service vient après tous ceux qui l'alimentent,
        les services hors chemin à la fin ; le même ordre que le planning des
        équipes et la page Période —, une ligne par service et
        par jour de travail : il faut, présents et l'écart ; le matin et
        l'après-midi ; le pic au travail ; l'occupation ; les personnes sans
        travail ; l'attente d'un arrivage ; la fin et, dessous, les heures sup — ceux
        des équipes de ce jour-là. Chaque ligne dit son jour (« J−2 »,
        « veille », « J+1 » ; « jour des vols » quand le service a plusieurs
        lignes). Un clic sur un service ouvre son panneau, à côté du tableau
        (évolution 29 a) ; « Voir dans le planning » l'ouvre dans le planning
        des équipes, sur ce jour-là.
        - *Besoin* : « fixe » marque un poste fixe, « non mesuré » un service
          dont aucune équipe n'a de besoin mesurable : pas de besoin, pas
          d'écart ; « 3 + 2 fixes ou non mesurés », un service qui en a à
          côté de son besoin. Un handling à chauffeurs compte ses chauffeurs
          dans *Présents*, comme dans *Matin* et *Après-midi* ; une note sous
          le tableau dit les personnes saisies à l'équipe qui ne sont pas
          comptées. L'*Écart* ne prend la couleur de statut que s'il manque
          des personnes ; un surplus garde sa barre, sans couleur d'alerte.
        - *Occupation* : la part du temps de présence couverte par le travail
          du barème. Elle dépend des temps par vol et des effectifs réglés
          (la ligne sous le tableau le rappelle).
        - *Personnes sans travail* : les heures (personnes × heures) où des
          personnes sont présentes sans travail, et leur part de la présence,
          avec une barre, sans couleur d'alerte. Au survol : les trois
          moments — avant le premier lot du poste, entre deux lots, après le
          dernier — et ce que l'équipe attendait avant son premier lot
          (« attend l'ouverture de …, à 07:00 », « attend … » : son amont).
        - *Attente d'un arrivage* : un arrivage, ce sont les lots d'une
          équipe qui deviennent prêts au même instant (ceux prêts avant son
          arrivée forment celui de son arrivée ; à une plonge par vol, chaque
          vol revenu). Son attente va de son instant au début de son premier
          lot ; les lots suivants du même arrivage n'attendent pas : ils sont
          à faire, dans l'ordre de travail. La case dit le nombre d'arrivages
          du jour, puis l'attente la plus longue et son heure (« — » si aucun
          n'a attendu), dans la couleur de statut au-delà du seuil d'attente.
          Un service qui reçoit sa journée en une fois n'a aucune attente ;
          celui où le travail arrive au fil de la journée (des retours à
          laver, des vols à contrôler) peut en avoir.
        - *Fin et heures sup* : la fin du dernier lot ; dessous, l'horaire
          des équipes qui travaillent ce jour-là (une équipe sans lot ce
          jour-là ne prête pas le sien) — ou, quand une équipe dépasse, cette
          équipe, avec sa propre fin et son propre horaire (« l'équipe …
          finit à 21:30 pour 21:00 ») ; puis les heures sup, en personnes ×
          heures. À la plonge par vol, deux équipes qui se suivent se passent
          le relais du vol en cours : elle n'a pas d'heures sup, et sa ligne
          dit, s'il y en a, « reste à laver le lendemain : n vols (h de
          lavage) » (évolution 18). Un vol revenu en fin de soirée se lave
          le lendemain matin : ce reste est normal, sans couleur d'alerte,
          tant que l'équipe du matin peut le laver pendant sa présence ;
          sinon la plonge coince, après les autres, et la phrase dit
          pourquoi — « laisse n vols à laver le lendemain, plus que l'équipe
          du matin ne peut en laver pendant sa présence » (correction 19). La case ne prend la couleur de statut que si le
          dépassement atteint le quart d'heure, ou pour un tel reste. À 1 366 px de large, tout le
          tableau tient sans défilement horizontal.
     4. **La journée** : la courbe des présents, des personnes au travail et
        des lots à faire (prêts, pas commencés), avec un repère par départ ;
        la bulle suit la souris ou les flèches du clavier.

     **Ce que veulent dire les couleurs.** Une case ne se colore que si un
     seuil est dépassé (« Réglages de la simulation › Seuils d'alerte » : un
     manque de 3 personnes, l'attente d'un arrivage de 6 h, une occupation de
     95 %, une durée de stock, un retard d'1 min — les défauts, tant que rien
     n'est réglé ; un réglage enregistré reste ; la correction 18 n'ajoute
     aucun réglage) ; la couleur de l'attente dit un arrivage qui attend
     au-delà du seuil, ou un service qui finit un quart d'heure au moins
     après son horaire ; le rouge ne sert qu'à un retard ; un retard nul ne
     s'écrit jamais en rouge. Une durée s'écrit « 45 min » sous une heure, « 2 h 05 » au-delà.
     Des commandes que personne ne prépare sont un problème, avec son lien :
     en version 2, vers « Services et équipes » ; en version 1 (correction
     23 d), « Voir dans Contrôles » ouvre « Contrôles », où le point bloquant
     est en tête, nomme ces commandes et a un bouton par service — en lecture
     seule aussi. « Exporter les résultats » ; le classeur
     de la charge de la journée porte aussi la feuille « Réponses »
     (`docs/FORMATS_EXCEL.md`, § 8).
   - *En direct* (évolution 16 ; la page s’appelait « Le plan rejoué », un
     nom qui se cherche toujours dans « Aller à… ») : la journée rejouée,
     juste après la Synthèse, en pleine hauteur, la barre de lecture en bas.
     **« En relief »**, le site généré d’après les réglages — ses ateliers,
     ses personnes, ce qui circule, où ça coince —, avec la barre du temps
     sous la scène et les cinq réponses à droite (« La vue en direct », plus
     bas). La page s’ouvre toujours en relief (évolution 23 a). **« À
     plat »**, le plan dessiné de l’unité, avec les mêmes données — les
     chiffres de l’instant, la légende et le zoom posés sur le plan ;
     au-dessus des services, ce qui attend en stock ou à laver ; « Modifier
     le plan » — ne s’ouvre plus que par « Aller à… », sous le nom « En
     direct, à plat ». « En ce moment », à droite, s'ouvre et se ferme par
     son bouton ; en relief, il est fermé à chaque arrivée sur la page, et une
     ligne sous la scène résume l'heure rejouée (évolution 29 b).
   - *Planning des équipes* : qui travaille quand — d'abord toute l'unité sur
     un écran, une ligne de 32 px par service (son nom, ses équipes, « pic au
     travail / présents », sa courbe de charge, un trait par lot), de l'amont
     vers l'aval, ses équipes dessous, toujours visibles (évolution 29 c :
     plus rien ne se déplie ; avant, un clic dépliait un service). Un
     onglet par jour de travail qui a des lots ; trois zooms, par boutons et
     par Ctrl + molette : « Tous les jours » (avant l’évolution 45, « Toute la chaîne »), « Un jour »
     (le défaut : du premier lot moins 30 min au dernier plus 30 min, dans la
     largeur, 40 px par heure au moins) et « 6 h » (160 px par heure). Les
     équipes sans lot ce jour-là sont en bas, sous « Sans lot ce jour (n) »,
     sauf un shift d’un robot dont un autre shift a des lots : il reste sous
     son robot et dit « sans lot ce jour » (évolution 52).
     Le planning prend la hauteur qui reste, l'axe et les noms toujours à la
     vue ; « Plein écran » recouvre le menu et l'en-tête. Le détail des
     barres, de la marge et de la légende : « Lire le plan rejoué et le
     planning », plus bas. Un clic sur une barre ouvre son panneau, à côté
     (« Ouvrir l'équipe » ; « Ouvrir la commande », retouche 42.2, ouvre la
     fiche de sa commande dans « Commandes ») ;
     « Tableau des équipes » y ouvre le tableau de la charge, avec son lien
     vers « Fichiers » (évolution 29 c ; avant, dessous, replié).
   - *Détails* (évolution 15 c) : une seule entrée du menu, quatre onglets en tête
     de page, dans cet ordre — Commandes, Vols, Stocks et retours, Heures sup et
     renforts ; l’entrée rouvre le dernier onglet ouvert, les flèches du clavier
     passent d’un onglet à l’autre. Les anciens noms (« Heure de chaque
     commande », « Vols prêts au départ ») se cherchent toujours dans « Aller
     à… ». Commandes et Vols disent d’abord leurs comptes, avec les mêmes mots
     que la Synthèse, puis les exceptions ; le reste tient en une ligne qui se
     déplie (« 28 commandes à l’heure »).
   - *Détails › Commandes* : chaque commande, prête à quelle heure, avant
     quand, et sa marge (prête avant − prête à) avec une barre — accent si elle
     est positive, couleur critique si elle est négative ; triées par défaut de
     la plus petite marge à la plus grande (un clic sur un en-tête trie
     autrement). « Retirer du programme », un réglage, est dans le menu « … »
     de la ligne (depuis l’évolution 34 : « Trier par » trie, et une commande se
     retire dans sa fiche, « Retirer du programme », sur toute unité depuis la
     retouche 45b.1, ou dans « Chemins »).
   - *Étapes de chaque commande* (version 1, évolution 22 c : ce n’est plus
     une page ni un réglage ; le tableau se lit dans « Détails › Commandes »,
     replié sous les commandes, sous son nom, et « Chemins » y mène par « Suivre ces commandes dans les résultats » ;
     en version 2, c’est encore une page du menu Chemins) : une ligne par commande, un clic sur « Prête à »
     la déplie dans le temps ; en dessous, le tableau calculé, une ligne par commande, une
     colonne par service, la case et ses heures dans chaque cellule ; un clic
     ouvre le chemin de la commande sur ce service. La première colonne et les
     en-têtes restent à la vue pendant le défilement ; « sert tout le monde »
     et « pas par là » s’écrivent en gris, sans italique ni hachures.
   - *Détails › Vols* : une frise de la journée et un tableau qui dit, vol par vol, si
     ses commandes sont prêtes à l’heure, en retard, ou sans équipe. Sur la
     frise, chaque vol est un point de 10 px de la couleur de son état ; son
     numéro s’écrit au survol, et toujours pour un vol en retard ; le point
     survolé dit son vol, son départ et son état.
   - *Détails › Stocks et retours* : ce qui attend entre deux ateliers et avant le
     chargement, le plus en stock d’abord (ou le plus long, d’un clic sur
     l’en-tête) — sur chaque petite courbe, ce qui est en stock à l’heure
     survolée ; leur échelle commune est dite une fois, dans l’en-tête ; un
     stock plus long que la durée maximale réglée est signalé (aucun tant
     qu’elle n’est pas réglée). Les retours des vols face au débit de la
     plonge ; « Bouchon » seulement s’il reste du sale le soir, si
     l’attente passe le seuil, ou si une plonge par vol laisse des vols à
     laver le lendemain (évolution 18).
   - **Le trait « maintenant »** : dès que la journée est rejouée (ou le
     curseur déplacé), le planning, la frise des vols et les graphiques des
     stocks marquent l’heure rejouée d’un trait, l’heure écrite au bout ; il
     suit la lecture, et s’en va quand on revient au début.
   - *Comparer deux essais* : A / B, rangé selon les cinq questions (le
     scénario, puis combien de personnes, où ça coince, à quelle heure chaque
     service finit, ce qui part en retard), et l’écart de B sur A en face de chaque
     résultat (« ▼ −25 min », « ▲ +1 h 05 », « ▲ +5 pts »), vert s’il est mieux, rouge s’il
     est moins bien, et le mot.

**Sauvegarde** (au pied de la barre latérale) : tout le travail dans un fichier. Les limites
connues du calcul sont dans [docs/TRACER_L_UNITE.md](docs/TRACER_L_UNITE.md), section 9 (évolution 53).

**Tout se pilote aussi depuis Excel** : ateliers (avec classes et parcours),
barème et programme de vols s’exportent en `.xlsx`, se modifient dans le
tableur et se réimportent. Voir [les formats Excel](docs/FORMATS_EXCEL.md).

La journée est **calculée d’un coup** par `moteur/production.js` et
**recalculée à chaque modification** : aucun réglage ne se verrouille.

- **En direct, « À plat »** (le plan dessiné de l'unité : « Le plan rejoué »
  jusqu'à l'évolution 16) : rejoue la journée calculée. Il s'ouvre sur le plan entier
  (« Tout voir » : tout tient dans la zone visible, à 24 px des bords) et à l'heure
  où le premier goulot du jour commence à coincer — sans goulot, celle où le plus
  de personnes sont au travail ; cette heure reste tant que la journée
  relue ne change pas. En haut, « Voir un service » et « Liens » ; au-dessus du
  plan, une bande d'une ligne : les chiffres cumulés jusqu'à l'heure rejouée
  (« commandes prêtes jusqu’ici : 12 sur 30, toutes à l’heure »), et à droite la
  légende des quatre états. Une seule barre de commandes, en bas : « ▶ Rejouer »,
  « ⏭ Pas à pas » (saute au prochain changement), « ↺ Recommencer », l'heure, le
  curseur du temps (les jours et les départs des vols y sont marqués), la vitesse,
  puis le zoom (−, %, +, « Cadrer » le service choisi, « Tout voir »). Les noms des
  services gardent la même taille à tout zoom ; les sous-titres n'apparaissent que
  lorsqu'ils se lisent. Chaque service est rempli de la couleur de son état à
  l'heure rejouée : au travail (le bleu du travail, `--ds-travail`), attend le service d’avant
  (la couleur d'avertissement), a fini (gris), pas commencé (gris clair, contour
  pointillé). Au centre, « 4 au travail / 6 présents » — les créneaux de 15 min des
  indicateurs de charge — et, s'il y en a, « 3 en file ». « Liens » propose par
  défaut **Ce qui circule** : un trait par paire de services qui ont des repas en
  stock entre eux à l'heure rejouée (les séjours de « Stocks et retours »), d'un
  bord de zone à l'autre, la pointe à l'arrivée ; plus il est épais, plus il y a
  de repas (de 1 à 8 px, en racine de la quantité) ; les trois plus épais disent
  leur quantité (« 120 repas ») ; au-delà de 8 traits, les plus petits se
  replient dans « + n liens », dans la bande. Pendant la lecture, des points
  avancent le long des traits, un par tranche de repas (« un point = 50 repas »,
  dans la bande) : là où ils s'accumulent, le travail attend. Avec les animations
  réduites (prefers-reduced-motion), pas de points : seules les épaisseurs
  changent. Les autres choix (Tous, Humains… Aucun) dessinent les liens
  configurés, comme avant. Pendant chaque tournée du handling, un camion (ou un
  VL) va du quai vers le bord du plan, du côté des avions, puis revient. Au tout
  début de la journée (« Recommencer »), le plan montre plutôt ce qui reste à
  décrire (aucune équipe, équipe sans travail, équipe au travail).
- **Départs** : le bilan de la journée, départ par départ ; un vol dont des
  repas n’ont pas d’équipe est dit « Des repas sans équipe ».
- **Exporter les résultats** : la journée calculée — départs, classes, journal des lots. Depuis l’évolution 22 (e), dans « Fichiers », ligne « Résultats de la journée » ; la Synthèse y mène par un lien.

## La vue en direct (évolution 16)

**Résultats › En direct**, juste après la Synthèse, rejoue la journée
calculée. La page ne calcule rien : elle **lit** le résultat de la journée,
ses indicateurs de charge et le module des réponses (`moteur/reponses.js`),
sans règle ni seuil de plus. Chaque objet à l'écran correspond à un réglage
de la simulation ou à une quantité du résultat. Dans la scène, les formes,
les ombres, les personnages et le mouvement peuvent changer ; ce qui s'y
montre sans venir du calcul est dit dans la légende (règle 18 de la charte,
2026-12-02). Son dessin porte des détails de métier — le plateau et les pieds
d'une table, les cartons d'un rayonnage, le bandeau d'un chariot
d'équipement, la coiffe d'une personne —, qui ne disent aucune quantité
(évolution 40). Un chariot porte la couleur de sa compagnie, lue dans le
résultat (retouche 52.2).

**Ce qu'elle montre**, à l'heure rejouée :

- **le site** : une zone par service, et dans chacune ses ateliers — tables,
  trolleys, machines, tunnels de lavage, ligne robotisée, rayonnages ;
- **les personnes** de chaque atelier, chacune dans son état : au travail,
  sans travail, en pause, en appui ou en chemin ;
- **ce qui circule** : les lots en chariots (en file devant le service qui va
  les prendre, ou dans l'îlot de l'atelier qui y travaille), les tournées du
  handling en véhicules, les vols en avions, les retours sales devant la
  plonge et dans ses tunnels ;
- **où ça coince** : le sol du service en couleur critique, son contour qui
  pulse, et sur son étiquette la phrase de la Synthèse ; un service à
  surveiller, en couleur d'avertissement, avec le mot ;
- **sous la scène**, la barre du temps de toute la journée (les départs des
  vols, les personnes au travail, les arrivages en attente) et « Point
  suivant », qui mène au prochain moment à regarder ;
- **à droite**, les cinq réponses de l'évolution 15 à cette heure, le détail
  d'un service, le vol suivi, et le choix « Référence / Essai » quand deux
  essais sont retenus.

Jusqu'à l'évolution 22, un choix **« En relief / À plat »**, dans la page,
passait de cette scène au plan dessiné de l'unité. Depuis l'évolution 23 (a),
la page s'ouvre toujours en relief ; la vue à plat — la même journée, la même
heure, les mêmes données (« Lire le plan rejoué et le planning », plus bas) —
s'ouvre par « Aller à… » (« En direct, à plat »), et l'entrée « En direct »
ramène au relief. Le plan s'y trace à l'heure courante avant d'être montré :
il ne montre jamais les chiffres de l'heure où on l'avait quitté (évolution
21 f).

**Ce qui vient d'un réglage, ce qui vient du résultat, ce qui est une mise
en scène :**

| À l'écran | D'où ça vient |
|---|---|
| Les zones : lesquelles, leur taille, leur place | **Réglages** : les services qui ont un atelier, leur part de surface, le chemin (les règles ci-dessous). |
| Les ateliers et leur mobilier : tables, trolleys, machine, rayonnages ; le nombre de tunnels et de lignes robotisées ; la cadence écrite au-dessus de la ligne | **Réglages** : les ateliers de « Équipes », leur poste de travail, leurs tunnels, leur cadence. |
| Le nombre de personnages d'un atelier, et combien sont dans chaque état | **Résultat** : les indicateurs de charge, par créneau de 15 minutes, en personnes entières. |
| Les chariots : combien, de quelle nature, dans quelle file ou quel îlot | **Résultat** : le journal des lots et les séjours en stock ; un chariot par tranche de repas, dite dans la légende. |
| La couleur d'un chariot (sa pastille de près, son dessus de loin) | **Résultat** : la compagnie de sa commande, sinon de son vol ; un lot de plusieurs compagnies, un ton neutre. La couleur est celle de la pastille de la compagnie dans tout l'outil (retouche 52.2). |
| Les véhicules : lesquels, quand ils partent et reviennent | **Résultat** : les tournées du handling. |
| Les avions : lesquels, leur heure, « retard … », « pas chargé » | **Résultat** : les vols et leur chargement. |
| Les retours sales, le tunnel qui lave, « arrêté », le reste du soir | **Résultat** : les lavages de la plonge. |
| Le sol critique ou d'avertissement, les phrases, la barre du temps, les cinq réponses | **Module des réponses** et indicateurs de charge, tels que la Synthèse les lit. |
| La place exacte d'une personne à son poste, son léger mouvement, sa marche de deux minutes vers son poste ou vers l'aire de pause | **Mise en scène.** |
| Le trajet d'un convoi de chariots entre deux services (deux minutes) et le personnage qui le pousse, compté dans aucune équipe | **Mise en scène.** |
| Le tracé de la route, la place d'un avion sur l'aire, sa présence trois heures avant le départ, son décollage de trois minutes | **Mise en scène.** |
| La vague sur un tunnel qui lave, les plateaux qui avancent sur la ligne robotisée, le contour qui pulse | **Mise en scène** d'un état lu dans le résultat. |
| Les bulles « … n » (des personnes sans travail d'une équipe) et « II n » (des personnes sur l'aire de pause) | **Résultat** : les indicateurs de charge — les personnes déjà dessinées, comptées (évolution 40). |
| Le socle, les dalles, les ombres, le plateau et les pieds d'une table, les niveaux et les cartons d'un rayonnage, le tapis d'une ligne, la bande d'un tunnel, le trait du dessus d'une boîte, le bandeau d'un chariot d'équipement, la coiffe d'une personne, sa taille (1,2 fois le décor) | **Dessin** (règle 18 de la charte, évolution 40, retouche 52.2) : aucun ne dit une quantité ; le motif des cartons est le même partout. Le voyant du bras d'une ligne s'allume quand son équipe travaille (**résultat**). |

Une mise en scène ne dit jamais un nombre, une heure ni un état : ceux-là
sont lus. La page le rappelle sous la légende.

### Le site généré : ses règles (évolution 16 a)

La vue en direct ne recopie pas le plan dessiné : elle montre un **site
schématique**, généré à partir des réglages de la simulation, toujours de la
même façon (`moteur/site.js`, un module sans navigateur). Les règles :

- **Le site est un rectangle** : deux bandes de zones de part et d'autre d'un
  couloir central ; l'entrée est au bout gauche du couloir, l'aire de pause à
  côté ; les avions sont du côté droit. C'est la disposition automatique ;
  « Disposer les zones » (plus bas) permet de dire où va chaque zone.
- **Une zone par service qui a au moins un atelier.** La préparation et le
  montage partagent une seule grande zone, « FOOD ».
- **Qui partage la zone de qui** (évolution 20 a) :
  - une **annexe rattachée** à un service (dans le plan : une zone de
    production qui a un parent, et qui n'est pas « à part entière ») n'a pas
    de zone à elle : ses équipes et ses machines sont dans la zone de son
    parent. Une annexe à part entière garde la sienne ;
  - un réglage de la fiche d'un service (Équipes › Services, section
    « Avancé », sous la part de surface) : **« Dans la vue en direct, partage
    la zone de »** — aucun, ou un autre service. Les deux services forment
    alors une seule zone, qui porte le nom du service choisi (« FOOD », si
    c'est la préparation ou le montage) ; leurs équipes y gardent leurs
    îlots ; leurs parts de surface s'additionnent — partager une zone ne
    change ni la taille du site, ni la part des autres. De proche en proche,
    trois services peuvent n'en faire qu'une. Une **boucle** (A partage la
    zone de B, B celle de A) est refusée en la nommant, sous le champ. Le
    réglage d'une annexe rattachée l'emporte sur son rattachement : elle
    n'a toujours pas de zone à elle ;
  - la zone prend la place du premier de ses services dans le chemin ; elle
    est le quai si l'un d'eux a l'équipe de handling ;
  - le réglage se sauvegarde avec les équipes ; une sauvegarde d'avant se
    relit sans lui ; il ne change aucun calcul. À côté de la scène, **chaque
    service garde sa ligne** dans « En ce moment » et dans les réponses.
- **Chaque service a une part de surface**, un réglage de sa fiche (Équipes ›
  Services, section « Avancé » : « Part de surface, dans la vue en direct »,
  en %). Vide, la part par défaut : le magasin un cinquième du site, la
  production (FOOD) un cinquième, l'armement un cinquième, et tous les autres
  services se partagent les deux cinquièmes restants au prorata de leurs
  personnes. Les parts se ramènent à un total de 100 % ; aucune, réglée ou
  par défaut, ne descend sous la place des ateliers du service (une part
  réglée trop petite n'agrandit pas tout le site). Le réglage se sauvegarde
  avec les ateliers (« Tout sauvegarder », « Restaurer ») ; une sauvegarde
  d'avant prend les défauts ; il ne change aucun calcul.
- **Le robot** : **une ligne robotisée par service robot** (évolution 20 a).
  Les équipes d'un même robot se partagent sa ligne, qu'elles se succèdent
  ou qu'elles soient là en même temps : il n'y a qu'un robot ; au travail
  ensemble, leurs cadences s'ajoutent au-dessus de la ligne. Deux services
  robot ont chacun la leur. La ligne se dessine dans la zone FOOD ; si le
  service du robot est accueilli par une autre zone (une annexe rattachée,
  un service qui partage), elle est dans cette zone, avec ses équipes.
- **La plonge** montre le nombre de tunnels des réglages : le plus grand
  nombre de tunnels tenus en même temps (des équipes qui se succèdent
  partagent les mêmes tunnels) ; un quai qui a sa propre équipe de lavage
  montre les siens. **Le magasin** est un entrepôt : des rangées de
  rayonnages. Les machines se rangent depuis le fond de leur zone, en rangs
  puis en colonnes, dans le sens de la profondeur si la zone est étroite :
  jamais l'une sur l'autre, jamais hors de la zone. Dans une zone que des
  services partagent, les sortes de machines se rangent l'une devant
  l'autre — les rayonnages au fond, puis les lignes, puis les tunnels — et
  les rayonnages du magasin ne prennent que le fond. Un autre service peut
  avoir des rayonnages dans sa zone (« Des rayonnages et des postes dans la
  même zone », plus bas).
- **Le placement** suit le chemin, de l'amont vers l'aval : le magasin
  d'abord (côté arrivées), la production au milieu, le quai du handling au
  bout (côté avions), la plonge au bout de l'autre bande, près du quai des
  retours.

### Disposer les zones (évolution 20 b)

Par défaut, les zones se rangent toutes seules, en deux bandes, dans l'ordre
du chemin. Pour dire **où va chaque zone, à côté de quoi** : dans « En
direct », le bouton **« Disposer les zones »** (dans la barre de la scène)
ouvre un panneau à côté d'elle, à la place de « En ce moment ».

- **La disposition** : des **colonnes**, de gauche à droite, chacune avec ses
  zones de haut en bas ; puis des **rangées du bas**, de haut en bas, chacune
  avec une zone et les colonnes qu'elle longe (de la colonne i à la colonne
  j). Une colonne qu'aucune rangée ne longe descend jusqu'en bas du site.
  C'est un réglage de l'utilisateur, gardé avec les équipes (« Tout
  sauvegarder », « Restaurer ») ; vide, c'est la disposition automatique ;
  une sauvegarde d'avant donne le site d'aujourd'hui. Il ne change aucun
  calcul.
- **Le panneau** liste les colonnes et les rangées du bas. Chaque zone s'y
  déplace par **glisser-déposer** (on la saisit par son nom ; on la lâche
  dans une colonne, sur une zone dont elle prend le rang, ou parmi les
  rangées du bas) et par ses **boutons** : monter, descendre, colonne
  précédente, colonne suivante, « En rangée du bas » ; pour une rangée, « de
  la colonne » … « à la colonne » …, et « En colonne ». « Ajouter une
  colonne », « Retirer cette colonne vide », « Revenir à la disposition
  automatique ». **Au clavier** : chaque bouton, et les flèches quand une
  zone a le focus (haut, bas : son rang ; gauche, droite : sa colonne) ; le
  focus reste sur ce qu'on vient d'actionner. La scène se redessine à chaque
  geste ; **« Annuler » et « Rétablir »** (en haut de la page) défont et
  refont les gestes du panneau tant qu'il est ouvert — eux seuls : un
  changement d'équipes fait avant ne s'y défait pas.
- **Le point de départ.** Tant que rien n'est réglé, le panneau montre la
  disposition qui ressemble le plus aux deux bandes (une colonne par zone de
  la première bande, les zones de la seconde sous elles) : le premier geste
  part de là.
- **Les tailles viennent toujours des parts de surface** : chaque zone a
  exactement sa surface (sa part du site), jamais moins que la place de ses
  équipes et de ses machines. La largeur d'une colonne suit la somme des
  parts de ses zones ; dans une colonne, la hauteur d'une zone suit sa
  part ; une rangée du bas prend sa part sur toute la largeur des colonnes
  qu'elle longe. **Quand les parts ne tombent pas juste** — des colonnes
  qu'une rangée longe sont moins hautes que leurs voisines —, ce sont les
  largeurs qui s'ajustent : ces colonnes sont un peu plus larges, pour que
  leurs zones gardent leur surface. Le site reste un rectangle sans trou.
- **Les rangées du bas** : la plus large est toujours la plus basse (une
  rangée repose sur celles qui la portent). Deux rangées qui se chevauchent
  sans que l'une contienne l'autre ne peuvent pas être deux rectangles : la
  seconde est réduite aux colonnes où elle repose à plat, et le panneau le
  dit. Deux rangées ne changent de place (monter, descendre) que si elles
  longent les mêmes colonnes. Au plus quatre niveaux de rangées emboîtées :
  une rangée qui en ferait un cinquième redevient une zone de la dernière
  colonne, en le disant.
- **Des allées fines** (1,5 m) séparent les colonnes et les rangées : une en
  haut, sur toute la largeur — l'entrée est à son bout gauche, l'aire de
  pause à côté, au bord du site — ; une à gauche de chaque colonne ; une
  au-dessus de chaque rangée du bas. Chaque zone ouvre sur une allée ; les
  personnes et les chariots les suivent, au plus court.
- **La scène s'ouvre comme vous avez rangé les zones** (correction 21 b,
  évolution 21 f) : quand une disposition est réglée, la vue d'ouverture et
  « Tout voir » prennent **l'inclinaison de la maquette et un cap à peine
  tourné** (25°) — les colonnes se lisent de gauche à droite, les rangées du
  bas restent en bas de l'écran, comme dans le panneau, et les rayonnages,
  les tables et les personnes montrent une face latérale. (De face, au cap
  0, la scène se lisait comme un plan vu du dessus.) La caméra reste libre
  ensuite ; « Cadrer » garde l'angle choisi, « Tout voir » revient à cette
  vue. Sans disposition réglée, l'angle de trois quarts d'avant.
- **Un site disposé se cadre dans la partie libre de la toile** (évolution
  21 f) : hors de la barre de la caméra, et hors de la légende quand elle
  est dépliée — à côté d'elle ou au-dessus d'elle, là où le site est le plus
  grand —, au centre de cette partie. Aucune zone n'est sous la légende ni
  sous la barre à l'ouverture. Replier ou déplier la légende ne déplace pas
  la caméra ; « Tout voir » recadre selon son état du moment. Sans
  disposition réglée, le cadrage d'avant : toute la toile.
- **Les avions** se rangent le long du bord extérieur de la zone du quai :
  en bas du site ou à sa droite, là où elle a son plus long côté au bord ;
  si elle n'est pas au bord (ou sans quai), à droite, comme avant.
- **Ce que la page signale** : une zone absente de la disposition (un
  service qui reçoit sa première équipe) se range à la fin de la dernière
  colonne ; une zone citée deux fois, ou qui n'existe plus, est ignorée. Le
  bouton porte alors un nombre, et le panneau le dit en phrases — comme une
  boucle de zones partagées. Le premier geste range tout.
- **Sur un portable**, le panneau ouvert laisse une toile étroite : la
  légende s'efface le temps de disposer les zones, pour ne pas cacher le
  site ; elle revient à la fermeture du panneau (évolution 20 e).

**Les réglages du site, en un coup d'œil** (évolution 20). Tout ce qui
place et meuble les zones est un réglage de l'utilisateur ou une règle
automatique — jamais une valeur du code :

| Pour… | Où |
|---|---|
| dire qu'un service partage la zone d'un autre | fiche du service, « Avancé » : « Dans la vue en direct, partage la zone de » |
| régler la taille d'une zone | fiche du service, « Avancé » : « Part de surface, dans la vue en direct » |
| dire où va chaque zone | « En direct » : « Disposer les zones » |
| mettre des rayonnages dans une zone | fiche du service, « Avancé » : « Des rayonnages dans sa zone » |
| dire où attend ce qui est prêt | fiche de l'équipe de handling : « Ce qui attend le chargement se range dans la zone de : » |
| choisir le poste de travail d'une équipe | fiche de l'équipe : « Poste de travail, dans la vue en direct » |
| choisir le poste de travail de toutes les équipes d'un service | fiche du service, « Avancé » : « Poste de travail de ses équipes, dans la vue en direct » |

Aucun de ces réglages ne change un calcul ; sans eux, une sauvegarde
d'avant donne le site automatique. Le détail, règle par règle :
docs/CAHIER_DES_CHARGES.md, « Les règles du site de la vue en direct ».

### Où attend ce qui est prêt (évolution 20 c)

Par défaut, les lots finis qui attendent leur vol sont dessinés **dans la
zone du quai**. Dans une unité où ils attendent ailleurs, la fiche de
l'équipe de handling (page « Équipes ») a un choix de plus :

> **Ce qui attend le chargement se range dans la zone de :** le quai (par
> défaut), ou une autre zone du site.

- **Avec le réglage**, les lots finis qui attendent leur vol se dessinent
  dans la zone choisie, d'où qu'ils viennent : un lot qui vient de finir y
  roule depuis son atelier. Ils en partent au moment du chargement : à
  l'heure où le handling les prend, ils ne sont plus dessinés — comme ils
  quittaient le quai. Le quai ne montre plus que les camions et les
  chauffeurs. Une commande sans handling, qui attend son vol, se range au
  même endroit.
- **Dans la zone choisie**, tout se range à la suite, sans qu'un chariot en
  cache un autre : ce qui attend les services de la zone d'abord, puis ce qui
  attend le chargement.
- **Aucune autre aire de stockage n'est dessinée** : un lot qui attend un
  service attend dans la zone de ce service, comme avant — y compris un lot
  qui attend une autre équipe du service du quai.
- **Le compte des chariots dessinés ne change pas** : les mêmes lots, les
  mêmes chariots, à un autre endroit.
- **Le réglage vaut pour le service de l'équipe de handling** : ses équipes
  de handling montrent toutes le même choix ; deux équipes de handling dans
  deux services ont chacune le leur. Il se garde avec les équipes (« Tout
  sauvegarder », « Restaurer »), s'annule, et ne change aucun calcul ; une
  sauvegarde d'avant se relit sans lui : au quai.
- **Le choix désigne une zone par un de ses services** : si ce service
  rejoint plus tard la zone d'un autre (« partage la zone de »), ce qui
  attend le chargement le suit, et la fiche montre cette zone. Si la zone
  n'existe plus (le service est supprimé, ou n'a plus d'équipe), ou si c'est
  celle du quai lui-même, c'est le quai — la fiche le dit.

### Des rayonnages et des postes dans la même zone (évolution 20 d)

Le magasin a toujours des rayonnages. Un autre service peut en avoir aussi,
à côté des postes de ses équipes : dans sa fiche, section « Avancé », après
la part de surface et la zone partagée, une case de plus :

> **Des rayonnages dans sa zone** (non cochée par défaut).

- **Les rayonnages se rangent au fond de la zone**, en rangs sur sa largeur :
  la moitié de sa profondeur au plus. **Les îlots des équipes** — leurs
  tables, leurs chariots, leur machine — **gardent leur poste de travail et
  se placent devant** : les deux sont dessinés, jamais l'un sur l'autre. Une
  équipe réglée sur le poste « rayonnages » travaille entre ceux de la zone.
- **La zone garde la place des deux** : sa place minimale est celle de ses
  équipes et de ses machines, plus celle des rayonnages. Elle grandit s'il
  le faut ; la part de surface réglée ne descend pas sous cette place.
- **Avec d'autres machines** dans la même zone (des tunnels, une ligne
  robotisée) : les rayonnages au fond, puis les lignes, puis les tunnels ;
  l'ensemble ne passe pas les trois quarts de la profondeur, et les îlots
  restent devant. À l'étroit, machines et îlots se resserrent plutôt que de
  se recouvrir.
- **Le magasin en a toujours** : sa fiche le dit, sans case. Seul avec ses
  équipes, il reste l'entrepôt d'aujourd'hui, des rangées sur toute sa
  profondeur, quel que soit le poste de ses équipes. Dans une zone qu'il
  partage avec un autre service, ses rayonnages se rangent au fond, comme
  ceux d'un service qui a coché la case.
- **Un service qui partage la zone d'un autre** apporte ses rayonnages à
  cette zone. La case reste celle du service : la fiche d'un service dont la
  zone a déjà des rayonnages par un autre le dit sous sa case (« Aujourd'hui,
  sa zone a déjà ceux de … »).
- Le réglage se garde avec les équipes (« Tout sauvegarder », « Restaurer »),
  s'annule, et ne change aucun calcul ; une sauvegarde d'avant se relit sans
  lui : seul le magasin a des rayonnages, et le site est celui d'avant.

### En relief : se déplacer dans le site (évolution 16 b)

La page « En direct » s'ouvre **« En relief »** : la scène générée, dessinée dans un
canvas 2D, sans bibliothèque. La vue à plat (le plan dessiné de l'unité, avec
les mêmes données et la même heure rejouée) ne s'ouvre plus que par « Aller
à… » (évolution 23 a) ; les liens entre services s'y dessinent toujours
(« Liens dessinés »), mais « Voir sur le plan », dans « Liens entre
services », n'est plus montré.

- **La projection est orthogonale** : sans fuite de perspective, les tailles
  restent comparables. La caméra tourne autour du site (sur 360°), s'incline
  (de 25° à 80° au-dessus de l'horizon), se déplace et zoome.
- **Les gestes** : glisser déplace ; Maj + glisser, ou le bouton droit, tourne
  et incline ; la molette zoome autour du pointeur. Au doigt : un doigt
  déplace, deux doigts zooment et tournent.
- **Au clavier** (la scène a le focus) : les flèches ou ZQSD déplacent, A et E
  tournent, + et − zooment, Page précédente et Page suivante inclinent, 0
  montre tout.
- **À l'écran** : tourner à gauche, tourner à droite, incliner (plus haut,
  plus bas), −, +, « Cadrer » (le service choisi dans « Voir un service » ou
  d'un clic sur sa zone) et « Tout voir ».
- **À l'ouverture et sur « Tout voir »**, la caméra revient à l'angle de trois
  quarts (45°, vue isométrique) et cadre **le bâtiment et les avions présents
  à cette heure** — pas l'aire vide des avions de la journée (évolution 19,
  retouche) —, à la marge du cadrage près : 24 px, et jamais plus de 4 % du
  petit côté de la toile. Tant qu'on n'a ni déplacé ni zoomé, ce cadre y tient
  encore quand on tourne, qu'on incline ou qu'on change la taille de la
  fenêtre, et il suit les avions : un avion qui arrive hors du cadre
  l'élargit, le dernier parti le resserre. Devant un site que
  l'utilisateur a disposé (« Disposer les zones »), l'angle d'ouverture
  garde **l'inclinaison de la maquette, le cap à peine tourné** (25°) : ses
  colonnes vont de gauche à droite, ses rangées du bas sont en bas de
  l'écran (correction 21 b, évolution 21 f) ; et le cadre est le centre de
  la partie libre de la toile, hors de la barre de la caméra et de la
  légende dépliée.
- **Les murs sont bas** (50 cm) et ne se dessinent que du côté opposé à la
  caméra, quel que soit l'angle ; une zone s'ouvre sur le couloir. Les objets
  se dessinent du fond vers l'avant, pour l'angle courant.
- **Chaque service porte une étiquette** sur sa zone : son nom seul, en
  petit — elle ne cache pas la scène ; si elle doit s'écarter, un trait fin la
  relie à sa zone. Ses chiffres, « n au travail / n présents » (le créneau de
  15 min des indicateurs de charge, équipe par équipe, en personnes entières)
  et « n lots à faire » s'il y en a (les séjours en stock devant lui), se
  lisent **au survol**, **sur le service choisi**, et en permanence pour le
  seul goulot du moment. Les étiquettes restent droites, gardent la même
  taille à tout zoom et à tout angle, et ne se recouvrent pas ; celle d'une
  zone sortie de l'écran ne s'affiche pas.
- **Avec « réduire les animations »** (un réglage du système), la caméra
  passe d'un angle à l'autre sans animation.
- **Les couleurs** de la scène sont des mélanges des jetons de `ds.css`
  (`direct.css`) : elles suivent le thème, clair ou sombre.
- **La fluidité** : 60 images par seconde sur une unité fictive de 300
  personnes et 500 chariots, caméra en mouvement (le dessin d'une image :
  3 ms en moyenne à 1 920 px ; `tests/direct-ips-browser.cjs` le remesure, et
  depuis l'évolution 40, de près et de loin ; après la retouche 52.2 : de 4,3
  à 4,5 ms de près, avec les détails, de 4 à 4,3 ms à 10,9 pixels par mètre,
  de 3,1 à 3,2 ms de loin).

La caméra, l'ordre de dessin, les murs et la place des étiquettes sont dans
`direct-camera.js` ; la scène dans `direct-scene.js` ; ce qu'elle lit de la
journée dans `direct-etat.js` — trois modules sans navigateur. Le dessin est
dans `direct-dessin.js`, la vue et ses gestes dans `direct-vue.js`.

### En relief : le dessin (évolution 40)

La scène dit exactement les mêmes choses qu'avant — les mêmes objets, aux
mêmes places, en même nombre, dans les mêmes états —, avec plus de contraste
et quelques détails de métier (règle 18 de la charte), dans une palette
chaude où le décor reste en retrait (retouche 52.2) :

- **Les sols** : le site repose sur un socle, une dalle de 40 cm dont on voit
  les deux tranches tournées vers l'œil (sous le site et, du côté des avions,
  sous la route et l'aire), taupe. Le sol d'une zone est crème, sur un
  couloir plus clair, avec un liseré à 25 cm de son bord et des dalles de
  2 m, discrètes ; ses teintes « à surveiller » et « coince » s'en écartent
  au moins autant qu'avant.
- **Les ombres** : chaque boîte porte une ombre au sol, un aplat transparent,
  sans flou, d'autant plus longue que l'objet est haut ; la lumière vient
  toujours du même côté du site, elle ne tourne pas avec la caméra. Deux
  ombres qui se croisent ne foncent pas le sol. Un trait fin cerne le dessus
  de chaque boîte : un plateau clair ou un chariot d'inox ne se perd pas sur
  le sol.
- **Les objets** : une table, un plateau clair sur quatre pieds plus
  sombres ; un rayonnage, trois niveaux marqués d'un trait, des cartons entre
  eux (le même motif partout : il ne dit pas un stock) ; une ligne robotisée,
  un tapis plus sombre que ses flancs, où avancent ses plateaux quand elle
  travaille ; son bras, un boîtier au ton de machine (il n'est plus à
  l'accent) avec un voyant, allumé à la couleur du travail quand son équipe
  travaille, éteint et sombre sinon ; un tunnel, une bande sombre le long de
  ses grandes faces, son dessus éclairé quand il lave ; une personne, une
  coiffe claire. **Une personne** se dessine 1,2 fois plus grande que le
  décor, de près comme de loin, à la même place. **Un chariot** a un corps
  d'inox, le même pour tous, qui porte la couleur de sa compagnie — celle de
  sa pastille dans tout l'outil, choix de l'utilisateur compris : de près,
  une pastille carrée sur ses faces vues ; de loin, ou dans une file serrée
  où le voisin la cache, son dessus. De près, un chariot d'équipement garde
  un bandeau en haut ; un retour sale a le corps entier à sa couleur. Un lot
  de commandes de plusieurs compagnies prend un ton neutre. Chaque pastille,
  et le ton neutre, tient 3 pour 1 au moins contre chaque face d'un chariot,
  dans les deux thèmes : en thème clair, ses faces s'éclaircissent pour cela
  (retouche 52.3). Les détails se
  posent sur les faces tournées vers l'œil, à tout angle.
- **De loin**, sous 10 pixels par mètre, les détails ne se dessinent pas : une
  table et un rayonnage redeviennent des boîtes ; les dalles, les coiffes, les
  pastilles et les bandeaux des chariots disparaissent ; la couleur de la
  compagnie d'un chariot passe sur son dessus ; les ombres restent. Une grande unité s'ouvre à « Tout voir » avec
  ses détails.
- **Les bulles** : l'état d'une personne se lit aussi à un signe (règle 16).
  Au-dessus des personnes sans travail d'une équipe, une bulle « … » suivie
  de leur nombre — dans une zone où plus de trois bulles « … » se
  poseraient, une seule par service, avec leur total, et une seule pour la
  zone quand plus de trois services l'auraient ; au-dessus de l'aire de
  pause, une seule bulle « II »
  suivie du nombre de personnes qui s'y tiennent (sans celles qui y vont ou
  en reviennent). Jamais une bulle par personne, aucune pour le travail,
  l'appui ou le chemin. Une bulle est un petit cartouche arrondi, cerné de la
  couleur de l'état, son texte en 13 px, à 2,2 m à l'échelle des personnes
  (2,64 m : elle monte avec elles) ; elle se pose avec les étiquettes,
  sans en recouvrir aucune : si la place manque, l'étiquette passe avant. Un
  vol suivi la pâlit comme les personnes.
- **La légende**, derrière le « ? », garde ses mots et gagne les deux signes
  (« … sans travail : leur nombre, par équipe, service ou zone ») ; elle dit
  ce que porte un chariot : « chariot : à la couleur de sa compagnie »,
  « équipement : un bandeau en plus », « retour sale ».

Toutes les couleurs viennent des jetons `--dv-…` de `direct.css`, faits des
jetons du visuel, dans les deux thèmes (`docs/DESIGN_SYSTEM.md`).

### En relief : les ateliers et les personnes (évolution 16 c)

La scène respecte les réglages de la simulation :

- **Un atelier réglé = un îlot**, dans la zone de son service, ni plus ni
  moins : les ateliers de « Équipes ». Un atelier ajouté ou retiré dans les
  réglages apparaît ou disparaît dans la scène. Son nom s'écrit sous son îlot
  à partir du zoom où il se lit. Si les îlots d'un service ne tiennent pas
  dans sa zone, ils se resserrent tous ensemble : aucun n'est supprimé, aucun
  ne déborde sur la zone voisine.
- **Chaque atelier montre exactement ses personnes** : celles du réglage
  (saisies ou calculées), à ses horaires. Un atelier de deux personnes montre
  deux personnages. À chaque créneau de 15 minutes, leur nombre est celui des
  présents aux indicateurs de charge, et leur répartition par état aussi
  (une mise à disposition, une équipe d'appui, une équipe en heures sup après
  son horaire comprises).
- **Le poste de travail** d'une équipe dit ce sur quoi elle travaille, dans
  sa fiche (Équipes › Équipes une par une : « Poste de travail, dans la vue en
  direct ») : **des tables** (une pour deux personnes, une au moins, les
  personnes debout autour), **des trolleys** (pas de table : chaque personne à
  côté d'un trolley), **une machine** (la ligne robotisée ou les tunnels de
  lavage, les personnes autour), **des rayonnages** (les personnes vont et
  viennent entre les rangées de l'entrepôt), ou **aucun** (les personnes
  seules). Par défaut :
  une machine pour un atelier de type robot ou lavage ; des trolleys pour les
  services armement et dotation ; des rayonnages pour le magasin ; des tables
  pour tous les autres. Le réglage se garde avec les ateliers (« Tout
  sauvegarder », « Restaurer ») ; une sauvegarde d'avant prend les défauts ; il
  ne change aucun calcul.
- **Le poste de travail, pour tout un service d'un coup** (correction 21 c) :
  dans la fiche d'un service, section « Avancé », à côté de « Des rayonnages
  dans sa zone » : **« Poste de travail de ses équipes, dans la vue en
  direct »** — « laisser à chaque équipe » (par défaut), ou des tables, des
  trolleys, une machine, des rayonnages, aucun : les mêmes mots que dans la
  fiche d'une équipe. Le choix vaut pour les équipes du service qui n'ont
  pas leur propre réglage ; une équipe peut toujours avoir le sien, et sa
  fiche dit « celui de son service » tant qu'elle n'en a pas. La fiche du
  service dit combien de ses équipes ont le leur. Le réglage se garde avec
  les équipes, s'annule, et ne change aucun calcul ; une sauvegarde d'avant
  se relit sans lui.
- **La couleur d'une personne dit son état** : au travail (le bleu du travail) ; sans
  travail, en attente du service d'avant (l'avertissement) ; en pause, en
  appui ou en chemin (neutre). La légende le rappelle dans la bande.
- **Ce qui est une mise en scène** : une personne au travail est à son poste
  et bouge légèrement pendant la lecture ; en pause, elle est dans l'aire de
  pause ; elle rejoint son poste dans les deux minutes rejouées qui précèdent
  le créneau où elle y est (du bord de sa zone à son arrivée, de la pause
  quand elle en revient) et le quitte dans les deux minutes qui suivent. La
  page le dit sous la légende : « Les ateliers et le nombre de personnes sont
  ceux de vos réglages ; le moteur calcule combien de personnes sont dans
  chaque état ; leurs déplacements sont une mise en scène. »

### En relief : ce qui circule (évolution 16 d)

La scène montre ce que la journée déplace, lu dans son résultat — le journal
des lots, les séjours en stock, les vols, les tournées :

- **Les lots sont des chariots** : un chariot par tranche de repas, un au
  moins par lot. La tranche est dite dans la légende — « un chariot = 50
  repas » ; une journée qui compterait plus de 500 chariots en stock la
  double, autant de fois qu'il faut. **Une couleur par nature** : les repas,
  l'équipement (armement, dotation, roulés couverts), le retour sale.
- **Un lot en cours est dans l'îlot de son atelier**, de son début à sa fin au
  planning : posé au bout d'une table pour un atelier « tables » ; pour un
  atelier « trolleys », c'est le trolley sur lequel on travaille.
- **Un lot en stock attend dans la file du service qui va le prendre**
  (les séjours du résultat : de, vers, entrée, sortie), en rangs depuis le
  couloir : la file se voit. Les chariots en file devant un service sont
  exactement ses lots en stock. Une longue file s'étale devant les îlots,
  puis s'entasse, sans sortir de sa zone.
- **Une zone n'a qu'une file** (correction 21 a). Dans une zone qui réunit
  plusieurs services — la préparation et le montage, ou deux services qui
  partagent une zone —, ce qui attend se range à la suite, service après
  service, dans l'ordre de la zone ; puis ce qui attend le chargement ; puis
  les retours sales, dans la zone de la plonge. Aucun chariot n'en recouvre
  un autre. Le compte des chariots dessinés ne change pas ; une zone où une
  seule chose attend garde sa file, à la même place.
- **Ce qui est prêt avant le chargement attend au quai du handling** — ou
  dans la zone que l'équipe de handling a choisie (« Où attend ce qui est
  prêt », plus haut) ; sans handling, au bout du couloir, du côté des avions.
- **Chaque tournée du handling est un véhicule** — un camion ou un véhicule
  léger, celui du résultat : il part du quai à son départ, rejoint l'avion de
  son vol au bord de la scène, et revient ; hors de son trajet, il n'est pas
  là.
- **Chaque vol est un avion**, au bord de la scène, avec son numéro et son
  heure. Il décolle à son départ. Chargé en retard, il attend son
  chargement : passé son heure, son étiquette prend la couleur critique et dit
  le retard (« NO101 · 06:10 · retard 20 min ») ; chargé, il décolle. Un vol
  qu'aucun handling ne charge reste un avion, sans retard à dire : le résultat
  ne dit pas quand il est chargé. Seuls les vols **qu'on charge** (une
  tournée est en route vers eux ou les charge) ou **qui partent dans
  l'heure** portent leur étiquette, six au plus, les plus proches d'abord ;
  un autre la porte au survol de son avion. Un vol qui a passé son heure sans
  être chargé garde sa dérive critique.
- **Les retours sales rejoignent la file de la plonge**, puis passent dans
  leur tunnel : chaque tunnel s'anime quand il lave, et seulement lui. Un
  lavage passé en relais reste dans son tunnel quand l'équipe change — seuls
  les personnages changent. Un lavage arrêté à une fin de présence reste
  devant son tunnel, marqué « arrêté », jusqu'à sa reprise ; ce qui reste le
  soir reste visible devant la plonge.
- **La ligne robotisée s'anime quand son équipe travaille** : ses plateaux
  avancent, et sa cadence est écrite au-dessus d'elle (« 300 plateaux par
  heure »). Au repos, elle est grise et immobile.
- **Ce qui est une mise en scène** : le chemin d'un chariot. Au moment où un
  lot change de service, ses chariots roulent en convoi de l'îlot qui vient de
  le finir à la file du service suivant, en deux minutes rejouées, poussés par
  un personnage (au neutre : il n'est compté dans aucune équipe) ; un retour
  sale arrive de même par le couloir, depuis la route. Un avion est là trois
  heures avant son départ ; son décollage dure trois minutes. Les nombres, les
  heures et les états, eux, sont ceux du résultat : rien ne circule quand rien
  n'attend.

### En relief : lire et agir (évolution 16 e)

La scène dit où regarder, et répond quand on la touche. Rien n'y est décidé :
tout vient du module des réponses (`moteur/reponses.js`), sans règle ni seuil
nouveau.

- **Le sol d'une zone se teinte** : neutre ; **avertissement** quand un
  arrivage y attend au-delà du seuil d'attente des réglages (« Attente d'un
  arrivage »), ou que des personnes y travaillent après leur horaire ;
  **critique** quand le service est un goulot du jour et que l'heure rejouée
  est dans le moment où il coince — après la fin d'horaire de l'équipe qui
  dépasse, jusqu'à sa fin ; ou autour de chaque lot par lequel une commande ou
  un vol part en retard, de son début à sa fin. Une zone teintée le dit aussi en
  un mot dans son étiquette (« à surveiller », « coince ») : jamais la couleur
  seule.
- **Le goulot du moment** porte un contour qui pulse (fixe avec « réduire les
  animations ») et son étiquette reprend la phrase de la Synthèse :
  « Montage : l'équipe … finit à hh:mm pour hh:mm », ou « Montage : 12
  commandes ou vols partent en retard par ses lots ».
- **À l'ouverture**, l'heure rejouée est le moment où le premier goulot du
  jour commence à coincer ; sans goulot, le pic de travail. Quand la journée
  de vols change (un autre jour du programme), l'heure que l'on a choisie se
  garde, tant que la nouvelle journée la contient ; sinon — ou si l'on n'a
  rien choisi — la journée s'ouvre à son heure d'ouverture, et l'heure
  choisie revient dès qu'une journée la contient (version 1, correction
  23 a). Un autre programme importé repart de zéro.
- **Sous la scène, la barre du temps** : les personnes au travail (une aire),
  dessous les arrivages en attente (une ligne), un repère par départ de vol
  (plus haut et critique s'il est en retard), les jours marqués (« J−1 »,
  « J »…). On y déplace l'heure à la souris, au doigt, ou aux flèches (un quart
  d'heure ; avec Maj, une heure ; Début et Fin).
- **Les commandes** : lecture et pause (la barre d'espace), la vitesse, « Pas
  à pas », et **« Point suivant »**, qui saute au prochain moment à regarder —
  le début d'un goulot, un chargement en retard — et l'annonce.
- **Un clic sur un service** (sa zone, ou son bouton dans le panneau) ouvre
  son détail : ses personnes par état, ses équipes et leur horaire, ses lots à
  faire, ses arrivages en attente avec leur attente, ses personnes sans
  travail et ce qu'elles attendent, sa courbe de charge. Un service qui n'a
  aucune équipe n'est pas dans la scène (la vue à plat peut en choisir
  un) : le panneau le dit et propose, comme
  celui du plan dessiné, d'ajouter une équipe ou d'ouvrir le service. Sans
  journée à rejouer, il le dit et mène à la description de l'unité.
- **Un clic sur un chariot ou un avion suit ce vol** : ses lots, sa tournée et
  son avion restent nets partout, le reste pâlit, et la phrase qui explique
  son retard s'affiche — celle de la Synthèse (« Vol NO101 (06:10) chargé
  4 h 02 après sa limite — commande pas prête. … »). **Échap annule** : le vol
  suivi d'abord, puis le détail du service.
- **Tout se fait au clavier** : la liste des services du panneau est une liste
  de boutons ; les flèches déplacent l'heure sur la barre du temps, la caméra
  sur la scène.
- Pour laisser sa place à la scène, la vue en relief ne montre plus l'en-tête
  du plan dessiné (« Voir un service ») ni sa bande de chiffres : le panneau
  les remplace. Une zone où il n'y a personne et rien à faire ne dit que son
  nom.

La lecture est dans `direct-lire.js` (sans navigateur) ; la barre du temps dans
`direct-temps.js` ; le panneau dans `direct-panneau.js`. Le module des réponses
gagne `quand(r, args, o)` : le détail de « où et quand ça coince » — les
arrivages qui attendent, les lots par lesquels quelque chose part en retard —
lu par les mêmes fonctions que ses réponses, qui ne changent pas.

### En relief : les cinq réponses, à côté de la scène (évolution 16 f)

À droite de la scène — dessous sur un écran étroit (moins de 1 100 px) —, le
panneau « En ce moment » répond aux cinq questions de l'évolution 15, dans
leur ordre, lues dans son module (`moteur/reponses.js`) et dites dans les mots
de la Synthèse :

1. **Les personnes**, par service, à l'heure rejouée : au travail ; en
   pause, en appui ou en chemin (les mots de la légende : tous les présents
   qui ne sont ni au travail ni sans travail — des chauffeurs sur la route en
   sont) ; sans travail ; présents — celles des indicateurs de charge,
   entières, comme dans la scène. Pour chaque service, les trois premières
   colonnes font les présents. L'unité en dernière ligne ; dessous, la réponse de la
   journée (« Il faut … personnes, … sont présentes »). Le nom de chaque
   service est un bouton : il ouvre son détail.
2. **Où ça coince** : à cette heure — les goulots du jour qui coincent
   maintenant, avec leur phrase, et les services à surveiller — puis sur la
   journée, la carte de la Synthèse.
3. **La fin de chaque service** et ses heures sup : une ligne par service et
   jour de travail, sa fin contre son horaire.
4. **Ce qui part en retard**, avec la cause : les exceptions de la Synthèse.
5. **Ce que change l'essai**, s'il y en a deux (Résultats › Comparer deux
   essais) : la carte de la Synthèse, et le choix **« Référence / Essai »** —
   la scène rejoue l'un ou l'autre à la même heure, avec ses ateliers, ses
   personnes et ses réponses tels qu'ils étaient quand on l'a retenu. Le même
   choix une seconde fois, ou « Journée en cours » sur la scène, revient à la
   journée en cours.

La mise en page des cinq réponses est dans `direct-questions.js` (sans
navigateur). La vue à plat montre toujours la journée en cours.

**En tête du panneau, les chiffres cumulés à l'heure rejouée** (correction
23 h), en une ligne : ceux que seule la bande de la vue à plat montrait, avec
ses mots. « À 05:10 · commandes prêtes jusqu'ici : 7 sur 17, dont 3 en retard
· 2 commandes en retard à cette heure · 9 services au travail, 2 attendent le
service d'avant » :

- **les commandes prêtes jusqu'ici**, sur le total de la journée, et combien
  l'ont été en retard (« toutes à l'heure » sinon) ;
- **les commandes en retard à cette heure** : leur échéance est passée et
  elles ne sont pas prêtes ;
- **les services au travail** à cet instant, et **ceux qui attendent le
  service d'avant**.

La ligne suit le curseur, la lecture et les flèches du temps ; elle reste en
tête avec le détail d'un service ou un vol suivi, et lit la journée que rejoue
la scène (« Référence » ou « Essai »). Rien n'est calculé de plus : ce sont
`chiffresCumules` et `morceaux` de `plan-rejoue.js`, ceux de la bande. Un
service est « au travail » dès qu'une de ses tâches est en cours ; le tableau
« Les personnes », dessous, compte les personnes à leur poste : les deux
lectures ne se recouvrent pas toujours (pendant qu'un vol est livré, le
handling est « au travail » dans la ligne, et ses chauffeurs « en chemin »
dans le tableau).

**Dans la vue à plat**, « Tout voir » compte maintenant toutes les zones
dessinées — les services, mais aussi les zones de production, les locaux, les
chambres froides, les équipements et les circulations : un plan dont des zones
sont à des coordonnées négatives (à gauche des services) n'est plus coupé.

### En relief : la scène d'abord (évolution 16, retouches)

Sur un portable (1 366 × 768), la scène passe avant ce qui l'entoure :

- **Le site cadré remplit la toile** — à l'ouverture, sur « Tout voir » et
  quand la fenêtre change de taille : aucune bande de la toile n'est gardée
  libre, et la marge ne dépasse pas 5 % (24 px, et jamais plus de 4 % du petit
  côté). Vu de trois quarts, un site rectangulaire touche ses marges du côté
  qui le limite — la hauteur sur une toile large ; les commandes de la
  caméra se posent dans un coin, par-dessus.
- **La légende se pose dans un coin de la toile** (jusqu’à l’évolution 34 :
  depuis, elle est derrière le « ? » de la page), en bas à gauche, et se
  replie d'un clic sur son titre (évolution 19, retouche ; elle tenait sur une
  ligne au-dessus de la scène, dépliée par « Tout lire ») : les personnes, ce
  qui circule, la tranche d'un chariot, la note et les gestes de la caméra. Le
  choix est retenu dans ce navigateur.
- **La légende ne cache pas la scène** (correction 21 d). Sans choix retenu,
  elle s'ouvre **repliée sous 1 500 px de large** (un portable : la scène
  d'abord) et dépliée sur un grand écran. Le choix de l'utilisateur — un
  clic, ou Entrée, sur son titre — est retenu et l'emporte ensuite, quelle
  que soit la taille de l'écran ; l'état pris à l'ouverture, lui, n'est pas
  un choix : rien n'est enregistré. **Dépliée, elle ne recouvre jamais plus
  de 20 % de la toile** : au plus 40 % de sa largeur et la moitié de sa
  hauteur ; sur une petite toile, son contenu défile.
- **L'en-tête tient sur une ligne** (évolution 19, retouche) : le titre de la
  page, le choix de la journée de vols d'un programme daté, « En relief / À
  plat » et « En ce moment ». La phrase d'introduction n'est plus à l'écran
  (les lecteurs d'écran la lisent encore). À 1 366 × 768, la toile fait au
  moins 560 px de haut.
- **« Plein écran »**, avec les commandes de la caméra (évolution 19,
  retouche) : le menu et l'en-tête sont masqués, la scène prend toute la
  fenêtre ; le bouton devient « Quitter le plein écran », et Échap en sort.
  Ce n'est pas le plein écran du navigateur ; quitter la page ou passer « À
  plat » en sort aussi.
- **Sous 1 500 px de large, « En ce moment » est replié à l'ouverture** de la
  scène en relief (sous 1 200 px pour le plan dessiné, comme avant). Depuis
  l'évolution 29 (b), il est fermé à chaque arrivée sur la scène en relief,
  quelle que soit la largeur. Son
  bouton l'ouvre et le choix est retenu dans ce navigateur ; choisir un
  service l'ouvre aussi, pour la visite, sans rien retenir.
- **Les étiquettes couvrent moins de 15 % de la toile** à l'ouverture : le nom
  seul des services, les chiffres au survol, six vols étiquetés au plus (voir
  plus haut).
- **Le tableau « Les personnes » tombe juste** : sa colonne du milieu est
  « En pause, en appui ou en chemin », et la somme des trois colonnes fait
  les présents, pour chaque service et pour l'unité.

## Lire le plan rejoué et le planning

**Le plan rejoué** — la vue « À plat » de « En direct », ouverte par « Aller à… » (évolution 23 a) — montre la journée calculée à
l'heure rejouée — à l'ouverture, le moment où le premier goulot du jour
commence à coincer ; sans goulot, le créneau où le plus de personnes sont au
travail. Rien n'y est recalculé : il lit le résultat du moteur et ses
indicateurs. Ce qui suit décrit sa vue **« À plat »** (le plan dessiné) ; la
vue « En relief » est décrite plus haut.

- **La couleur d'un service dit son état** : rempli du bleu du travail, il travaille ;
  de la couleur d'avertissement, son équipe est là mais attend le service
  d'avant ; gris, il a fini ; gris clair à contour pointillé, il n'a pas
  commencé. La légende, à droite de la bande, le rappelle.
- **Au centre** : « 4 au travail / 6 présents » (le créneau de 15 min des
  indicateurs de charge) et, s'il y en a, « 3 en file » — ce qui attend son
  équipe. Au-dessus, la pastille « n repas en stock » ou « n u à laver ».
- **Les traits de « Ce qui circule »** relient deux services qui ont des
  repas en stock entre eux à cette heure ; plus le trait est épais, plus il y
  en a, la pointe à l'arrivée ; les trois plus épais disent leur quantité.
  Au-delà de huit, « + n liens » dans la bande. Pendant la lecture, des
  points avancent le long des traits (« un point = 50 repas ») : là où ils
  s'accumulent, le travail attend. Les autres choix de « Liens » montrent
  les liens configurés de l'unité.
- **Les camions (ou VL)** du handling vont du quai vers le bord du plan, du
  côté des avions, pendant leur trajet, puis reviennent.
- **La bande** au-dessus du plan cumule depuis le début de la journée :
  « commandes prêtes jusqu'ici : 12 sur 30, toutes à l'heure », les commandes
  en retard à cette heure, les services au travail et ceux qui attendent.

**Le planning des équipes** (Résultats › Planning des équipes) dit qui
travaille quand : d'abord toute l'unité sur un écran, puis le détail d'un
service.

- **La vue d'ensemble** (jusqu'à l'évolution 29 c ; depuis, chaque service
  a ses équipes dessous, toujours visibles) : à l'ouverture, tous les services sont repliés — une
  ligne par service, de l'amont vers l'aval, avec son nom, le nombre de ses
  équipes et « pic au travail / présents » ; sur l'axe du temps, sa courbe de
  charge (présents en trait, au travail en aire, le pic marqué) et un trait
  fin par lot (dans la couleur du retard s'il finit après sa limite).
  Survoler le nom d'un service donne son résumé : le pic, son heure, les
  présents, l'occupation, les heures sup.
- **Le relais à la plonge** (évolution 18) : un vol que deux équipes de
  plonge se passent se dessine sur leurs deux lignes, chacune pour sa part,
  avec un petit triangle à la jointure ; au survol, « repris par … à hh:mm »
  et « commencé par … ». Une équipe qui arrive après un trou reprend d'abord
  le lavage arrêté (correction 19) : la reprise se dessine comme un relais,
  avec son trou ; au survol, « arrêté à hh:mm, repris par … à hh:mm ». Un
  lavage arrêté que personne ne reprend ce jour-là va jusqu'à la fin de la
  présence, avec un petit carré, et dit ce qu'il reste à laver le lendemain.
- **Le relais sur la ligne du robot** (évolution 21) : une commande qu'une
  équipe de robot a avancée pour la suivante se dessine sur leurs deux
  lignes, chacune pour sa part, avec le même petit triangle à la jointure ;
  au survol, « avance pour … : n vols », « repris par … à hh:mm » sur la
  part de l'équipe qui avance, « avancé par … : n vols, de hh:mm à hh:mm »
  sur celle de l'équipe qui reprend.
- **Déplier** (jusqu'à l'évolution 29 c) : un clic sur la ligne d'un service montre son résumé en entier,
  puis ses équipes, une ligne chacune, avec leur nombre de personnes ; « Tout
  déplier », « Tout replier ». Le navigateur retient les services dépliés.
  Depuis, rien ne se déplie : le résumé d'un service se lit dans le panneau
  d'une de ses barres.
- **« Sans lot ce jour (n) »** : en bas, repliée (dépliée depuis l'évolution 29 c), la ligne des équipes qui
  n'ont aucun lot le jour affiché — mises à disposition, équipes d'appui,
  équipes sans commande, services entiers compris. Un shift d'un robot dont
  un autre shift a des lots ce jour-là n'y est pas : il reste sous son robot
  (évolution 52).
- **Un jour à la fois** : un onglet par jour de travail qui a des lots
  (« veille », « jour des vols »…), avec le nombre d'équipes qui y
  travaillent ; à l'ouverture, celui qui a le plus de lots. **Le jour de
  travail que l'on choisit se garde quand la journée de vols change**
  (version 1, correction 23 a), tant que la nouvelle journée a des lots ce
  jour-là — pour comparer le même jour de travail d'une journée à l'autre
  sans recliquer ; sinon le planning ouvre le jour le plus chargé, et le
  choix revient dès qu'une journée l'a de nouveau. Sans choix, rien ne
  change ; un autre programme importé repart de zéro. « Un jour » cadre
  du premier début de lot moins 30 min à la dernière fin plus 30 min, et
  remplit la largeur (une heure fait au moins 40 px) ; « 6 h » pour le
  détail ; « Tous les jours » les montre tous à la fois. Ctrl + molette
  change de zoom sous le pointeur ; on glisse pour se déplacer. La période
  visible est écrite dans le coin de l'axe ; l'axe (le jour, les heures) et
  les noms restent à la vue.
- **La place** : le planning prend toute la hauteur qui reste dans la
  fenêtre ; « Plein écran » recouvre le menu et l'en-tête, Échap en sort. La
  légende, sur la ligne des boutons, ne montre que les signes présents à
  l'écran ; son bouton la replie. (Évolution 29 c : elle tient sur une ligne,
  sous les boutons, sans bouton — les classes, le temps sans travail avant le
  premier lot, l'attente, les heures sup ; les autres signes sont derrière
  « ? ».) La colonne des noms s'élargit jusqu'à
  260 px ; un nom coupé se lit en entier au survol.
- **Une barre** est un lot (3 px de large au moins) : pleine, l'équipe
  prépare ; la bande fine devant, le lot attend le service d'avant ; un trou,
  une pause prise ; un motif, le robot ou le lavage ; une encoche, deux
  étapes faites d’un bloc. Un contour critique et une alerte : le lot finit
  après la limite de sa commande.
- **La bande hachurée** devant le premier lot d'une équipe : elle est là,
  sans travail, de son arrivée à son premier lot. Au survol : sa durée, et ce
  qu'elle attendait (l'ouverture d'une mise à disposition, avec son heure ;
  son amont ; son matériel).
- **La marge** : le petit trait après la barre du dernier lot d'une commande
  est sa limite (« prête avant ») ; le pointillé qui l'y relie, c'est la
  marge. En retard, le trait tombe dans la barre. Quand la limite est après
  la fenêtre affichée, le pointillé s'arrête au bord droit, où une flèche
  dit son heure au survol.
- **Le détail à la demande** : survoler une barre, ou la rejoindre au
  clavier, donne la commande, le début, la fin, la durée, l'attente et la
  marge ; un clic met sa commande en évidence dans toutes les équipes
  (Échap annule). Le trait vertical, à l'encre, porte l'heure rejouée.

## Lire les indicateurs

- **Commandes prêtes jusqu’ici** (la bande au-dessus du plan rejoué) : les
  commandes prêtes depuis le début de la journée jusqu’à l’heure rejouée, sur
  toutes celles de la journée, et combien l’ont été après leur heure de
  chargement (« toutes à l’heure », « dont 2 en retard ») ; jamais « — ».
- **En retard à cette heure** : commandes dont l’heure de chargement est passée
  et qui ne sont pas encore prêtes.
- **Services au travail** / **qui attendent** : services qui préparent, et
  services dont l’équipe est là mais dont le service d’avant n’a pas encore livré.
- **Point d’attention** : le poste qui attend son amont depuis le plus
  longtemps à cet instant, et, sur la journée, celui qui a le plus attendu.
  Pour un service choisi : ses équipes et ses lots avec leurs heures.
- **La journée calculée** : classes à l’heure, retard le plus long, dernière
  sortie, attente cumulée, homme-heures, classes sans atelier.

L’échéance vaut départ moins délai de chargement : celui de la compagnie
s’il est réglé dans « Commandes », sinon celui des Réglages (évolution 52).
Ces états concernent la production ; ils ne mesurent pas le retard avion.

**Scénarios A/B** (Résultats › Comparer deux essais). La journée étant déjà
calculée, une capture **fige** les réglages et leurs résultats. Changez un
atelier, le barème ou un horaire, capturez B : le tableau sépare les réglages
des résultats, fait ressortir les lignes qui diffèrent et écrit, sur chaque
résultat, son écart signé et fléché, « mieux » ou « moins bien ». Le calcul n’a aucun aléa : réglages
identiques ⇒ chiffres identiques, et la note le dit. Un nouveau programme de
vols efface les captures.

## Import CSV simplifié

Le programme s’importe aussi en Excel, feuilles « Départs » et « Retours » :
le plus simple est d’exporter le programme actuel puis de le modifier. Voir
[les formats Excel](docs/FORMATS_EXCEL.md).

Utiliser **Télécharger le modèle**. En-têtes attendus (les mots du métier
depuis l'évolution 43 a), insensibles à la casse, aux accents et aux espaces
en trop :

```csv
Vol,Compagnie,Avion,Départ ou retour,Heure de départ,Heure d’arrivée,Business,Premium,Économie,Équipage,Repas spéciaux
DEMO001,DEMO,A320,départ,12:00,,0,0,100,4,3
DEMO-RET001,DEMO,A320,retour,,08:00,0,0,100,4,0
```

`Avion`, `Équipage` et `Repas spéciaux` sont facultatifs. Toutes les autres
colonnes sont obligatoires. Les anciens en-têtes (`vol_id`, `compagnie`,
`type_avion`, `sens`, `heure_std`, `heure_sta`, `nb_BC`, `nb_PC`, `nb_YC`,
`nb_CREW`, `nb_SPML`) et les valeurs `DEP` et `RET` se lisent encore.
`Heure de départ` doit être renseignée pour un départ, `Heure d’arrivée` pour
un retour, au format HH:MM. Les quantités sont des entiers positifs ou nuls, avec au moins une
quantité non nulle par ligne. Une ligne représente un départ ou un retour ;
un même identifiant ne peut pas être répété dans le même sens.

Virgules, points-virgules et champs entre guillemets sont pris en charge.
Toute erreur refuse le fichier entier et conserve le jeu précédent. Taille
maximale : 2 Mo. **Le XLSX Winrest et ses lignes de prestations ne sont pas
encore pris en charge.** Aucun effectif passager n’est déduit de cet export.

## Dessiner et détailler le plan

**Équipes › Plan de l’unité** (version 2 ; en version 1, « Aller à… », « Placer
ce service sur le plan » dans la fiche d’un service, ou « Modifier le plan »
dans la vue à plat) ouvre l’éditeur en
pleine page : à gauche les **calques**, rangés par type (services, zones de
production, locaux, équipements, circulations) et recherchables ; au centre le
plan, avec sa barre d’outils flottante (Sélection, Rectangle, Polygone, Main ;
Aimantation, Grille) ; à droite **la zone choisie** (identité, géométrie,
statut). « Terminer » ramène à la page d’où l’on venait.
Les stockages sont des fiches rattachées aux services, sans contour individuel.
Ajouter des locaux et équipements, les nommer, choisir
une couleur, dupliquer, masquer ou verrouiller leur géométrie.

Les contours gardent la même épaisseur à tout zoom ; les poignées sont des
carrés de 8 px, et la taille de la zone choisie s’affiche sous son coin. Une
zone fixée porte un cadenas ; l’inspecteur grise et explique ses actions. L’aimantation et les guides
facilitent l’alignement ; Espace + glisser déplace la vue. **Annuler / Rétablir**
couvre les gestes et les imports. **Centrer la sélection** permet de travailler
sur une petite pièce. L’édition est compatible avec les anciennes positions
sauvegardées et les anciens exports JSON.

Les nouvelles zones sont des annotations, sans charge simulée. Les ateliers
reliés au moteur conservent leur identité. La sauvegarde dans le navigateur est
automatique ; **Exporter le plan** permet de conserver une copie indépendante.

Voir le **[guide de l’éditeur](docs/EDITEUR_PLAN.md)** pour les gestes, raccourcis,
imports, sauvegardes et limites.

## Ateliers de travail

L'onglet **Ateliers de travail** décrit qui fabrique quoi, quand, et à combien.
Un atelier est une équipe dans un service : un nom libre (« Prépa CRL BC »),
une **heure de début que vous donnez**, un effectif, et une liste **ordonnée**
de lots à fabriquer. La fin est calculée. Un atelier **robot** travaille à son
débit et refuse de tourner sous son effectif minimum.

L'unité de fabrication est la **compagnie × classe** (`CRL/BC`, `AF/YC`…),
déduite du programme de vols. Son parcours se lit dans le graphe du Centre des
flux : un service ne travaille un lot que lorsque **tous ses fournisseurs** ont
livré ses classes — c'est là que les branches food, matériel et armement se
rejoignent.

**Effectif calculé ou constant.** Dans un service calculé, le nombre de
personnes d'une équipe se déduit de son travail : heures par vol × vols de
chaque compagnie qu'elle prépare, divisé par les heures travaillées de son
poste (pauses déduites), arrondi au-dessus ; la journée se joue ensuite avec
cet effectif. La case **« Effectif constant »** de la fiche du service rend
la saisie à la main ; chaque équipe peut faire autrement que son service, avec
son choix **« Effectif »** (comme le service, dépend des vols, constant). Un
poste constant n'a **pas d'heures par vol** : ses commandes passent dans ses
heures de présence ; pour essayer un effectif sur un poste qui dépend des vols,
**« Effectif imposé (essai) »** applique les heures par vol à l'effectif
saisi. Chaque service a aussi ses **superviseurs /
coordinateurs** : hors production, gardés pour le budget quotidien.
Un service peut aussi n'avoir qu'**un seul atelier** (le BOB, les checkeurs) :
x personnes, une heure, et les compagnies qu'il fait, cochées une à une. Constants par défaut : CF départ food, magasin,
légumerie, duty free, appros. Le robot, la plonge, le handling et les mises à
disposition gardent toujours leur effectif saisi. Une mise à disposition (les
appros, le magasin…) a ses **personnes sur la journée** : 2 aux appros, ce sont
2 personnes en tout, une présence chacune ; elles comptent dans l'effectif du
jour et le budget, pas dans les durées. La plonge peut avoir des **équipes hors
tunnel** : constantes, ou calculées d'après leurs heures par vol × les vols
qui reviennent.

Le barème des heures de travail est **non calibré** : ses durées ne dimensionnent pas
une équipe. Voir [la note de modèle](docs/MODELE_ATELIERS.md).

### Le relais sur la ligne du robot (évolution 21 a)

Deux équipes de robot se suivent sur la même ligne (le même service, hors
« ligne propre »), le même jour de travail. Quand la première a fini ses
propres commandes et qu'il lui reste du temps, elle **avance le travail de la
suivante**, vol par vol, autant qu'elle peut. Le relais est automatique, comme
à la plonge ; aucun réglage ne l'ouvre ni ne le ferme.

- **Qui est la suivante** : sur la ligne, l'équipe dont le poste commence
  juste après le sien. Une équipe sous condition qui ne vient pas ce jour-là
  n'en est pas une.
- **Qui avance** : une équipe qui a fini ses commandes, qui a son minimum de
  personnes et dont la présence n'est pas finie — tant que la suivante n'est
  pas arrivée.
- **Dans quel ordre** : d'abord la commande de la suivante dont le temps par
  vol est le plus petit (le barème du service du robot), puis la suivante
  dans cet ordre ; à égalité, ou sans temps par vol, la dernière de sa liste.
  Dans une commande, les vols s'avancent dans l'ordre des départs. La
  suivante, elle, fait ses commandes dans l'ordre de sa liste.
- **L'unité est le vol** : ses plateaux ÷ le débit de la suivante pour cette
  commande. Un vol ne s'avance que si son amont est prêt et si son matériel
  est là.
- **Un vol entamé se finit toujours** : une pause due pendant ce vol se prend
  à sa fin, pour sa durée entière ; seul un arrêt de la ligne l'arrête.
- **Jamais d'heure sup** : elle ne commence pas un vol qu'elle ne finirait
  pas avant la fin de sa présence. Elle n'en commence plus dès que la
  suivante est arrivée ; elle finit celui en cours, et la suivante attend la
  ligne.
- **La suivante reprend au premier vol non fait** ; une commande avancée en
  entier ne lui laisse rien.
- **Une seule commande, avec ses parts** (`parts`, comme un lavage en
  relais) : qui a fait quels vols, de quand à quand, pour combien de
  plateaux. Chaque équipe est créditée de sa part. La commande est livrée à
  l'aval à la fin de sa dernière part.

Ne changent pas : une équipe seule sur sa ligne, une équipe en « ligne
propre », le débit, le minimum de personnes, les arrêts de la ligne, les
renforts, les heures sup d'une équipe sur ses propres commandes, les autres
équipes. Une journée où rien n'est avancé est celle d'avant, champ par champ.

### Le relais du robot dans les résultats (évolution 21 c)

Tout ce qui se lit de la journée suit les parts d'une commande en relais :
chaque équipe est au travail pendant la sienne.

- **Les indicateurs de charge** : les personnes au travail, les plateaux
  finis (chaque équipe pour sa part, à la fin de sa part), la file (la
  commande attend l'équipe qui l'a dans sa liste, pas celle qui l'avance).
- **Les réponses** : la fin d'une équipe de robot est la fin de sa dernière
  part ; « Où ça coince » et « La fin de chaque service » suivent. Le robot
  n'est plus cité quand le relais suffit à tenir les deux postes ; il l'est
  encore quand il ne suffit pas.
- **La Synthèse** : sur la ligne du service, « … avance n vols de … ».
- **Le récapitulatif des équipes** : « avance n vols de … » pour l'équipe qui
  avance ; « n vols déjà faits par … » pour la suivante, avec les heures de
  sa part (« déjà faite par … » quand toute la commande est avancée).
- **Le planning des équipes** : voir « Lire le plan rejoué et le planning ».
- **Le plan rejoué et la vue en direct** : la ligne tourne pendant l'avance,
  avec l'équipe qui avance ; les plateaux avancés sortent à la fin de leur
  part.
- **Les classeurs** : la feuille « Réponses » a une ligne « Commande
  avancée » par commande (les parts de chaque équipe) ; la feuille « Charge »
  gagne trois colonnes — « Vols avancés pour l'équipe suivante », « Travail
  en avance (min) », « Vols déjà faits par l'équipe d'avant » —, seulement
  quand une équipe a avancé des vols.

Contrôle et doc (évolution 21 d) : `tests/captures-evolution-21-browser.cjs`
fait seize captures sur une unité fictive (le planning des équipes avec un
relais de robot ; la Synthèse d'une journée où le relais ne suffit pas),
gardées hors du dépôt. La règle, ce qu'elle change aux mesures passées du
robot et sa limite : [le banc d'essai](docs/BANC_ESSAI.md), § 2 ; le contrat
des résultats : [le cahier des charges](docs/CAHIER_DES_CHARGES.md), § 5
(M27, M28) et § 6 bis ; les classeurs : [les formats
Excel](docs/FORMATS_EXCEL.md), § 6 et 8.

### L'effectif calculé d'un robot ne dépasse pas ses postes de travail (évolution 21 b)

L'effectif d'une équipe de robot se calcule au barème de son service, avec
un minimum (« Minimum pour tourner »). Le réglage **« Postes de travail »**,
qui ne limitait que ses renforts, le plafonne aussi : l'effectif calculé va
de son minimum à ce maximum. Des personnes en plus n'accélèrent pas la
ligne : sa durée ne change pas.

- Dans la fiche d'une équipe de robot, le champ est toujours là, à côté du
  minimum : « Postes de travail — au plus, renforts compris ». Vide : pas de
  plafond, comme avant.
- Un maximum sous le minimum est refusé, sous le champ ; le minimum ne passe
  pas non plus au-dessus du maximum. Venu d'un fichier d'avant, il ne
  s'applique pas : le minimum l'emporte, la journée se joue, et un avis « à
  corriger » le dit.
- Plafonné, l'effectif le dit dans la fiche (« au plus n postes »). Le
  besoin du service, les indicateurs de charge et les classeurs lisent
  l'effectif plafonné.
- Ne changent pas : un robot dont l'effectif est saisi, les équipes à la
  main, un calcul qui n'atteint pas le maximum.

Ce que le plafond change aux mesures passées du robot (le besoin, la charge,
les heures sup en personnes × durée) : [le banc d'essai](docs/BANC_ESSAI.md),
§ 10.

### La chaîne manuelle (évolution 42)

Un genre d'équipe de plus, dans la fiche d'une équipe : **« Chaîne
manuelle »**, après « Équipe qui prépare ». Un tapis, des personnes le long :

- Elle avance au temps par vol, comme une équipe qui prépare (ni débit, ni
  coefficient) ; au minimum de 1, sans postes de travail, sa journée est
  celle de la même équipe qui prépare.
- **« Minimum pour tourner »**, obligatoire, sans valeur par défaut : vide,
  il est marqué « à saisir » et « Contrôles » le dit, avec un bouton vers le
  champ. Sous ce nombre de personnes, la chaîne ne tourne pas : ses
  commandes ne se font pas, un avis « à corriger » le dit, et sa fiche dit
  « à l'arrêt ». Dès qu'elle a du travail, son effectif calculé est au moins
  ce minimum.
- **« Postes de travail »**, facultatif : l'effectif calculé et les renforts
  s'y arrêtent. Sous le minimum, refusé.
- Choisir le genre, puis le quitter, se défont (↶, Ctrl+Z).
- Le classeur des équipes écrit et relit « chaîne manuelle », son minimum
  (« Effectif mini robot ») et ses postes de travail.

Dans la sauvegarde, une chaîne reste une équipe `manuel`, avec une marque
(`tapis`) et son minimum : le code d'avant la lit comme une équipe qui
prépare. Le détail : [le cahier des charges](docs/CAHIER_DES_CHARGES.md),
« La chaîne manuelle » ; [le modèle des ateliers](docs/MODELE_ATELIERS.md) ;
[les formats Excel](docs/FORMATS_EXCEL.md).

### Une compagnie sans chargement par camion (évolution 21 e)

Pour une compagnie qu'aucun handling ne charge, « Problèmes » affiche l'avis
« à corriger » « aucun handling ne charge cette compagnie ». Dans une unité,
c'est parfois voulu : ce qui est produit pour elle ne part pas en camion.

- **L'avis garde son texte et gagne un bouton** : « C'est voulu : pas de
  chargement pour cette compagnie ». Un clic, et l'avis ne revient plus ; le
  panneau reste ouvert.
- **Le choix se retient avec les réglages** : une liste de compagnies
  (`sansChargement`, dans `ory-ateliers-v1`), vide par défaut. Elle se
  sauvegarde, se restaure, s'annule et se rétablit comme le reste.
- **Le calcul ne change pas d'un champ** : les vols de cette compagnie ne
  sont chargés par personne, comme avant ; seul l'avis s'en va.
- **La liste se voit et se défait dans la fiche du handling** :
  « Compagnies sans chargement », avec « remettre l'avis » à côté de chaque
  compagnie.
- **Une compagnie de la liste n'a pas de ligne dans le tableau « Par
  compagnie : courrier et trajet du camion »** de cette fiche (version 1,
  correction 23 f) : aucun camion ne la charge, il n'y a rien à y saisir. Ses
  valeurs déjà saisies restent dans la sauvegarde, et reviennent avec sa
  ligne si on la retire de la liste.
- **Si un handling charge ensuite une compagnie de la liste, elle en sort
  d'elle-même** : ajoutée à ses « Compagnies chargées », ou sa liste vidée
  (il charge alors toutes les compagnies).

Sans compagnie dans la liste, rien ne change.

## Centre des flux

L’onglet **Centre des flux** permet de définir des liaisons par listes
déroulantes entre services et stockages, avec plusieurs origines et destinations.
Quatre familles : humains (personnel / runners), matériels, matières premières
ou transformées, informations (OF / kanban). La circulation interne est libre
par défaut ; une liaison interservices humaine nécessite le type Runner.

Modification, désactivation, suppression, retour, filtres du plan, historique,
sauvegarde locale et export/import sont disponibles. Les anciennes flèches sont
conservées **À classer**. Voir le [guide du Centre des flux](docs/CENTRE_DES_FLUX.md).

Le modèle par ateliers lit ce graphe : c’est lui qui dit quel service attend
quel autre (voir la [note de modèle](docs/MODELE_ATELIERS.md)).

## Limites métier à traiter ensuite

- Le **barème d’homme-minutes n’est pas calibré** : valeurs de démonstration
  tant que l’étude de l’unité n’est pas importée. Il compte **par vol** ; le
  nombre de passagers ne sert plus qu’au robot (des plateaux).
- Calcul **sans aléa** : pas de panne, d’absence ni de retard de livraison.
- Un seul compte de matériel propre, consommé et relavé ; les stocks de
  denrées, les trolleys et les transferts physiques ne sont pas modélisés.
- Les compétences ne sont pas modélisées : une personne ne va pas aider dans
  un autre atelier.
- L’export Winrest (onglet « Flights ») se lit tel quel (évolution 13), mais ne
  donne que des départs : un programme tiré de lui n’a pas de retours.

L’ancien moteur de démonstration (`moteur/orly.js`, `ressources.js`,
`mesure.js`, `procede.js`) a été **retiré le 23 septembre 2026** : la vue
Simulation relit désormais le modèle par ateliers, qui porte seul le calcul.
L’[étude des moteurs](docs/ETUDE_OPEN_SOURCE.md) reste pour mémoire. Les données réelles
restent en privé.
**Pour tracer et paramétrer l’unité, suivre le
[mode d’emploi de la saisie](docs/TRACER_L_UNITE.md)** : où travailler, dans
quel ordre, et comment ne rien perdre.

**Pour rejouer des journées réelles hors du navigateur** (un banc d’essai, tenu
hors du dépôt, qui compare les heures supplémentaires et les effectifs simulés
aux heures pointées), voir [le banc d’essai](docs/BANC_ESSAI.md) :
`node outils/simuler-journee.cjs sauvegarde.json vols.csv [options.json]` rend
la journée que la page aurait calculée.

**Pour reprendre le projet, commencer par l’[état des lieux](docs/ETAT_DES_LIEUX.md)** :
où en est le travail, ce qui est décidé, ce qui ne l’est pas, et ce qui reste à
faire. Voir aussi [l’audit d’usage](docs/AUDIT_INTERFACE.md), le
[registre des bugs](BUGS.md) et le
[journal des modifications](CHANGELOG.md). La
[feuille de route commune](docs/FEUILLE_DE_ROUTE.md) reste la référence métier.
Pour l’interface, le **[design system](docs/DESIGN_SYSTEM.md)** dit les jetons,
les composants, les règles de la couleur, du mouvement, du clavier et de la
latence, et la liste à suivre pour ajouter un écran (la refonte qui l’a posé :
[docs/REFONTE_UX.md](docs/REFONTE_UX.md)).

## Les mots de l’interface (évolution 19)

L’évolution 19 nettoie l’interface de la version 1 sans déplacer les pages.
Aucun calcul ne change : le résultat d’une journée et d’une période, les
indicateurs et les réponses restent identiques, champ par champ ; une
sauvegarde d’avant se relit et se réécrit sans rien perdre.

### Un seul mot par chose (évolution 19 a)

Dans tout ce qui s’affiche (titres, menus, libellés, bulles, messages, avis,
boutons), la version 1 dit :

| La chose | Le mot retenu | Les mots qui ne s’affichent plus |
|---|---|---|
| ceux qui travaillent ensemble, à une heure, dans un service | **équipe** | « case », « atelier » |
| par où passe une commande | **chemin** | « flux » (qui reste pour ce qui circule sur le plan : la page « Liens entre services », les liens du plan) |
| le temps qu’un vol demande à un service | **temps par vol** | « barème », « heures de travail », « temps de travail » |
| un service où l’on vient se servir | **mise à disposition**, « toujours ouverte » ou « ouverte de … à … » | « boutique », « sert tout le monde », « disponible en permanence » |
| ce qui se prépare (une compagnie dans une classe) | **commande** | — (« classe » ne dit que la classe de voyage) |

Les pages renommées : « Chemins de production » (« Flux de production »),
« Temps par vol par service » (« Barème par service »), « Temps par vol »
(« Heures de travail »). **« Aller à… » trouve encore les anciens noms.** Le
total d’une journée se dit « heures travaillées » (ce n’est pas un temps par
vol) ; ce qu’une équipe fixe pour toute sa journée, « heures pour la
journée » ; une cellule de tableau, « cellule » ; une option à cocher,
« option ».

**Ce qui ne change pas** : les identifiants du code, les clés de la
sauvegarde, les noms de fichiers ; le moteur et ce que rendent les outils en
ligne de commande ; l’export JSON de la journée (son avis et ses anomalies
gardent le texte du moteur). La version 2, gelée, garde ses mots.

**Les classeurs** écrivent les nouveaux mots et relisent ceux d’avant
([docs/FORMATS_EXCEL.md](docs/FORMATS_EXCEL.md)) : les feuilles « Temps par
vol » (« Barème »), « Récap des équipes » (« Cases »), « Équipes »
(« Ateliers ») ; les colonnes « Équipe » (« Case », « Atelier ») et « Heures
pour la journée » (« Heures de travail »). Les données et la façon d’écrire
une valeur (« permanente », « ouvert 07:00-18:00 ») ne changent pas.

**Comment c’est fait.** Plusieurs modules de la page sont communs avec la
version 2 et ne doivent pas changer (`tests/parite.test.cjs`). La version 1
charge donc, à leur place, une **copie** rangée dans `mots/`, où seul le
texte affiché change :

- `node outils/vocabulaire.cjs` écrit `mots/*.js` à partir des modules
  communs et des règles de `outils/vocabulaire-regles.cjs` (à relancer après
  toute retouche d’un module commun, avant `node outils/empreinte.cjs` ;
  `--verifier` sort en erreur si une copie a vieilli). L’outil découpe la
  source et ne réécrit que le texte d’une chaîne : jamais un identifiant, un
  commentaire, une expression régulière, le nom d’une classe CSS ou la valeur
  d’un attribut de données. `tests/vocabulaire.test.cjs` refuse une copie
  dont le code s’écarte du module commun, une copie qui a vieilli, une règle
  qui ne sert pas.
- `classeurs-anciens.js` enveloppe la lecture de `tableur.js` : une feuille
  d’avant prend son nouveau nom, un nouvel en-tête se lit sous sa clé
  d’avant.
- `mots-moteur.js` réécrit, au moment d’afficher, les quelques messages du
  moteur qui disent encore « atelier », « case » ou « barème » (des
  anomalies, les formules et les statuts du calage), dans la page et dans le
  classeur du calage ; le résultat du moteur n’est pas modifié.

### Un réglage qui ne joue pas ne s’affiche pas (évolution 19 b)

Un champ ne s’affiche que quand le calcul le lit. Quand des champs sont
masqués, une ligne discrète le dit sous la fiche — **« n réglages ne jouent pas
ici »** ; dépliée, elle montre ces champs grisés, chacun avec sa raison en une
phrase. **Une valeur masquée n’est jamais effacée** : elle est gardée,
sauvegardée, et rejoue le jour où la situation revient.

| Où | Ce qui ne s’affiche que quand il joue |
|---|---|
| Plonge | le débit de chaque tunnel et le plafond de l’ensemble, si la plonge lave **au débit** ; les durées par compagnie (et la vitesse d’un tunnel), si elle lave **par vol** |
| Robot | le débit général, si une commande du robot n’a pas son propre débit |
| Mise à disposition | l’heure de début, le jour et les vagues, si elle sert « à heures fixes » — ni « toujours ouverte », ni « ouverte de … à … » |
| Handling | « vols en même temps », si les chauffeurs ne sont pas comptés ; les créneaux de chauffeurs, s’ils sont saisis et non calculés |
| Temps par vol par service | un service qui travaille par compagnie (le handling, une plonge par vol, un service à une équipe par compagnie) montre **ses minutes par compagnie**, avec un lien vers sa fiche — pas des temps par classe ; ses temps par classe gardés sont sous la ligne |
| Menu | « Liens entre services » ne sert qu’aux commandes sans chemin. Depuis l’évolution 22 (c), elle n’est jamais au menu : « Chemins » y mène depuis ces commandes, « Aller à… » y mène toujours, et « Chemins » reste marquée tant qu’on y est |

Les règles sont dans `jouent.js` (une fonction pure : pour une équipe, la liste
de ses réglages qui ne jouent pas et leur raison ; elles suivent ce que le
moteur lit) ; `jouent-vue.js` les applique aux fiches à chaque rendu, y
compris à celles de « Services et équipes », dont le module est commun avec la
version 2 et ne change pas. Passer la plonge « au débit » n’efface plus ses
durées par compagnie : elles restent dans la sauvegarde (le calcul ne les lit
pas). Aucun calcul ne change.

**Une valeur masquée ne se perd pas non plus par Excel** (retouche). Le
classeur « Équipes et chemins » n’écrit les durées par compagnie d’une plonge
que si elle lave par vol : relu, une plonge au débit perdait les siennes.
L’import d’un classeur n’efface plus un réglage masqué que le classeur ne
porte pas : il garde la valeur de la page (`garderMasques`, dans `jouent.js`),
et le compte rendu de l’import le dit (« 1 réglage qui ne joue pas ici est
gardé de la page, le classeur ne le portant pas »). Ce que le classeur porte
l’emporte toujours ; rien de ce qui jouerait n’est repris de la page — le
calcul reste celui que le classeur décrit.

### Ce qui se supprime (évolution 19 c)

- **Les temps par vol d’une mise à disposition.** Un service dont toutes les
  équipes sont des mises à disposition n’a pas de temps par vol : on vient
  s’y servir. Sa ligne quitte « Temps par vol par service » (une note, sous
  la liste, dit lesquels), et il n’a pas de colonne dans « Temps par vol ».
  Ses valeurs restent dans la sauvegarde ; il retrouve sa ligne dès qu’une
  équipe y prépare.
- **Les stockages vides du plan.** Un ancien stockage « à rattacher » —
  rattaché à aucune zone — dont le contenu est vide ne dit rien : aucun
  calcul ne le lit. Le panneau ne le liste plus ; il est retiré à la
  prochaine sauvegarde (« Tout sauvegarder », ou un changement du plan), et
  la restauration d’une sauvegarde qui en porte le dit en une ligne
  (« n stockages vides retirés du plan »). Un stockage rattaché à une zone,
  ou qui dit ce qu’il contient, ne change pas (`plan-menage.js`).
- **La mention « Version 2, en construction »** quitte le menu de la
  version 1 ; la version 2 s’ouvre toujours par son adresse (`v2/`), ses
  fichiers ne changent pas.
- **L’attente en minutes d’une équipe**, dans les pages de réglage (la carte
  d’une équipe, chaque lot de sa fiche, le tableau « Horaires des équipes »,
  la ligne d’un robot) : c’était une ancienne définition, qui contredisait
  la Synthèse. L’heure de fin simulée reste, avec un lien « planning → »
  vers le planning des équipes, où l’on voit quand une équipe travaille et
  quand elle attend.

### Un problème est un problème (évolution 19 d)

Ce que la page signale se range en **trois niveaux**, dits avec les mêmes
mots partout — « Contrôles » (le panneau des Problèmes, avant l’évolution 22 d), le nombre du menu et ceux des
onglets, « Points à regarder ici » dans les pages d’équipes (depuis
l’évolution 35, une ligne de « Chemins » qui mène à « Contrôles »), « Contrôles
détaillés », la Synthèse, l’état du calcul :

| Niveau | Ce qu’il veut dire | Exemples |
|---|---|---|
| **Bloquant** | Le calcul ne se fait pas, ou une commande n’est préparée par personne. | une commande mal écrite, une boucle, une commande cochée dans aucune équipe, aucun vol |
| **À corriger** | Le calcul se fait, mais il est faux pour une part. | une compagnie qu’aucun handling ne charge, un service sans temps par vol, une étape de chemin sans équipe, un service supprimé encore cité |
| **Information** | À lire : rien n’est demandé. | une commande sans vol ce jour-là, un service en fin de chemin, ce que la journée montre (un retard, un poste trop court) |

- **Le compteur du menu ne compte que les deux premiers** ; le nombre d’un
  onglet aussi. Il est rouge s’il compte un bloquant, ambre sinon, et sa
  bulle le dit en mots (« 1 bloquant · 2 à corriger ; 3 informations à
  lire »). Une commande sans vol ce jour-là n’est plus comptée.
- **Les informations se lisent repliées, sous les autres** : dans le
  panneau (« Information », avec leur nombre), dans les pages d’équipes, dans
  « Contrôles détaillés ». Elles se déplient d’un clic ; chacune mène encore
  à sa page. Le repli s’appelle « Information », sans plus (retouche : il
  disait « rien à faire », et portait des gestes). **Quand une information
  propose un geste, elle le dit : « Facultatif »**, devant le geste (« + Une
  équipe dans… », « Supprimer… », « Les ouvrir de 07:00 à 18:00 », « Revenir
  à l’organisation d’avant la fusion »).
- **Le niveau d’un point du calcul se lit dans son code** (`avis.js`). Le
  moteur dit lui-même ce qui arrête le calcul : c’est « bloquant ». Les
  points qu’il laisse passer sont rangés en « à corriger » ou
  « information » ; `tests/avis.test.cjs` relit la liste du moteur dans sa
  source, pour qu’aucun code ne manque ni ne soit de trop. Rien n’est calculé
  de plus, et le résultat de la journée ne change pas.
- **Ce que la journée montre** (retards, postes trop courts, attentes) était
  un niveau à part, compté au menu : ce sont des résultats, que la Synthèse
  raconte ; ils sont des informations.
- `problemes.js`, commun avec la version 2, n’est pas touché ; la version 1
  ne le charge plus.

### La page des vols montre les vols (évolution 19 e)

« Vols › Programme des vols » avait deux boutons d’import et ne montrait
aucun vol.

- **Un seul bouton, « Importer des vols ».** Le format du fichier se
  reconnaît à ses en-têtes, et le compte rendu dit lequel (« Format reconnu :
  le CSV daté (un programme sur plusieurs jours). ») :

  | Format | Ce qui le signe |
  |---|---|
  | le modèle CSV | une colonne `vol_id`, pas de colonne `date` |
  | le CSV daté | une colonne `vol_id` et une colonne `date` |
  | l’export de l’ERP (Winrest) | une colonne « Flight No » ; dans un classeur, l’onglet « Flights » |
  | le classeur des vols (Excel) | des feuilles « Départs » et « Retours » |

  Un fichier d’un autre format est refusé, et le refus dit les colonnes
  lues (« Format non reconnu : « x.csv » n’est ni le modèle CSV, ni le CSV
  daté, ni l’export de l’ERP. Colonnes lues : … Aucune donnée remplacée. »).
  La lecture elle-même ne change pas : le programme est lu par
  `moteur/journee.js`, l’export par `moteur/import-flights.js`, qui disent
  toujours une colonne manquante ou une valeur illisible.
- **Les modèles à télécharger** — le modèle CSV, le modèle CSV daté — étaient
  dans un menu, « Modèles », à côté du bouton ; depuis l’évolution 22 (e), ils
  sont dans « Fichiers », colonne « Classeur vide à remplir », où mène un
  lien discret à côté du bouton.
- **Le tableau des vols du jour**, sous l’import : le vol, sa compagnie, son
  heure de départ, ses passagers par classe (Business, Premium, Économie,
  Équipage), trié par heure de départ, avec une recherche (un numéro de vol,
  une compagnie). Il prend la largeur de la page, suit le jour choisi d’un
  programme daté et le décalage des vols des réglages. Les retours restent
  dans « Planche retour ».
- `vols-page.js` reconnaît et affiche ; il ne lit ni ne change aucun vol.
- Captures de contrôle (`tests/captures-evolution-19-browser.cjs`), sur des
  données fictives, à 1 366 × 768 et 1 920 × 1 080, en clair et en sombre :
  la page des vols, une fiche de plonge par vol et au débit, les temps par
  vol, le panneau des problèmes. Elles restent hors du dépôt.

## Le visuel de la version 1 (évolution 25)

Le chef de projet trouvait l'interface datée et trop d'une seule couleur. Il
a choisi une direction sur une maquette (unité fictive, hors dépôt) : un menu
bordeaux sombre, un fond clair chaud, des cartes blanches arrondies, une
couleur d'action caramel. Ce visuel se pose sur toutes les pages qui existent,
sans rien changer à leur structure : mêmes pages, mêmes champs, mêmes textes,
mêmes gestes. Aucun calcul ne change. La version 2, gelée, garde son visuel.

**Les jetons** (évolution 25 a). Une feuille neuve, `visuel.css`, chargée par
la version 1 seule (`index.html`, juste avant `lisible.css` ; `accueil.html`),
redéfinit les jetons `--ds-*` des deux thèmes ; les composants de `ds.css`
suivent d'eux-mêmes. `ds.css` et les autres feuilles communes ne sont pas
modifiées (`tests/parite.test.cjs`). Ce qui change à l'écran : le menu passe
du bleu nuit au bordeaux, le fond devient plus clair et plus chaud, l'accent
passe du bleu au caramel (pêche en thème sombre), l'encre du bleu nuit à un
brun presque noir ; les cartes sont plus arrondies (14 px) ; « en attente »
passe de l'ambre au jaune ocre, pour ne pas ressembler à l'accent ; les
classes prennent leurs couleurs — Équipage en bleu, Économie en vert, Premium
en violet, Business en bordeaux, repas spéciaux en ocre — dans les deux
thèmes. Le détail est dans `docs/DESIGN_SYSTEM.md`, § 10.

**La coquille et les composants** (évolution 25 b), toujours par
`visuel.css`, sans toucher au balisage :

- **Le menu** : un fond uni, sans dégradé ; l'entrée ouverte éclairée, avec
  un trait pêche à gauche ; « Lire » et « Régler » en minuscules ; un
  compteur en pastille pêche ; la marque, un carré arrondi pêche.
- **Le haut d'une page** : plus de bandeau ni d'ombre derrière le titre, qui
  se pose sur le fond de la page (22 px). L'ombre de la barre du haut
  n'apparaît que quand un contenu défile dessous.
- **Les cartes** ont toutes le même rayon (14 px) et ne s'élèvent au survol
  que si elles se cliquent ; **les boutons** sont à 8 px, le principal plein,
  à l'accent.
- **Un choix parmi quelques-uns** — les onglets de « Détails », les jours et
  les zooms du planning, « Par vol / Sur la journée » — se fait par des
  pastilles arrondies ; celle qui est choisie est pleine.
- **Les tableaux** ont des en-têtes en minuscules ; plus aucun titre n'est
  en capitales espacées, nulle part.

Les hauteurs et les tailles de texte ne changent pas : l'en-tête d'une page
garde sa hauteur au pixel, aucune page ne se met à défiler.

**Saisi, repris, calculé : trois allures, partout** (évolution 25 c). Le
constat : « on ne distingue pas les données rentrées du texte brut ».

- **Une valeur saisie** : un champ au fond pêche, cerné de pêche, en gras.
- **Une valeur reprise** (le défaut, la valeur de l'étage au-dessus) : un
  champ laissé vide, sur le fond de carte, qui la montre en texte d'attente,
  en italique gris.
- **Une valeur calculée**, qui ne se modifie pas : du texte, sans cadre.
- **Une liste déroulante** garde le fond de carte tant que son choix est
  l'option vide (« comme… », « choisir… ») ; elle prend l'allure du saisi
  pour tout autre choix.
- Un champ désactivé, et tout champ en lecture seule, est en retrait, sans
  pêche. Une recherche, le jour affiché, un filtre ne sont pas des données :
  ils gardent le fond de carte.
- La légende du tableau de tous les temps par vol reprend ce code, et son
  aide le dit.

Le champ change d'allure dès la frappe. Aucune valeur, aucun texte de la
page ne change.

**La compagnie et la classe : une pastille et une étiquette, partout les
mêmes** (évolution 25 d). Le constat : « les compagnies ont le même texte que
le reste de la page ».

- **Une compagnie** porte une pastille pleine, à sa couleur. Un nom de quatre
  caractères au plus tient dedans ; un nom plus long y laisse ses deux
  premières lettres, et suit en entier (« CI » puis « Ciel Charter »).
- **Une classe** porte une étiquette arrondie, avec le point de sa couleur.
  Une commande : la pastille de sa compagnie, puis l'étiquette de sa classe.
- **Où** : là où une compagnie ou une commande se lit seule — la tête d'une
  rangée, une cellule qui la nomme, une liste —, sur toutes les pages. Jamais
  dans une phrase, une liste déroulante, un fichier exporté ni un dessin.
- **Le texte ne change pas** : ce qui se lit, se copie ou s'entend est ce que
  la page écrivait.
- **La couleur d'une compagnie se choisit**, parmi douze, dans la carte
  « Couleurs des compagnies », au bas de « Programme » : une rangée par
  compagnie, sa pastille ; un clic sur la pastille ouvre un petit panneau de
  douze couleurs (correction 24 g). Sans choix, les compagnies prennent
  les douze couleurs dans l'ordre alphabétique, et rien n'est écrit : la
  sauvegarde est celle d'avant. « Garder ces couleurs » les fixe (elles ne
  bougent plus quand une compagnie s'ajoute) ; « Revenir aux couleurs
  automatiques » efface les choix. Chaque geste s'annule depuis sa
  notification.
- Les choix se gardent à part (`ory-couleurs-compagnies-v1`), avec « Tout
  sauvegarder » et « Restaurer ». Le calcul ne les lit pas : le résultat est
  le même, avec ou sans.

Le détail : `docs/DESIGN_SYSTEM.md`, « La pastille et l'étiquette », et
`docs/CAHIER_DES_CHARGES.md`, « La couleur des compagnies ».

**Les dessins** (évolution 25 e). Le plan, « En direct », les graphes, les
courbes et le planning prennent leurs couleurs dans les jetons : ils ont
suivi le nouveau visuel sans être retouchés. Plus aucun bleu nuit ni bleu
océan, sur aucune page du menu, dans les deux thèmes ; les classes ont leurs
couleurs partout ; un texte dans un dessin tient 4,5:1 sur son fond, une
forme 3:1. La vue en trois dimensions d'« En direct » reste telle qu'elle
est : seules ses teintes, lues dans les jetons, ont changé. Deux scripts
communs avec la version 2 écrivent encore des couleurs en dur (la couleur
d'une zone du plan selon son type, celle d'un lien selon ce qui circule) :
ils ne sont pas touchés, et `docs/DESIGN_SYSTEM.md`, « Les dessins », en
donne la liste et dit où elles se voient.

**L'accueil et les pages hors application** (évolution 25 f). La page
d'entrée (`accueil.html`) a le visuel de l'application : ses cartes et ses
titres de bloc suivent la coquille, dans les deux thèmes. Le bandeau de
l'accueil de l'application prend le bordeaux du menu, uni comme lui. Les
pages de secours restent autonomes et gardent leur visuel. Aucun texte ne
change, ni le titre de l'onglet.

**Le contrôle** (évolution 25 g). `tests/captures-evolution-25-browser.cjs`
produit et vérifie les captures de contrôle, sur l'unité fictive, aux deux
tailles et dans les deux thèmes (104 captures, gardées hors du dépôt). Ce
qui reste propre à la version 2, gelée : `docs/DESIGN_SYSTEM.md`, § 10.

## Retouches du visuel et confiance (correction 24)

**Ouvrir une page ne change jamais le résultat** (correction 24 a). Ouvrir
une page, changer d'onglet, déplier une section ou survoler ne change ni le
résultat ni ce qui est enregistré. Seuls un geste de réglage, un import, une
restauration ou un changement de journée le peuvent. Avant, le premier calcul
d'une journée lisait l'effectif que chaque équipe calculée portait encore (le
champ `saisi` de `effectifs`, dans le résultat), puis y reportait l'effectif
calculé : le calcul suivant, que l'ouverture de « Planning » relance, ne
lisait plus le même nombre. Quand ce report change un effectif, la journée se
rejoue maintenant aussitôt sur l'état enregistré (`ateliers.js`,
`calculer()`) : le résultat est celui de cet état, celui que le banc d'essai
rend pour la sauvegarde exportée. Le moteur n'est pas touché.
`tests/ouvrir-sans-changer-browser.cjs` le vérifie.

**Ne pas perdre son travail** (correction 24 b, `etat-sauvegarde.js`).
L'outil sait s'il reste des changements non sauvegardés : une entrée de la
sauvegarde a été écrite depuis le dernier « Tout sauvegarder » ou la dernière
restauration (`stockage.js` signale chaque donnée écrite). Ne comptent pas :
une préférence d'affichage (le thème, une section repliée) ; ce que la page
écrit en s'ouvrant ; ce que le calcul écrit de lui-même dans les équipes en
suivant les vols — l'effectif calculé reporté, les commandes d'une équipe
« par compagnie » : changer de journée ne fait rien perdre. Les vols sont une
entrée de la sauvegarde depuis l'évolution 30 : un import, un retrait, des
vols d'exemple chargés comptent comme un changement (30 d). La mémoire (`ory-ui-etat-sauvegarde` : quand on a sauvegardé, depuis
quand un changement attend) est une préférence d'affichage, hors de la
sauvegarde.

- **Le bouton d'état**, dans la barre du haut : « Sauvegardé à 14:32 » (point
  vert), « Non sauvegardé depuis 14:32 » (point ocre ; l'heure est celle de
  la dernière sauvegarde), « Jamais sauvegardé » (point ocre). Un autre jour,
  la date se dit. L'état se dit par le mot : sur une barre étroite, seule
  l'heure se retire. Son infobulle dit depuis quand un changement attend.
- **La question à la fermeture** (`beforeunload`) : l'écouteur n'est posé que
  s'il reste des changements. Jamais en lecture seule, ni pour le
  rechargement que l'outil fait lui-même après « Restaurer un fichier », ni
  sous un navigateur piloté par un programme (`navigator.webdriver`) : les
  tests ferment et rechargent des pages sans cesse, aucune question ne les
  bloque. `tests/etat-sauvegarde-browser.cjs` fait croire à la page qu'elle
  n'est pas pilotée pour vérifier la question.
- **La page de secours** (`secours.html`) rend les mêmes entrées que « Tout
  sauvegarder », les neuf ; le site sait ensuite que tout est sauvegardé.

**Un état, une couleur : « au travail » en bleu, partout** (correction
24 c). Un jeton, `--ds-travail`, égal à `--ds-d1` dans les deux thèmes, et
son texte posé dessus, `--ds-sur-travail`. « Au travail » le prend partout —
les personnages de la vue en relief, les zones de la vue à plat et leur
légende, la courbe du temps, les pastilles du panneau « En ce moment », la
courbe et les barres du Planning, la Synthèse — et ne prend plus jamais
l'accent, qui reste à l'action et au choix. « Attend » reste à l'ocre, « en
retard » au rouge, « a fini » au gris. Sur une zone colorée de la vue à
plat, le nom du service tient 4,5:1 dans les deux thèmes. Le détail :
`docs/DESIGN_SYSTEM.md`, § 11. `tests/travail-couleur-browser.cjs` le
vérifie.

**Le caramel pour l'action seule** (correction 24 d). Un lien (dans le
texte, en fin de carte, un nom d'équipe ou de service, « lien-fort »,
« lien-discret ») a l'encre du texte (`--ds-lien`), souligné d'un trait fin ;
au survol et au focus, le texte et le trait passent à l'accent. Au plus un
bouton plein par écran, l'action principale de la page : « Rejouer » dans
« En direct », « Simuler la période » dans « Période » seulement (plus dans
la barre « Journée de vols »), « Importer des vols » dans « Programme »,
« + Ajouter une équipe » dans la fiche d'un service ; « + Ajouter un
service » et « + Ajouter un chemin » sont des boutons de carte. « Contrôles »
est la seule page qui peut en montrer plusieurs : un par point bloquant, les
points à corriger et les informations n'ayant que des boutons de carte. Le
détail : `docs/DESIGN_SYSTEM.md`, § 11. `tests/caramel-action-browser.cjs` le
vérifie.

**La barre « Journée de vols » sur une ligne** (correction 24 e). Le libellé,
‹, la liste, ›, une étiquette d'état courte (« période simulée », « période
non simulée », « période à relancer », « simulation en cours, 12 sur 30 »),
puis « La période → » : une ligne, 44 px de haut au plus à 1 366 px. La
phrase entière d'avant est l'infobulle et le texte lu de l'étiquette ; la
page « Période », où sont « Simuler la période » et « Annuler », dit l'état
de la période dans son en-tête (depuis l'évolution 44, la barre n'y est
plus). Dans « En direct » en relief, rien n'est coupé : quand le
panneau est ouvert, la barre passe sous le titre. La bande des chiffres
cumulés de la vue à plat passe sur deux lignes au lieu de se couper par
« … ». `tests/barre-une-ligne-browser.cjs` le vérifie.

**Des listes plates, moins de cadres** (correction 24 f). Les listes de
gauche (les services, les chemins, les sections des réglages) : un seul
cadre, des rangées séparées par un trait fin, sans ombre par rangée ; la
rangée choisie a le fond pâle de l'accent et un trait d'accent de 3 px à
gauche. « Stocks et retours » : son tableau dans une carte. Le Planning :
les rangées et la colonne des équipes au fond de la carte, plus de rangées
beiges. Le menu : « Lire » et « Régler » en titres de bloc, « Vols »,
« L'unité », « Simulation » en sous-titres, leurs entrées en retrait ; le
numéro de version au bas du menu, sous le thème. Le fil du haut ne répète
pas un mot (« Fichiers », pas « Fichiers › Fichiers »).
`tests/listes-plates-browser.cjs` le vérifie.

**Les couleurs des compagnies : douze teintes refaites, un petit panneau
pour choisir** (correction 24 g). Les douze teintes de l'évolution 25 se
ressemblaient : elles sont remplacées, rang pour rang, par douze teintes
plus écartées (4,5:1 chacune sous le texte de la pastille, dans les deux
thèmes). Un choix déjà gardé reste au même rang : il prend la nouvelle
teinte de ce rang, et la sauvegarde ne change pas. La carte « Couleurs des
compagnies » : une rangée par compagnie, sa pastille, et « automatique » ou
« gardée » ; la pastille est un bouton, qui ouvre un petit panneau ancré à
elle avec les douze teintes (des boutons radio, la teinte du moment
cochée) ; choisir ferme le panneau, Échap aussi, et rend le focus à la
pastille. Repliée, la carte montre les pastilles depuis la gauche, sans en
couper une : celles qui ne tiennent pas se disent « + 3 ». La pastille se
pose aussi sur les compagnies à cocher de la fiche d'une équipe.
`tests/couleurs-panneau-browser.cjs` le vérifie.

**Finition** (correction 24 h).
- « Tous les temps par vol », défilé vers la droite : seule la colonne des
  compagnies se fige ; la première cellule de la deuxième rangée d'en-tête
  (« h/vol 1 pers. » du premier service) ne recouvre plus « Compagnie ·
  classe ».
- **Une valeur inhabituelle se dit** (`inhabituel.js`) : un temps par vol de
  plus de 24 heures pour une personne, ou une équipe de plus de
  200 personnes. La notification de la saisie ajoute « valeur inhabituelle,
  à vérifier » et garde « Annuler ». Rien n'est refusé. Les deux seuils, à
  valider, sont écrits en un seul endroit (`SEUILS`).
- Une cible fait 24 px au moins sur toutes les pages (hors cases et boutons
  radio) : les liens, les noms d'équipe, les tris, la bulle d'aide, les
  curseurs. Sur « Services et équipes », les deux qui manquaient étaient
  « Voir ce service dans les résultats → » et « Régler dans Chemins ›
  Fournisseurs → » (depuis l’évolution 33, « Régler dans la fiche d’une
  commande → »). La page ne bouge pas : seul le cadre de la cible
  grandit.
- « Dans l'ordre », sur la fiche d'une équipe : un lot trop long passe à la
  ligne entre deux commandes, jamais au milieu d'une ; rien n'est coupé.

`tests/inhabituel.test.cjs` et `tests/finition-browser.cjs` le vérifient.

**Contrôle** (correction 24 i). `tests/captures-correction-24-browser.cjs`
prend 17 vues de contrôle sur l'unité fictive, aux deux tailles et dans les
deux thèmes (68 captures, gardées hors du dépôt) : la barre du haut dans ses
trois états de sauvegarde ; « En direct » en relief et à plat ; la Synthèse ;
« Période » ; « Services et équipes », « Chemins », « Réglages » ; « Stocks
et retours » ; le Planning ; « Contrôles » avec un point bloquant et un point
à corriger ; la carte des couleurs repliée, dépliée et son panneau ouvert ;
le tableau des temps défilé à droite. Les règles posées par la correction et
ce qu'elle laisse faute de toucher un fichier commun : `docs/DESIGN_SYSTEM.md`,
§ 11.

## Les compagnies d’abord (évolution 26)

**L’unité a sa liste des compagnies, et elle lui appartient** (évolution 26 b) :
chaque compagnie avec ses classes, gardée avec les équipes (`compagnies`, dans
`ory-ateliers-v1`) ; une compagnie existe sans vol. Avec une liste, les
commandes de l’unité sont celles de la liste, ni plus ni moins
(`compagnies.js` la traduit, avant le calcul, en classes retirées et
ajoutées ; `moteur/` ne change pas ; la page et les outils préparent la
sauvegarde au même endroit). Sans liste, une unité d’avant : rien ne change,
champ par champ ; « Contrôles » le dit en information, avec « En faire ma
liste », qui fait la liste sur les réglages de l’unité, sans attendre aucun
vol (retouche 42.1 g ; avant, sur le programme d’exemple, il invitait
d’abord à importer le sien, retouche 40.1 b). Avec une liste, le
calcul reçoit les classes de la liste que porte le programme, les départs
des commandes fixes et les classes ajoutées à la main avant la liste ; une
classe « avec des vols » sans vol reste proposée, sans se calculer
(retouche 40.1 a). Une compagnie hors de la liste n’a de case dans aucun
service par compagnie ; ses réglages restent (retouche 40.1 c).

**« Commandes »** (évolution 26 c), la première entrée de « Régler » : la
liste plate des commandes par compagnie, avec ce qui manque à chacune, et
« + Ajouter une compagnie ». L’ajout se fait « Comme une autre compagnie »
(son chemin, ses équipes, ses temps et ses réglages, copiés classe par
classe ; une classe que le modèle n’a pas est « à compléter ») ou « en
partant de zéro ». « Comme une autre » reprend chaque case de service par
compagnie du modèle, l’armement comme les autres (retouche 40.1 c). Le
panneau d’une compagnie : son nom, ses classes, sa couleur ; la retirer.
Chaque geste est un seul pas : ↶ et sa notification le défont en entier, ↷
le refait (retouche 40.1 d).

**Les commandes fixes** (évolution 26 d) : une compagnie « Fixe, sans vol »
(une cantine) a, par classe, sa quantité par jour, ses jours et son heure ;
chaque jour coché, elle pèse sur la production comme une ligne du programme,
même un jour sans vol.

**L’import rattache, il ne crée plus** (évolution 26 e) : avec une liste,
chaque ligne du programme se rattache à une compagnie de la liste par les
règles d’import qui existent ; une ligne qui ne se rattache à rien ne compte
pas, et « Contrôles » le dit, compagnie par compagnie, avec « L’ajouter »,
« La rattacher à… » et « L’ignorer ».

**Le menu et l’accueil dans l’ordre du travail** (évolution 26 f) : voir
« Parcours d’utilisation ». Avant tout import, quand chaque commande a son
chemin, ses équipes et ses temps, « Contrôles » dit « Le site est prêt : il
ne manque que les vols », avec un bouton vers « Programme des vols ».

**Le contrôle** (évolution 26 g). `tests/captures-evolution-26-browser.cjs`
produit et vérifie les captures de contrôle, sur l’unité fictive, aux deux
tailles et dans les deux thèmes (40 captures, gardées hors du dépôt) :
l’accueil dans ses trois états, le menu, « Commandes » (la liste, l’ajout
« comme une autre », le panneau d’une compagnie et ses couleurs, celui d’une
commande fixe) et « Contrôles » (« il ne manque que les vols » ; une
compagnie non rattachée et une classe à compléter). Le détail :
`docs/CAHIER_DES_CHARGES.md`, « Les compagnies d’abord ».

## Ce que compte le calcul (évolution 27)

**Un service par compagnie ne travaille que pour une compagnie qui part**
(évolution 27 a) : l’armement, la dotation, les roulés couverts travaillent
la veille du départ ; une compagnie sans départ dans la journée n’a de case
« NOM/@… » dans aucun service par compagnie ce jour-là (ni lot, ni travail).
Un départ d’une commande fixe compte. La page propose toujours la case aux
équipes ; une équipe qui n’a rien à préparer ce jour-là pour cette seule
raison est une information de « Contrôles », pas un point à corriger.

**Commandes fixes : « Part en camion » et « Revient à la plonge »**
(évolution 27 b) : deux cases dans le panneau d’une compagnie « Fixe, sans
vol », cochées au départ. Décochée, « Part en camion » : ses départs ne
passent ni au handling ni au camion ; décochée, « Revient à la plonge » : ils
ne ramènent rien à la plonge. Les deux cochées : le résultat d’avant, octet
pour octet.

**Le nombre de vols ne compte pas les départs fixes** (évolution 27 c) : la
Synthèse, « Vols », « Programme des vols », l’accueil, « Contrôles »,
« Comparer » et le choix du jour de la Période comptent les vols seuls ; un
départ fixe garde sa ligne, avec le mot « fixe », et compte parmi les
« Commandes sans avion ». Seule la page compte autrement : le calcul ne
change pas.

**Deux retouches de « Commandes »** (évolution 27 d) : sur une unité sans
liste et le programme d’exemple, le message de « Contrôles » et son bouton
« Programme des vols » remplaçaient « + Ajouter une compagnie » et chaque
geste qui ferait la liste (retiré par la retouche 42.1 g) ; « Comme une autre
compagnie » propose d’abord la compagnie qui a le plus de commandes (à
égalité, la première dans l’ordre alphabétique).

**Le contrôle** (évolution 27 e). `tests/captures-evolution-27-browser.cjs`
produit et vérifie les captures de contrôle, sur l’unité fictive, aux deux
tailles et dans les deux thèmes (gardées hors du dépôt) : le panneau d’une
compagnie fixe et ses deux cases, « Commandes » sur une unité sans liste et
le programme d’exemple, la Synthèse d’un jour avec une commande fixe. Le
détail : `docs/CAHIER_DES_CHARGES.md`, « Ce que compte le calcul (version 1,
évolution 27) ».

## La fiche d’une commande (évolution 28)

**« Commandes » montre la liste, pas la journée** (évolution 28 a) : avec une
liste des compagnies, toutes les classes de chaque compagnie, quel que soit le
jour affiché ; la colonne « Ce jour » dit ce que la commande vaut ce jour-là
(« 4 vols », « aucun vol ce jour », « fixe »). Le compte est celui de la
liste ; l’état d’une commande se lit dans ses réglages, avec les mots de
« Contrôles », et ne dépend pas du jour.

**Une compagnie fixe ne regarde plus le programme** (évolution 28 b) : dès
qu’une compagnie est « Fixe, sans vol », aucune ligne de départ du programme
à son nom ne compte, ni pour la quantité, ni pour l’heure, ni pour les jours ;
ses départs sont ceux de ses commandes fixes. À l’import, ces lignes sont
rattachées à leur compagnie et comptées à part (« … lignes de commandes
fixes, non comptées »). Sans compagnie fixe, rien ne change.

**« Part en camion », un seul réglage** (évolution 28 c) : la case du panneau
d’une compagnie fixe et la ligne « Compagnies sans chargement » de la fiche
du handling sont le même réglage, rangé dans la liste `sansChargement` des
équipes ; le calcul lit cette liste. Une sauvegarde d’avant qui portait
`camion: false` met la compagnie sur la ligne.

**La fiche d’une commande** (évolution 28 d) : un clic sur une rangée de
« Commandes » ouvre sa fiche, à droite de la liste resserrée. Elle réunit ce
qui se réglait dans « Chemins » puis dans chaque équipe : son chemin, une
rangée par étape (l’équipe qui la prépare, ou « à compléter » ; le temps par
vol, le même champ que partout ailleurs ; les fournisseurs ; la journée), les
totaux, et trois gestes : « Copier d’une autre commande », « Retirer »,
« Comparer avec les autres commandes ». Depuis la retouche 45b.1, deux gestes
la retirent, nommés à part : « Retirer du programme », sur toute unité (plus
aucune équipe ne la prépare ; ↶ le défait, « Chemins » la remet), et « Ôter
de la liste », avec une liste des compagnies (l’ancien « Retirer » : sa classe
quitte la liste, ses équipes gardent sa préparation).

**Le récap des temps** (évolution 28 e) : « Commandes » a deux vues, « Liste »
et « Récap des temps ». Le récap est le tableau de tous les temps par vol,
le même panneau et les mêmes champs, dessiné une rangée par commande de la
liste, une colonne par service, puis « Total par vol », « Vols » et « Sur la
journée ». Il n’existe qu’à cet endroit : l’entrée « Tous les temps par vol »
de « Services et équipes » (un lien en tête de la page depuis l’évolution 35)
et « Aller à… » y mènent.

**La liste se fait sur les réglages** (retouche 42.1 g) : sur une unité sans
liste, « En faire ma liste » la fait sans attendre aucun vol
(`compagnies.js`, `listeDesReglages`) — chaque compagnie × classe qu’une
équipe prépare, qui a un chemin ou un temps par vol à elle, ou qui est une
classe ajoutée à la main ; chaque compagnie qui a une case ou des minutes
dans un service par compagnie ; jamais une classe retirée. Un programme
importé y ajoute ses compagnies et ses commandes (le résultat ne change pas,
octet pour octet) ; le programme d’exemple n’y entre jamais (sur lui, après le
geste, seuls comptent les vols des compagnies de la liste). « Contrôles » dit
« Votre liste des compagnies n’est pas encore faite : 6 compagnies trouvées
dans vos réglages. » ; « + Ajouter une compagnie » et les gestes de
« Commandes » sont là dès la restauration d’une sauvegarde d’avant ; sans
liste, sur le programme d’exemple, « Commandes » ne montre que les commandes
de la liste que fera le geste. Une unité qui a sa liste la garde telle quelle.

**La liste lisible à côté de la fiche** (retouche 42.1 h) : fiche ouverte, la
liste garde la compagnie, la classe et ce jour, et sa largeur suit ce qu’elle
montre (jusqu’à près de la moitié de la page) : chaque texte s’y lit en entier
à 1 366 × 768, sur une grande liste aussi.

**Depuis le Planning** (retouche 42.2) : le panneau d’une barre a, sous
« Ouvrir l’équipe », « Ouvrir la commande », qui ouvre « Commandes » sur la
fiche de la commande de la barre ; une barre qui en porte plusieurs (un lot
fusionné) a un bouton par commande, nommée (« Ouvrir NORD · Business »).

**Le contrôle** (évolution 28 f, retouche 42.1). `tests/captures-evolution-28-browser.cjs`
produit et vérifie les captures de contrôle, sur l’unité fictive, aux deux
tailles et dans les deux thèmes (gardées hors du dépôt) : la fiche d’une
commande complète, une fiche avec une étape « à compléter », la fiche d’une
commande fixe, « Commandes » un jour où une compagnie ne part pas, le récap
des temps ; « Contrôles » et « Commandes » sur une unité sans liste ; la fiche
ouverte sur une grande liste fictive. Le détail : `docs/CAHIER_DES_CHARGES.md`,
« La fiche d’une commande (version 1, évolution 28) ».

## Les vols restent (évolution 30)

Décisions du 30/11. Trois règles : les vols importés restent, après une
actualisation comme après la fermeture du navigateur, jusqu’à ce qu’un nouvel
import les remplace ; l’outil ne charge jamais de vols d’exemple de lui-même ;
les vols entrent dans le fichier de sauvegarde. Pour les mêmes réglages et les
mêmes vols, le résultat ne change pas.

**Les vols importés s’enregistrent** (`vols-enregistres.js`). À l’import, le
programme s’enregistre dans le navigateur, sous son entrée (`ory-vols-v1`),
avant le rattachement aux compagnies, avec le nom du fichier et la date de
l’import. Les règles de tri de l’import, la liste des compagnies et les
commandes fixes s’appliquent à la lecture : un réglage changé après l’import
vaut sans réimporter.

- Ce qui s’enregistre est compact. Un programme au modèle garde ses lignes,
  une par vol. Un export de l’ERP garde une fiche par livraison, avec les
  seuls champs que l’import lit ; jamais une autre colonne du fichier : ni
  prix, ni montant, ni remarque. Un export fictif de vingt mille lignes (un
  mois) tient dans une entrée d’environ 40 Ko ; douze mois, environ 485 Ko,
  sur les 5 Mo environ qu’un navigateur accepte.
- À l’ouverture, le programme est relu, au jour choisi (gardé à part, comme
  une préférence d’affichage) ; un jour qui n’est plus dans le programme : le
  premier jour.
- Un nouvel import remplace le programme en un seul pas : ↶ rend celui
  d’avant. « Programme des vols » dit ce qui est chargé (« 66 vols, du 03/03
  au 05/03, importés le 12/03 à 09:40 ») et porte « Retirer les vols », qui
  se défait.
- La garde contre deux onglets (`stockage.js`) couvre l’entrée. Si le
  navigateur refuse l’écriture, faute de place, les vols restent en mémoire
  et une notification le dit ; rien d’autre n’est perdu.

**Plus de vols d’exemple d’office.** Sans programme enregistré, l’outil
s’ouvre avec 0 vol : ni l’ouverture, ni une actualisation, ni la restauration
d’une sauvegarde, ni « Retirer les vols » ne chargent les vols d’exemple. Les
vols d’essai ajoutés pour chaque compagnie qu’une équipe prépare ont disparu
avec eux.

- « Charger des vols d’exemple », sur « Programme des vols », n’est visible
  qu’à 0 vol. Une fois chargés, ils s’enregistrent comme les autres, se
  disent « vols d’exemple » partout où l’on dit ce qui est chargé, et
  n’entrent jamais dans la liste des compagnies.
- À 0 vol, le calcul se fait : une commande fixe donne ses départs, le reste
  est vide. Sans départ fixe ce jour-là, chaque page de « Lire » dit une
  seule chose à la place de son contenu : « Aucun vol. Importez votre
  programme pour lire cette page. », avec le bouton « Programme des vols ».
  Avec au moins un départ fixe, une commande fixe se lit (retouche 44.1) :
  chaque page de « Lire » montre la journée des commandes fixes, comme avec
  des vols, sans une phrase de plus ; la barre du haut dit « commandes fixes
  seules ». Dans les deux cas, le nombre de vols reste 0, « Charger des vols
  d’exemple » reste proposé, l’accueil garde son guide (l’étape des vols « à
  faire »), « Contrôles » garde « il ne manque que les vols ».
- À 0 vol, l’unité garde ce que sa sauvegarde disait : l’effectif calculé
  d’une équipe et les commandes d’une équipe « par compagnie » ne se refont
  pas sur une journée vide, ni sur la journée des seules commandes fixes.

**La sauvegarde porte les vols.** Le fichier de sauvegarde gagne l’entrée des
vols, la dernière, avec le jour affiché, une ligne par vol ou par livraison.
Sans vols, elle n’y est pas : le fichier est celui d’avant, à l’octet près.

- « Fichiers » a deux exports : « Tout sauvegarder » (le site et ses vols ;
  le mot de l’état de sauvegarde, en haut, fait de même) et « Exporter sans
  les vols » (le site seul : le fichier d’avant cette évolution, à l’octet
  près).
- Restaurer une sauvegarde qui porte des vols : ils remplacent ceux du
  navigateur. Restaurer une sauvegarde qui n’en porte pas : les vols du
  navigateur restent, et la notification le dit.
- L’entrée est validée à la restauration : une valeur fausse refuse le
  fichier entier, en disant quoi corriger.
- Une sauvegarde d’avant, restaurée dans un navigateur vide puis exportée
  sans geste, est rendue à l’identique. La page de secours exporte les vols
  aussi. Le code d’avant lit une sauvegarde d’après en ignorant ses vols.
- Les outils, sans fichier de vols, prennent ceux de la sauvegarde :
  `node outils/simuler-periode.cjs sauvegarde.json` ; avec un fichier de
  vols, c’est lui qui compte ; sans l’un ni l’autre, ils le disent et
  s’arrêtent ([§ 1 et § 9 du banc d’essai](docs/BANC_ESSAI.md)).

**Ce que l’outil dit des vols.** La barre du haut dit d’où vient la journée, à
côté de l’état de sauvegarde : « aucun vol », « vols d’exemple » ou « vols
importés le 12/03 » ; à 0 vol avec un départ fixe, « commandes fixes seules »
(retouche 44.1), de la couleur de « aucun vol ». Un clic mène à « Programme des
vols » ; l’infobulle dit la phrase entière ; sur une barre étroite, seule la
date se retire. L’état de
sauvegarde compte un import, un retrait ou des vols d’exemple chargés comme un
changement à sauvegarder : « Non sauvegardé », puis « Sauvegardé » après
« Tout sauvegarder » (pas après « Exporter sans les vols », qui ne les porte
pas).

Les tests : `tests/vols-enregistres.test.cjs`, `tests/vols-sauvegarde.test.cjs`,
`tests/vols-page.test.cjs`, `tests/vols-restent-browser.cjs`,
`tests/zero-vol-browser.cjs`, `tests/vols-sauvegarde-browser.cjs`,
`tests/vols-origine-browser.cjs`, et pour la retouche 44.1
`tests/commandes-fixes-seules-browser.cjs` et
`tests/charte-fixes-seules-browser.cjs` ; les captures de contrôle :
`tests/captures-evolution-30-browser.cjs` (`ORY_CAPTURES=dossier node
tests/captures-evolution-30-browser.cjs`) et
`tests/captures-retouche-44-1-browser.cjs` (de même). Les tests qui comptaient sur les vols
d’exemple à l’ouverture les chargent eux-mêmes, par un seul utilitaire :
`tests/vols-exemple.cjs`.

## Une équipe enchaîne les commandes d’une même compagnie (évolution 31)

Décision du 01/12 : une équipe enchaîne les commandes d’une même compagnie
tant que cela ne met aucune autre commande en retard ; sinon la commande la
plus urgente passe devant. Décision du 02/12 : une commande déjà en retard
est protégée aussi.

**La règle.** Elle vaut pour toutes les équipes qui préparent des commandes,
à la main ou au robot. Une équipe qui vient de finir un lot regarde ses lots
prêts : si l’un d’eux a une compagnie en commun avec celui qu’elle vient de
finir, elle le prend avant le lot que sa liste lui donnait, à une condition :
en le faisant d’abord, aucun de ses lots prêts ne finit après son échéance
et plus tard que dans l’ordre de sa liste — ni un lot qui aurait fini à
l’heure, ni un lot déjà en retard. Un lot en retard qui finit à la même
heure, ou plus tôt, ne bloque rien. Sinon elle suit sa liste, comme avant. Un lot de plusieurs compagnies (« + ») est de chacune ;
entre deux lots de la même compagnie, l’ordre de la liste ; une équipe de
plusieurs personnes fait un lot à la fois et enchaîne comme une seule. Le
handling, ses tournées et la plonge gardent leur ordre.

**Ce que l’équipe sait.** Elle juge avec ses lots prêts, ses personnes
présentes (ses renforts arrivés compris), ses pauses et la fin de son poste.
Une limite : une commande pas encore prête n’est pas protégée (l’équipe ne
la connaît pas). Une équipe saturée, dont la plupart des commandes prêtes
sont déjà en retard, n’enchaîne presque plus rien.

**Sans réglage.** La règle joue par défaut ; la page n’a rien à régler et la
sauvegarde ne change pas. Pour les tests et les mesures, un interrupteur du
moteur la coupe (`enchainer: false`), et les outils par `--sans-enchainer` :
`node outils/simuler-journee.cjs --sans-enchainer sauvegarde.json vols.csv`,
`node outils/simuler-periode.cjs sauvegarde.json vols-dates.csv --sans-enchainer`,
et `outils/caler-periode.cjs` pour le calage du travail qu’il rejoue
(`--travail`). Coupée, la journée est celle d’avant, octet pour octet.

**La mesure.** `node tests/enchainement-fictif.cjs` joue quatre unités
fictives sur trois jours, règle coupée puis en marche, et imprime les
changements de compagnie de chaque équipe, ses allers-retours entre
compagnies (« une compagnie, une autre, retour à la première »), les
retards, les effectifs, les heures et les attentes. Sur l’unité qui n’est
pas saturée (aucune commande en retard), les changements de compagnie
passent de 17 à 7 et les allers-retours de 4 à 0 ; sur les trois unités
saturées, aucune commande ne finit plus tard après son échéance. Le détail,
la limite et le tableau des mesures :
`docs/CAHIER_DES_CHARGES.md`, « Une équipe enchaîne les commandes d’une même
compagnie (version 1, évolution 31) ».

## Le calage garde ses données (évolution 32, première moitié)

Décisions du 01/12 et du 03/12 : le calage a ses propres entrées, des mois
passés gardés dans l’outil, chacun avec ses vols et ses heures réelles ;
« Programme des vols » ne sert qu’à la période à simuler ; les heures
réelles arrivent dans un classeur des mois passés (son nom depuis l’évolution 45 ; avant, « classeur standard d’apprentissage ») ; les calages se
gardent. Cette première moitié pose les données, le calcul et l’outil ;
aucune page ne change encore.

**Le classeur standard.** Une feuille « Vols » (le programme daté) et une
feuille « Heures » : une ligne par jour et par rôle, `date`, `secteur`,
`rôle`, les heures réalisées (heures supp comprises) et les heures supp,
titulaires et intérim. Les heures standard valent les heures réalisées
moins les heures supp. Une cellule vide n’est pas un zéro. Aucun nom de
personne. Le modèle vide :
`node outils/apprendre-calage.cjs --modele classeur-mois-passes.xlsx`
(`docs/FORMATS_EXCEL.md`, § 5).

**Les mois appris** (« ory-apprentissage-v1 ») et **les calages gardés**
(« ory-calages-v1 », vingt au plus, un utilisé ou aucun) sont deux entrées
du navigateur, avec leurs gestes (ajouter, retirer, remettre ; garder,
renommer, supprimer, utiliser). Un calage garde des paramètres, jamais
d’heures ; il se dit « à refaire » quand ce qu’il suppose a changé.

**Apprendre.** `node outils/apprendre-calage.cjs sauvegarde.json classeur.xlsx [--vols export.xlsx] [--correspondance c.json] [--sans-enchainer] > calage.json`
joue les mois appris, les compare au réel, les cale et rend le verdict
contre les seuils de `docs/decisions.md`, jugé hors échantillon (un mois
laissé de côté, sinon une semaine) : écart moyen ≤ 5 %, biais ≤ 2 %, 70 à
90 % des jours dans la bande P10–P90 (la seconde moitié retire le
quatrième critère d’alors, « chaque ligne meilleure que la constante et que
le calcul seul »). Le même module que la page (`moteur/apprendre.js`).

**La sauvegarde.** « Tout sauvegarder » porte les deux entrées ; « Exporter
sans les vols » laisse de côté les mois appris et garde les calages. Sans
elles, le fichier est celui d’avant, octet pour octet. Le détail :
`docs/BANC_ESSAI.md`, § 10, « Apprendre sur des mois passés ».

## La page « Calage » (évolution 32, seconde moitié)

Décisions du 04/12 : le calage a sa page, « Calage », dans « Régler », entre
« Réglages » et « Contrôles » ; « Période » ne fait que lire l’effectif
prévu du calage utilisé.

**La page.** Un titre, une phrase et une action, « Nouveau calage ». Deux
listes : les calages gardés (l’utilisé, ou « Aucun : le calcul tel quel »)
et les mois passés. Le reste s’ouvre dans un panneau à côté : « Ajouter des
mois » (ce qu’un fichier apporte, mois par mois, et ses cases écartées,
avant d’écrire), « Nouveau calage » (les mois, pas à pas, puis le verdict
et « Garder ce calage »), un calage gardé et ses groupes de rôles, le
détail d’un groupe (mois par mois, le nuage, les jours et cases écartés,
les formules essayées, « Appliquer aux temps par vol », le rejeu avec un
planning, « Exporter la comparaison »), un mois, « Rôles et services »,
l’aide. Chaque geste se défait (↶).

**Le verdict** juge le total de l’unité sur trois seuils : l’écart moyen
par jour, le biais, la fourchette. Chaque groupe de rôles dit son état :
calé, le calcul tel quel, comme les mois passés, ou non simulé.

**Une case incohérente** du relevé d’heures (des heures supp plus grandes
que les heures réalisées, une heure négative, des heures supp sans heures
réalisées) est écartée avec sa raison, sans refuser le fichier.

**« Période »** dit le calage utilisé et mène à la page ; son effectif
prévu, sa courbe et la Synthèse viennent du calage utilisé. La politique
d’effectif d’avant devient, une fois, un calage gardé, utilisé et « à
refaire ».

**« Fichiers »** gagne la rangée « Classeur d’apprentissage » (« Classeur des mois passés » depuis l’évolution 45 ; son import
mène à « Ajouter des mois »). **« Contrôles »** dit le calage utilisé à
refaire, les cases écartées d’un mois, un rôle du relevé dans aucun
groupe, un mois sans ses heures ou sans ses vols ; chaque point ouvre son
panneau. La place prise dans le navigateur et « Remettre l’outil à zéro »
attendent : leurs textes dépassent le budget de la charte sur « Fichiers ».

## Les fournisseurs se règlent commande par commande (évolution 33)

Décisions du 07/12 : deux commandes d’une même compagnie, ou d’un même
service, n’ont pas forcément besoin des mêmes fournisseurs.

**La fiche d’une commande** (« Commandes ») : la colonne « Se fournit chez »
devient un réglage — une case par fournisseur de l’unité, à chaque étape qui
n’est pas elle-même un fournisseur (« — » sinon). Cocher ou décocher vaut pour
cette commande seule : la notification le dit, avec « Annuler » et « Faire
pareil pour les N autres commandes de <service> » ; ce second geste écrit le
même choix pour toutes les commandes dont le chemin a ce service, et une
seconde notification dit combien ont changé. Une étape réglée autrement que
son chemin le dit : « pas comme son chemin ». Ctrl+Z défait chaque geste.

**Le calcul.** Le choix s’écrit comme une exception de la commande à son
chemin (`fournisseursCommandes`, dans `ory-ateliers-v1`), lue par
`moteur/journee.js` en assemblant les arguments du calcul : la commande suit
un chemin dérivé du sien (« chemin · commande »). Le moteur n’est pas
modifié ; sans exception, le résultat est celui d’avant, octet pour octet.
Une sauvegarde d’avant se lit comme avant ; lue par le code d’avant ou par
la version 2, une sauvegarde d’après laisse tomber les exceptions.

**« Chemins »** perd l’entrée « Fournisseurs » et le tableau « Qui se fournit
où ». Tout ce qui y menait (la ligne d’un chemin, un lien de fournisseur, la
fiche d’un fournisseur dans « Services et équipes », le point de « Contrôles »
d’un fournisseur sans équipe) ouvre la fiche d’une commande, le clavier sur la
case du fournisseur. Un client « en partie » d’une sauvegarde d’avant n’est
plus un point de « Contrôles ».

**La charte, règle 8** : « Contrôles » ne compte pas le bouton de chaque
point dans son budget de boutons.

**« Remettre l’outil à zéro », en deux temps** : « Tout sauvegarder »
télécharge, et la question reste ouverte ; elle dit « Sauvegarde téléchargée à
HH:MM. Vérifiez qu’elle est bien enregistrée. », et son bouton plein devient
« Remettre à zéro ». « Annuler » ne vide rien.

Le détail est dans `docs/CAHIER_DES_CHARGES.md`, « Les fournisseurs se
règlent commande par commande (version 1, évolution 33) ». Les captures de
contrôle : `ORY_CAPTURES=… node tests/captures-prompt-45a-browser.cjs`.

## Six pages tiennent le budget de la charte (évolution 34)

« Détails » (Commandes, Vols, Stocks et retours), « Programme des vols »,
« Planche retour » et « En direct » tiennent le budget de la règle 8 de la
charte, sans dette, dans les deux thèmes ; rien de ce qui se repliait ne se
perd. Aucun calcul ne change ; la sauvegarde non plus.

- **Le « ? » d’une page** : ce qui s’explique sort de la page, dans un panneau
  à côté (Échap ou « Fermer » le referme) — l’aide de la vue « Étapes »,
  « Que veut dire « prêts avant » ? », la phrase des stocks, « Formats
  reconnus », « Classes : facultatif… », la légende d’« En direct ».
- **Détails › Commandes** : deux vues, « Liste · Étapes » ; « Trier par »
  (marge, prête avant, prête à, commande), les exceptions d’abord ; le nom
  d’une commande mène à sa fiche ; plus de menu « … » : « Retirer du
  programme » est dans la fiche, sur toute unité, ou dans « Chemins ».
- **Détails › Vols** : les trois compteurs choisissent ce que montre la liste
  (« en retard » d’abord) ; « Chercher un vol » cherche dans tous ; la ligne du
  handling se lit en chiffres. Depuis la retouche 45b.1 : la liste d’abord, la
  carte du handling après, « Le handling ↓ » y mène ; la page défile dans sa
  zone, la fenêtre non.
- **Programme des vols** : « Par heure · Jour par jour » ; « Règles d’import »
  dans un panneau à côté, chaque geste défait par « Annuler » ou ↶ ; le compte
  rendu en une ligne courte ; « Winrest » ne se lit plus (« l’export de
  l’ERP »). Depuis la retouche 45b.1, le rapport d’import de l’export tient en
  une ligne (« Rapport d’import : 30 vols gardés, 15 livraisons écartées. »)
  et « Voir le rapport », qui l’ouvre dans un panneau à côté, sans repli.
- **Planche retour** : une colonne « Classes ramenées », une case par classe
  avec son étiquette (une classe cochée garde son nombre, ou 1) ; une ligne
  d’état courte dit si la simulation lit la planche.
- **En direct** : « Légende » ne se déplie plus dans le coin de la toile ; elle
  est derrière le « ? », à côté de la vue en relief, qui ne change pas.

Le détail est dans `docs/CAHIER_DES_CHARGES.md`, « Six pages tiennent le
budget de la charte (version 1, évolution 34) ». Le contrôle :
`node tests/six-pages-charte-browser.cjs`.

## Les dernières pages tiennent le budget de la charte (évolution 35)

« Services et équipes » et ses deux fiches, « Chemins », « Réglages »,
« Contrôles » et « Fichiers » tiennent le budget de la règle 8 de la charte,
sans dette, dans les deux thèmes : `tests/charte-dette.json` ne porte plus
aucune page. Rien de ce qui se repliait ne se perd. Aucun calcul ne change ; la
sauvegarde non plus.

- **La règle 8 réécrite** : les mots et les phrases d’une liste ne comptent
  pas, ni les gestes d’une rangée de tableau ou de liste, ni les étapes d’un
  schéma ; trois exceptions (la grille de tous les temps, la Synthèse, la vue
  « Étapes »). La mesure reconnaît une liste plate (un seul cadre, des rangées
  bord à bord, un trait entre deux) et jamais une barre de boutons.
- **Services et équipes** : une liste plate ; « + Ajouter un service » ouvre
  ses champs à la place de la fiche ; « Tous les temps par vol : Commandes → »
  en tête de page. La fiche d’un service : trois onglets, « Équipes », « Temps
  par vol », « Réglages avancés » ; chaque alerte sur une ligne courte ; le
  détail derrière le « ? ».
- **La fiche d’une équipe** : plus rien ne se replie ; on coche ce qu’elle
  prépare commande par commande (les têtes de la grille sont des étiquettes) ;
  « Dans l’ordre : » est une ligne de texte.
- **Chemins** : une liste plate ; trois vues, « Schéma », « Qui le suit »,
  « Commandes retirées » ; « N points à regarder sur les chemins. » mène à
  « Contrôles », où chaque point a son bouton, ceux de l’organisation d’avant
  compris.
- **Réglages** et **Contrôles** : une phrase chacune, le reste derrière le
  « ? » ; dans « Contrôles », tous les points se lisent, chaque colonne défile
  seule.
- **Fichiers** : deux vues, « Sauvegarde » (les quatre boutons, la dernière
  sauvegarde, la place prise, ce que l’outil garde, une ligne d’alerte, la
  version) et « Classeurs Excel » (le tableau ; un classeur vide est un lien) ;
  un seul « ? » pour les limites et les explications. « Importer ou exporter :
  Fichiers → » ouvre « Classeurs Excel ».

Le détail est dans `docs/CAHIER_DES_CHARGES.md`, « Les dernières pages
tiennent le budget de la charte (version 1, évolution 35) ». Le contrôle :
`node tests/dernieres-pages-charte-browser.cjs`.

## Les sections de « Réglages » tiennent le budget de la charte (évolution 36)

Les dix sections de « Réglages » tiennent le budget de la règle 8, sans écart,
dans les deux thèmes, sur l’unité fictive et la grande unité fictive, réglages
éteints comme allumés. Rien de ce qu’elles disaient ne se perd. Aucun calcul
ne change ; la sauvegarde non plus.

- **Un seul « ? »**, celui de la page : il porte d’abord l’aide de la section
  choisie, sous son nom, puis celle de la page, et suit quand la section
  change. La phrase de la page : « Une section à la fois : choisissez-la à
  gauche. »
- **Dans une section** : « Réglages avancés » ne se replie plus (un titre, un
  trait, ses champs) ; sous un champ, son défaut ; une phrase d’état trop
  longue est coupée, en entier derrière le « ? ».
- **« Détails › Commandes »** : les commandes retirées du programme sont une
  liste plate, comme dans « Chemins › Commandes retirées » ; « La remettre au
  programme » au bout de chaque rangée.

Le détail est dans `docs/CAHIER_DES_CHARGES.md`, « Les sections de
« Réglages » tiennent le budget de la charte (version 1, évolution 36) ». Les
contrôles : `node tests/reglages-sections-browser.cjs`,
`node tests/dernieres-pages-charte-browser.cjs`.

## Fichiers et vérification

| Fichier | Rôle |
|---|---|
| `index.html` | Structure et contrôles |
| `interface.css` | Disposition et hiérarchie visuelle |
| `ds.css` / `polices/` | Le design system, posé en dernier (refonte du 08/10, deuxième passe du 15/10 pour le thème clair : navigation bleu nuit, fond pierre (gris à peine chaud), cartes posées avec une ombre douce, titre de page avec sa partie en surtitre, indicateurs à voyant, palette des données validée pour les daltoniens) : jetons (thème clair, sombre en option), police Inter embarquée (licence OFL), boutons, champs, pastilles, cartes, tableaux ; la coquille : barre latérale, barre du haut (fil d’Ariane, état du calcul, « Aller à… », Annuler / Rétablir), titre de la page ; la palette et la fiche des raccourcis ; les mouvements (180 ms au plus), coupés quand les animations sont réduites |
| `unite.js` / `unite.css` | Prêt à simuler ?, Chemins de production et Services et équipes : le pas à pas et la fiche de chaque service (équipes, grille à cocher, minutes) |
| `services-page.js` / `services-page.css` | « Services et équipes » (v1, évolution 22 b) : la page hérite de `MonUnite` (`unite.js`, commun, non modifié) ; la liste des services de l’amont vers l’aval, « Ajouter un service », les services supprimés ; la fiche du service (nom et type, tableau « Ses équipes », section des temps selon le type, réglages avancés) et la fiche d’une équipe au même endroit, faites des morceaux de la fiche d’avant, sans aucun résultat ; `resumeEquipe`, `sousTitre` (ce que disent le tableau et la liste) ; la feuille de style : une liste à gauche, une fiche à droite, chaque colonne défile seule, texte de 13 px au moins ; `allerA` (évolution 22 b2) : arriver par le nom ou le lien d’une page d’avant, au bon endroit (la liste, « Ses équipes », les temps du service, les services supprimés). Correction 23 (c) : `lignesACompleter` (l’encart « à compléter » nomme les commandes ou les compagnies ; pur, testé en Node) et `viser` (l’endroit exact : la case de la commande dans la fiche de l’équipe, le champ du temps par vol, « Ajouter une équipe » — mis en évidence, le clavier dessus). Correction 23 (g) : l’entrée « Tous les temps par vol » et son panneau (`entreeTousLesTemps`, `poser` : le tableau reste en place quand la page se redessine). Évolution 28 (e) : l’entrée mène au récap des temps de « Commandes » (`versTousLesTemps`). Évolution 49 : la fiche d’une équipe s’allège (`fiche-equipe.js`) ; « Comment se compte le lavage ? » se règle dans l’onglet « Équipes » d’un service de lavage (`ligneLavage`) ; dans « Réglages avancés », la présence de l’encadrement se lit « comme les équipes » tant qu’elle n’a pas sa valeur ; la visite de la fiche garde les champs qu’un lien a montrés |
| `fiche-equipe.js` | La fiche d’une équipe allégée (v1, évolution 49) : un réglage de toute l’unité ne s’y montre qu’en exception — la présence, les pauses, l’ordre des lots, la présence au contrat — avec la ligne « Différent des Réglages pour cette équipe : » et ses liens, « revenir aux Réglages » qui efface la clé d’avant (`etat`, `ligneHTML`, `revenir`, `message` : purs, testés en Node) ; la présence de l’encadrement d’un service (`etatEncadrement`, `poserEncadrement`) ; « Personnes » sur une ligne (`poserPersonnes`) ; le renvoi du lavage vers la fiche du service (`poserLavage`) ; l’aide de chaque champ de personnes et du matériel propre, une phrase chacun |
| `fichiers-page.js` / `fichiers-page.css` | « Fichiers » : le tableau des classeurs Excel (v1, évolution 22 b2) — une ligne par classeur, une colonne par sens (« Importer », « Exporter »), « sans objet » quand le sens n’existe pas ; `poser` y range les boutons que chaque module a déjà construits (les mêmes gestes, les mêmes fichiers) et leur fait dire le sens de la colonne ; pour l’instant, les trois classeurs des pages que « Services et équipes » a reprises (« Équipes et horaires », « Temps par vol, vue d’ensemble », « Temps par vol, service par service ») Évolution 22 (e) : tous les classeurs (dix lignes), une troisième colonne « Classeur vide à remplir » ; une cellule range un bouton qui existe, ou un bouton neuf qui en clique un autre (`declenche`) ou appelle un geste de la page (`geste`, grisé avec sa raison quand il ne peut pas se faire : `maj`) ; `direSauvegarde` ; la page tient dans l’écran. Évolution 32 (seconde moitié) : onze lignes, avec « Classeur d’apprentissage » ; une cellule peut porter un lien vers un endroit d’une autre page (`lien`, `lieu` : « Dans Calage → » ouvre « Ajouter des mois »). Retouche 50b.1 : la place que l’outil prend dans le navigateur (`direPlace`, un seul nombre) ; « Remettre l’outil à zéro » : sa question et ses trois réponses (`questionRemise`, `REPONSES_REMISE`, `demanderRemise`), ce qu’elle efface (`estEntreeDeLOutil`, `entreesAEffacer` : la révision en dernier), grisé en lecture seule ; la sauvegarde prend deux tiers de la largeur, ses quatre boutons sur une ligne |
| `chemins-page.js` / `chemins-page.css` | « Chemins » (v1, évolution 22 c) : la page hérite de « Services et équipes » (donc de `MonUnite`, `unite.js`, commun, non modifié) ; la liste des chemins (`chemins`, `compte`), les commandes sans chemin (`sansChemin`), le tableau d’une étape (`ligneEtape` : l’équipe d’une commande à une étape, à la chaîne, commune, ou « à corriger ») ; un seul éditeur, le diagramme de `graphe.js`, pour tout chemin de l’unité ; les gestes d’un chemin à part ; `allerChemins` ; la feuille de style : une liste à gauche, le chemin à droite, chaque colonne défile seule ; (c2) `chemin(cmd, service)` ouvre le chemin d’une commande sur son étape ; « Relier à… » ; « + » d’après la nature du service (`PC.donnerCases`) ; `chemins-page.css` porte aussi le repli « Étapes de chaque commande » de « Détails › Commandes » (`EtapesCommandes`, `ateliers.js`). Correction 23 (c) : arrivé pour une commande, le clavier va sur le choix de son équipe ; `ouvrirSuivi` ouvre « Qui le suit » sur le chemin de la commande. Correction 23 (j) : la pastille dit le nom entier du fournisseur (`lignesDuNom` le met en lignes, sans rien retirer ; `poserPastilles`) ; la ligne des fournisseurs est dans l’en-tête du chemin, au-dessus du schéma |
| `compagnies.js` | La liste des compagnies de l’unité (v1, évolution 26 b à e), sans navigateur : `lire` (la liste d’une sauvegarde, validée), `etatEffectif` (avec une liste, les classes retirées et ajoutées que le calcul lit ; retouche 40.1 : sans les classes « avec des vols » qu’aucun vol ne porte, et sans les cases « NOM/@… » des compagnies hors de la liste), `sansVol` (ces classes, proposées sans se calculer), `equipesDeLaListe`, `compagniesDesServices`, `listeDesVols` (la liste que fait un programme, avec les compagnies qui n’ont qu’une case « @ » ou des minutes), `listeApresClasseur` (la feuille « Classes »), `preparerVols` (le rattachement, puis les commandes fixes), `rattacher` (les règles de tri de l’import), `preparerSauvegarde` (le même chemin pour la page et les outils). Sans liste : le même objet, le même résultat. Évolution 27 : les cases « Part en camion » et « Revient à la plonge » d’une compagnie fixe (`camion: false`, `plonge: false`, portées par ses départs fixes) ; `idsDesDepartsFixes` (les départs que les pages ne comptent pas parmi les vols). Retouche 42.1 (g) : `commandesDesReglages` (les commandes que nomment les réglages : les lots des équipes, les chemins propres, les temps par vol propres, les classes ajoutées ; jamais une classe retirée) et `listeDesReglages` (« En faire ma liste » : la liste faite sur les réglages, plus le programme importé s’il y en a un, jamais le programme d’exemple) ; le message « Importez d’abord votre programme » (`ATTENDRE_LE_PROGRAMME`, évolution 27) est retiré. Évolution 52 b : `lireDelais` (la table `delaisCompagnies` d’`ory-ateliers-v1`, validée : de 0 à 720 minutes entières par compagnie) |
| `compagnies-gestes.js` | Les gestes sur la liste (v1, évolution 26 c, d) : ajouter une compagnie « comme une autre » (le chemin, les équipes, les temps et les réglages du modèle, classe par classe, et chaque case « MODÈLE/@… » de ses services par compagnie, retouche 40.1 c) ou en partant de zéro, la renommer, lui ajouter ou ôter une classe, la retirer, régler ses commandes fixes. Module pur, testé en Node : chaque geste rend un état neuf, que la page applique d’un coup (un seul « Annuler »). Évolution 27 b : cocher ou décocher « Part en camion » et « Revient à la plonge ». Évolution 52 b : `reglerDelai` (le délai d’une compagnie, vide pour celui des Réglages) ; renommer et copier le suivent |
| `commandes-page.js` / `commandes-page.css` | « Commandes » (v1, évolution 26 c) : le compte, la liste plate des commandes par compagnie (pastille, classe, chemin, état), le panneau d’ajout et celui d’une compagnie (nom, type, classes, commandes fixes, couleurs). Évolution 27 : les deux cases d’une compagnie fixe ; `modeleParDefaut`, la compagnie qui a le plus de commandes. Évolution 28 : avec une liste, toutes ses classes et la colonne « Ce jour » (`etatDesReglages`, l’état lu dans les réglages) ; la fiche d’une commande à droite de la liste resserrée ; les deux vues, « Liste » et « Récap des temps » (`voir`, `ordre`). Retouche 42.1 : sur une unité sans liste, « + Ajouter une compagnie » et chaque geste du panneau d’une compagnie, sans message qui attend l’import (g) ; fiche ouverte, la liste a la largeur de ce qu’elle montre, jusqu’à près de la moitié de la page (h). Évolution 52 b : « Repas prêts combien de minutes avant le départ ? » dans le panneau d’une compagnie |
| `commande-fiche.js` | La fiche d’une commande (v1, évolution 28 d) : `ordre` (les étapes de son chemin), `modele` (une rangée par étape : l’équipe, le temps par vol, les fournisseurs, la journée), `html`, `copier` (« Copier d’une autre commande » : un état neuf) — purs, testés en Node ; chaque geste de la fiche est un seul pas de « ↶ » ; le champ du temps par vol est celui du tableau de tous les temps |
| `commandes-recap.js` | Le récap des temps de « Commandes » (v1, évolution 28 e) : `rangees` (une par commande de la liste, dans son ordre, rangées par compagnie) et `html` (une colonne par service, puis « Total par vol », « Vols », « Sur la journée » ; une ligne de total par service) — purs, testés en Node ; `installer` donne ce dessin au panneau de `reglages.js` (commun avec la version 2, non modifié), dont les champs restent les mêmes |
| `controles-page.js` / `controles-page.css` | « Contrôles » (v1, évolution 22 d) : deux pages et un panneau en un. `destination` et `bouton` (où mène un avis, et le nom de son bouton), `etatDuCalcul`, `direDernier` (le dernier réglage changé et son heure), `colonnes`, `html` — purs, testés en Node ; `PageControles` dessine la page à la place du pas à pas de `unite.js` (commun, non modifié) et mène à l’endroit où l’avis se règle En lecture seule (évolution 23 d), la page se lit : `html` reçoit `verrou`, `ferme(page)` et `motFerme` — un bouton qui mène à une page fermée et « C’est voulu » sont grisés (`disabled`), leur raison les suit, une fois par point ; sans `verrou`, la page d’avant, au caractère près. Correction 23 (c) : `boutons` (un bouton par service pour un point qui en cite plusieurs ; « Choisir ses équipes » et « Lui donner un autre chemin » pour des commandes sans équipe à plusieurs étapes) ; `allerAvis(avis, rang)` mène à l’endroit exact et y pose le clavier. Évolution 32 (seconde moitié) : un point de la page « Calage » mène à son panneau (`destination` garde son `lieu`) |
| `reglages-page.js` / `reglages-page.css` | « Réglages » (v1, évolution 23 e) : une liste à gauche, une fiche à droite. `SECTIONS` (les dix sections, leur titre, le panneau de la page qu’elles montrent), `regles` (une règle par section : la section choisie — `data-rs` sur `#view-reglages` — se montre seule dans la fiche ; sans elle, aucune règle ne joue), `liste`, `choix` (la section à montrer), `avance` (les réglages rares d’une section, sous le titre « Réglages avancés », après un trait ; rien ne se replie depuis l’évolution 36), `ranger`, `couper`, `aidePage` (évolution 36 : l’aide d’une section, rangée cachée et montrée par le « ? » de la page, sous le nom de la section ; une phrase d’état trop longue coupée, en entier derrière le « ? »), `RARES`, `versDetails` (le lien qui remplace le bilan du matériel), `lire`/`ecrire` (la section retenue, clé `ory-ui-reglages-section`). `PageReglages` pose la liste à côté des panneaux, sans en déplacer un champ : ils restent écrits par `reglages.js` (commun avec la version 2, non modifié), `sim.js` et `ateliers.js`, qui demandent à ce module comment replier leurs réglages rares — sans lui, ils écrivent le panneau d’avant. La feuille : deux colonnes à la hauteur de la page, chacune défile seule |
| `horaires-vols.js` | Les horaires des vols se gardent (v1, évolution 38) : l’entrée `ory-horaires-vols-v1` (le décalage de tous les vols, « Repas prêts … avant le départ »), dans son enveloppe, absente aux défauts ; sa validation, sa lecture (une entrée abîmée rend les défauts et dit pourquoi), son écriture ; le point de « Contrôles » d’un décalage qui n’est pas nul. Le calcul lit ces valeurs par la page (`CFG`), comme avant ; les outils en ligne de commande les lisent dans la sauvegarde, valeur par valeur après `options.json` (évolution 41, `moteur/journee.js`) |
| `chaine-manuelle.js` | La chaîne manuelle dans le classeur des équipes (v1, évolution 42) : `classeurAvecChaines` écrit « chaîne manuelle » dans « Type » et son minimum dans « Effectif mini robot », et la ligne du Lisez-moi ; `lireChaines` relit ces lignes (un minimum qui n’est pas un nombre entier refuse le fichier) et les rend au module commun comme des équipes qui préparent ; `poserChaines` remet la marque et le minimum. `echanges.js`, commun aux deux versions, ne change pas |
| `lisible.css` | Les trois règles d’une page (v1, évolution 23 g), chargée la dernière par la version 1 seule : les deux plus petites tailles de texte (`--ds-t-11`, `--ds-t-12`) valent 13 px ; la page ne défile pas, ses zones (`.page-zone`) si — la Synthèse, le planning, les onglets de « Détails », « Période » ; « Comparer », « Période » et « Heures sup et renforts » sur toute la largeur ; « Postes de travail » montre « sans limite ». Correction 23 (i) : le tableau de « Période » défile dans son cadre, pas plus haut que la zone (en-tête et première colonne figés). Correction 23 (b) : le titre de la page au-dessus de ses onglets ; les deux cartes de « Détails › Heures sup et renforts » (marge intérieure, bordure, rayon d’une carte : 8 px alors, 14 px depuis l’évolution 25), leurs tableaux à la largeur de leur contenu, les nombres à droite. Les feuilles communes avec la version 2 ne sont pas modifiées |
| `visuel.css` | Le visuel de la version 1 (évolution 25), chargée par elle seule, après `ds.css` et les feuilles des vues, juste avant `lisible.css` ; par `accueil.html` aussi. (a) Les jetons `--ds-*` des deux thèmes, redéfinis : le fond chaud, l’encre, l’accent caramel, le menu bordeaux, les états (l’attente en jaune ocre), les six couleurs de donnée, les rayons, le fond et le trait d’un champ saisi, les ombres reteintées ; les classes aux couleurs de donnée, dans les deux thèmes. (b) La coquille et les composants : le menu uni, son entrée ouverte, ses titres de bloc, son compteur, la marque ; le titre de la page sur le fond, sans bandeau ; l’ombre de la barre du haut au seul défilement ; les cartes à 14 px ; les pastilles de choix (`--ds-choix-*`) ; les en-têtes de tableau en minuscules ; plus aucune capitale forcée. (c) Les trois allures d’une valeur : le champ saisi (fond et trait pêche, gras), le champ vide et son texte d’attente en italique gris, les listes sur leur option vide, les champs désactivés ou en lecture seule, les commandes de vue neutres ; la légende du tableau de tous les temps. `ds.css`, commune avec la version 2, n’est pas modifiée |
| `visuel.js` | Ce que la feuille du visuel ne sait pas dire seule (v1, évolution 25 b) : `defileSousLaBarre` dit si un contenu défile sous la barre du haut, et la page le porte sur `<body>` (`data-defile-sous-la-barre`) pour que l’ombre de la barre n’apparaisse qu’alors. (c) Un texte d’attente vide (une espace) pour les champs qui n’en ont pas — ceux de la page, puis ceux que chaque rendu ajoute — : la feuille reconnaît ainsi un champ vide (`:placeholder-shown`). Il ne lit ni n’écrit aucune donnée |
| `pastilles.js` | La compagnie et la classe, partout les mêmes (v1, évolution 25 d) : il habille le nom d’une compagnie (une pastille à sa couleur) et celui d’une commande (la pastille, puis l’étiquette de la classe) là où il se lit seul, en enveloppant les nœuds de texte sans en changer un caractère ; il dit les compagnies de l’unité (le programme chargé, les réglages), leur rang de couleur (1 à 12 : automatique par ordre alphabétique, ou choisi), garde les choix dans `ory-couleurs-compagnies-v1` (validés, annulables) et dessine la carte « Couleurs des compagnies ». Aucune teinte : la feuille seule les connaît. Le calcul ne lit pas ces couleurs. Correction 24 (g) : dans la carte, une rangée par compagnie — sa pastille, un bouton — et un petit panneau ancré à la pastille pour choisir parmi les douze teintes (`ouvrirPanneau`, `fermerPanneau`, `placerPanneau`, `auClavier`) ; repliée, la carte compte les pastilles qui ne tiennent pas (`ajusterApercu`) ; la pastille se pose aussi sur les compagnies à cocher de la fiche d’une équipe. Retouche 40.1 (d) : un choix défait se refait (`refaire`, `pile`) |
| `etat-sauvegarde.js` | Ne pas perdre son travail (v1, correction 24 b) : l’état de sauvegarde dans la barre du haut (« Sauvegardé à… », « Non sauvegardé depuis… », « Jamais sauvegardé »), ce qui compte comme un changement (une entrée de la sauvegarde écrite, les vols compris depuis l’évolution 30 d, hors ce que le calcul écrit de lui-même dans les équipes), la mémoire `ory-ui-etat-sauvegarde` (une préférence d’affichage), la question du navigateur à la fermeture s’il reste des changements. Une partie pure, testée sans navigateur, et le branchement sur la page |
| `inhabituel.js` | Une valeur inhabituelle se dit (v1, correction 24 h) : les deux seuils, à valider, en un seul endroit (`SEUILS` : plus de 24 heures par vol pour une personne, plus de 200 personnes dans une équipe) ; `inhabituelle`, `phrase`, `ajouter` (purs, testés en Node) ; dans la page, `brancher` écoute la saisie des champs de temps par vol et d’effectif avant les scripts communs (non modifiés), attend que le geste entre dans un historique, puis complète la notification de la saisie — ou dit la sienne — avec « valeur inhabituelle, à vérifier », dans la même tâche : elle porte « Annuler ». Rien n’est refusé |
| `lecture-seule.js` / `lecture-seule.css` | « Lecture seule » (v1, évolution 22 f) : le choix gardé comme le thème (`lire`, `ecrire`, clé `ory-ui-lecture-seule`), les pages que la lecture seule ferme (`fermee` : celles du bloc « Régler », et les pages d’avant qu’elles ont reprises), les règles qui font dire « Paramétrage verrouillé » à un lien vers une page fermée (`regles`), la garde d’une méthode qui change un réglage (`garder`), l’interrupteur (`interrupteur`). Le module ne dessine rien : `onglets.js` replie le bloc et refuse d’ouvrir une page fermée (`ferme`, `refus`), `demarrage.js` replie le bloc sur l’accueil, `fichiers-page.js` grise les imports (`verrouiller`), `sim.js` pose l’interrupteur. La feuille : l’interrupteur, la ligne du bloc replié, et les gestes de réglage retirés des pages de résultats (tout tient à `body[data-lecture="seule"]`) Évolution 23 (d) : une page de « Régler » qui se lit (`lisible`, dans `onglets.js` : « Contrôles ») n’est pas fermée ; `onglets.js` range son entrée à la suite de « Lire » (`menu(choix, ouverte, ferme)`), `demarrage.js` de même sur l’accueil |
| `sim.js` | Interface, plan, interactions, glue entre les centres |
| `stockage.js` | Plusieurs onglets ne s’écrasent plus (correction 14) : chargé avant les autres scripts, un garde à la place de `localStorage` ; les données du site portent un numéro de révision, un onglet en retard n’écrit rien et le dit par un bandeau (« Recharger »), averti aussi par l’événement `storage`, qui fait relire la révision : seule une révision changée l’avertit (évolution 53) |
| `theme-tot.js` | Le thème, avant tout dessin, et le premier accès au stockage (correction 22 b) : appelé en tête de `index.html` et de `accueil.html`, il lit `document.cookie` (une barrière : le navigateur n’y répond qu’une fois le document installé), puis le thème choisi. Plus de script en ligne qui lit le stockage : un document qui le touche trop tôt peut en être détaché |
| **`moteur/production.js`** | **Modèle par ateliers de travail** — compagnie × classe, lots ordonnés, robot, plonge, parcours lu des flux. Voir [la note de modèle](docs/MODELE_ATELIERS.md). Évolution 27 : un service par compagnie ne travaille que pour une compagnie qui part ce jour-là (`classesCategories`) ; un départ fixe qui ne part pas en camion ne passe ni au handling ni au camion, un qui ne revient pas à la plonge n’y ramène rien |
| `moteur/noyau.js` | Noyau à événements discrets sur lequel tourne le modèle par ateliers |
| `moteur/journee.js` | L’assemblage du calcul de la journée, d’un seul chemin pour la page et le banc d’essai : une sauvegarde relue comme « Restaurer », les commandes, les équipes resynchronisées, les liens, le barème, l’effectif calculé, les noms. Voir [le banc d’essai](docs/BANC_ESSAI.md) |
| `moteur/indicateurs.js` | Les indicateurs de charge (évolution 12, [§ 13 du banc d’essai](docs/BANC_ESSAI.md)) : il lit le résultat d’une journée et rend, par créneau de 15 min et par service, présents, au travail, en pause, sans travail, en file et terminés ; par équipe, l’occupation, le consommé sur disponible, le débit, la file la plus longue ; par service, ETP présents, heures au travail, pics, occupation pondérée ; sans objet dit, pas mis à 0 |
| `plan-base.js` | Le plan de base : les services du plan d’origine (ordre, noms, emplacements), ses stockages et ses liens d’origine, lus par la page et par le banc d’essai |
| `outils/simuler-journee.cjs` | Jouer une journée hors du navigateur : `node outils/simuler-journee.cjs sauvegarde.json vols.csv [options.json]` rend la journée que la page aurait calculée, et ses indicateurs de charge ; `--xlsx charge.xlsx`, le classeur de la charge de la journée ([le banc d’essai](docs/BANC_ESSAI.md)) ; `--sans-enchainer` coupe la règle d’enchaînement (évolution 31) |
| `moteur/periode.js` | Une période : un programme de vols daté joué jour après jour (le sale, le stock propre et, en « J+1 », les départs de la veille passent au lendemain), le bilan par jour de travail, par mois et sur la période ; pour la page et pour `outils/simuler-periode.cjs` ([le banc d’essai](docs/BANC_ESSAI.md), § 9) |
| `outils/simuler-periode.cjs` | Jouer une période hors du navigateur : `node outils/simuler-periode.cjs sauvegarde.json vols-dates.csv [options.json] > periode.json` rend la période, son bilan et chaque journée, comme la page les calcule ; `--sans-detail` ; `--xlsx periode.xlsx`, le classeur de la page ; une sauvegarde qui a une politique d’effectif rend aussi `prevuCale`, le prévu calé de chaque jour ([le banc d’essai](docs/BANC_ESSAI.md), § 9 et § 10) ; `--planning planning.csv`, un rejeu à effectif imposé (évolution 11 f) ; `--sans-enchainer` coupe la règle d’enchaînement (évolution 31) |
| `periode-vue.js` / `periode.css` | La période dans la page (v1) : le bandeau de la journée de vols affichée (depuis l’évolution 23 b, seulement sur les pages où le jour compte : `avecJour`, `onglets.js`) et « Simuler la période » (par étapes, Annuler, « à relancer »), la page Résultats › Période ; rien sans programme daté ; dessous, « Réel et calage » (évolution 11) ; la colonne « Unité », les personnes en moyenne par jour, la première colonne collante (évolution 15 d) ; « Unité » en première colonne de chiffres, les jours incomplets expliqués une fois, le détail dépliable (correction 17 d). Depuis l’évolution 32, « Réel et calage » est dans la page « Calage » ; retouche 50b.1 : `periode.css` ne garde que les règles des tableaux et du nuage qu’elle reprend (les règles de l’ancien panneau, qui ne servaient plus, sont parties). Évolution 39 : la page en quatre vues (`periode-lecture.js`, `periode-graphiques.js`, `periode-vues.js`) ; le tableau jour × service et sa courbe (`periode-courbe.js`) s’en vont, rien de ce qu’ils montraient ne se perd. Évolution 44 : la barre n’est plus sur « Période » ; les nombres du calage en ETP (le simulé des groupes : « aux temps par vol ») ; les verdicts aux couleurs de « Calage » ; « calage partiel » nomme les services qui manquent ; le détail d’un jour, service par service, en six colonnes |
| `moteur/ordre-services.js` | L'ordre des services, de l'amont vers l'aval (v1, correction 17 b), tiré de tous les chemins à la fois : un service après tous ceux qui l'alimentent, à égalité l'ordre du premier chemin, les services hors chemin à la fin, une boucle sans effet ; pour la Synthèse, le planning des équipes et la page Période |
| `echanges-reponses.js` | La feuille « Réponses » du classeur de la journée (v1, évolution 15 e) : les cinq réponses du module, dans l’ordre du contrat ; la page et l’outil `simuler-journee --xlsx` l’écrivent ; les autres feuilles ne changent pas |
| `periode-lecture.js` | Ce que la page « Période » lit (v1, évolution 39), en fonctions pures, sans navigateur : la phrase de la période, les jours et leur état (sans souci, heures sup, retards, incomplet), les quatre chiffres, les jours à regarder, le calendrier d’un mois, « Par service » (la rangée « Unité » et une par service, pour une mesure et un mois), « Jour par jour » (« Montrer », « Service », la marque au-dessus ou en dessous de la moyenne), « Avant et après calage » et les critères du verdict (les seuils lus dans `moteur/apprendre.js`) ; aucun calcul neuf : le bilan et `prevuDesJours` |
| `periode-graphiques.js` | Les dessins de la page « Période » (v1, évolution 39), en SVG, à la largeur de leur cadre : la courbe des personnes (la fourchette avec un calage), les barres des heures sup sur le même axe des jours, la petite courbe d’un service, la courbe « Avant et après calage », les deux points d’un groupe, la barre d’un critère ; la bulle qui suit la souris et les flèches ; chaque dessin a son nom pour un lecteur d’écran ; les heures écrites « 45 min », « 2 h 30 », « 260 h » |
| `periode-vues.js` | Le HTML des quatre vues de « Période » (v1, évolution 39) : « Vue d’ensemble », « Par service », « Jour par jour », « Avant et après calage » ; le texte venu d’un fichier passe par l’échappement |
| `moteur/reel.js` | Le réel par jour et par rôle, sa correspondance avec la simulation et la comparaison, sans navigateur (v1, banc d’essai, évolution 11 b) : la page et l’outil `caler-periode` ; évolution 32 (b) : la feuille « Heures » du classeur standard d’apprentissage (`lireHeures`, les heures standard = réalisées − supp) |
| `moteur/planning.js` | Le planning daté, sans navigateur (v1, banc d’essai, évolution 11 f) : le fichier « Planning » lu et validé, un jour rejoué avec ses équipes, leurs horaires et leurs personnes, le facteur de travail de chaque service |
| `moteur/calage-travail.js` | Le calage du travail en rejeu (v1, banc d’essai, évolution 11 f) : un facteur des homme-minutes par ligne, une grille puis un affinage, validé hors échantillon (règles 1 à 4), pas à pas |
| `moteur/calage-periode.js` | Le calage sur le réel, sans navigateur (v1, banc d’essai, évolution 11 c) : un modèle par ligne, validé hors échantillon, ses règles, σ et la bande P10–P90 ; depuis l’évolution 17 (a), il essaie le catalogue de formes, corrige le seuil du test du nombre de candidats et écrit la formule retenue en clair ; évolution 32 (d) : `calerEtPrevoir`, le rapport de `caler` inchangé et les prévisions hors échantillon de chaque jour |
| `moteur/apprendre.js` | Apprendre un calage sur les mois appris (v1, évolution 32 d), sans navigateur : les mois joués par blocs avec `moteur/periode.js`, pas à pas (`creerApprentissage`, `suivant`, `resultat`), comparés, calés, la politique ; le verdict hors échantillon contre les seuils de `docs/decisions.md` ; la signature d’un calage (`signatureDuCalage`, aux règles d’import de l’unité : la seule fonction qui la rend, pour l’apprentissage, la page « Calage », « Période », « Contrôles » et `outils/apprendre-calage.cjs`, retouche 50b.1 ; `signatureDe` signe ce qu’on lui donne) et `aRefaire` ; `calageDe` (ce qui se garde) |
| `moteur/calage-statut.js` | Le statut d’une ligne calée (v1, banc d’essai, évolution 17 b) : « à la limite », « en sur-effectif », « indéterminé » — la corrélation de rang des heures réelles et du travail au barème, la part des heures supp les jours chargés et les jours calmes ; le rythme des jours chargés et le besoin « au plus » |
| `moteur/calage-formes.js` | Le catalogue de formes du calage (v1, banc d’essai, évolution 17 a) : « puissance », « logarithme », « plancher », « plafond » — une fiche par forme (ses variables, son ajustement par moindres carrés sur une grille, ses bornes, les paramètres gardés, sa formule en clair) |
| `moteur/import-flights.js` | L’export « Flights » de Winrest lu tel quel : ses lignes et les règles d’import donnent le programme de vols daté et le rapport d’import ; pour la page et pour `outils/importer-flights.cjs` ([le banc d’essai](docs/BANC_ESSAI.md), § 14 ; [les formats](docs/FORMATS_EXCEL.md), § 7) ; évolution 32 (g) : le regroupement des livraisons (`livraisonsDe`, `lireQte`, `typeDe`) exporté, `vols-enregistres.js` s’en sert |
| `echanges-import-flights.js` | Le classeur du rapport d’import Winrest, le même depuis la page et depuis l’outil |
| `import-flights-vue.js`, `import-flights.css` | L’export Winrest dans la page (Vols › Programme des vols) : le rapport d’import et la section « Règles d’import Winrest » ; depuis la retouche 45b.1, sous l’import une ligne et « Voir le rapport », le rapport dans un panneau à côté, ses listes sans repli |
| `outils/importer-flights.cjs` | Lire l’export Winrest hors du navigateur : `node outils/importer-flights.cjs EXPORT.xlsx [sauvegarde.json] [--rapport rapport.json] [--xlsx rapport.xlsx] > programme.csv` ; le programme au format du CSV daté, que `simuler-periode` lit tel quel ; les règles de la sauvegarde, sinon les défauts |
| `outils/caler-periode.cjs` | Comparer une période simulée au réel et la caler, ligne par ligne, hors du navigateur : `node outils/caler-periode.cjs periode.json reel.csv correspondance.json [--xlsx calage.xlsx]` ; d’un rejeu, la comparaison du rejeu ; `--travail sauvegarde.json vols-dates.csv planning.csv`, le calage du travail |
| `outils/apprendre-calage.cjs` | Apprendre un calage hors du navigateur (évolution 32 d) : `node outils/apprendre-calage.cjs sauvegarde.json classeur.xlsx [--vols export.xlsx] [--correspondance c.json] [--sans-enchainer] > calage.json` rend `{ calage, rapport, verdict }` ; `--modele modele.xlsx` écrit le classeur standard vide |
| `outils/batterie.cjs` | La batterie complète dans un clone propre (correction 15) : `node outils/batterie.cjs --commit HEAD --a-la-fois auto` copie le dépôt sans les fichiers ignorés (`--commit HEAD` : un worktree Git ; sans lui, la copie de travail), hors du dépôt, y joue les tests Node puis chaque test navigateur, une ligne par test, « FIN n OK, m ÉCHEC », les journaux dans un dossier temporaire ; `--a-la-fois N\|auto` joue plusieurs tests navigateur à la fois (PROMPT 48), un test qui échoue à plusieurs est rejoué seul ; les tests de la liste `SEULS` (le test de la vitesse de la vue en relief) se jouent seuls, après les autres (retouche 52.3 e) ; `--tranche K/N`, `--lister` |
| `outils/banc-stockage.cjs` | Le banc du stockage (correction 22 a) : `node outils/banc-stockage.cjs` mesure, sur des pages minuscules écrites dans un dossier temporaire, combien de documents se retrouvent avec un stockage détaché (ils ne lisent rien de ce qui est enregistré et n’enregistrent rien) selon la façon dont ils touchent `localStorage` : au tout début du document, dans un script en ligne, dans un script externe, après la lecture de `document.cookie` ; `--passes N` ; `--site` mesure aussi les pages du dépôt, sur des équipes fictives. Une mesure, pas un test : elle sort toujours en 0 |
| `charge-vue.js` / `charge.css` | La charge dans la page Planning (v1, évolutions 12 c et 14 c) : par service la courbe présents / au travail et son pic, en petit sur la ligne de son service dans le planning (sans la file, correction 18 b) ; sous le planning, le tableau des équipes (occupation, consommé sur disponible, débit, file la plus longue, attente) et le classeur |
| `resultats-vue.js` / `resultats-vue.css` | Les autres pages des résultats (v1, évolution 14 d) : la Synthèse (la couleur suit l’état, la phrase de résumé), la marge de chaque commande et son tri, les points de la frise des départs, le tri et l’échelle des stocks, plus de 24 h signalé Évolution 23 (e) : le bilan du matériel en boucle (`bilanMateriel`, `blocMateriel`), que « Réglages » portait, se lit dans « Stocks et retours », après les retours et la plonge |
| `planning-vue.js` / `planning-vue.css` | Le planning des équipes (v1, évolution 14 c, correction 18 b) : d’abord toute l’unité (une ligne de 32 px par service, repliée, avec sa courbe et un trait par lot ; un clic la déplie), les onglets des jours de travail et les trois zooms, l’axe à deux niveaux et les noms collants (jusqu’à 260 px), le cadre sur la hauteur qui reste et le plein écran, les barres (attente, temps sans travail avant le premier lot, pauses, motif, encoche, retard), la limite de chaque commande (une flèche au bord quand elle est après la fenêtre), la légende des signes à l’écran, la commande mise en évidence, le trait de l’heure rejouée |
| `planning-ensemble.js` | Ce que le planning montre, avant de le dessiner (v1, correction 18 b), sans navigateur : les jours de travail qui ont des lots et celui qu’on ouvre, le cadre d’un jour (30 min avant le premier lot, 30 min après le dernier) et l’échelle qui remplit la largeur, les lignes (les services qui ont des lots, les équipes sans lot à part), le résumé d’un service, le temps sans travail avant le premier lot et ce que l’équipe attendait, la largeur de la colonne des noms. Évolution 52 c : un shift sans lot reste sous son robot quand un autre shift du robot a des lots (`shiftSansLot`) |
| `calage-vue.js` | « Réel et calage » dans la page Période (v1) : l’import du réel, la correspondance, les anomalies, la comparaison ; le rapport du calage (la formule retenue en clair, le statut, la borne, les candidats, le nuage de points), la politique d’effectif et son prévu. Évolution 32 (seconde moitié) : l’ancien panneau n’est plus ; le module garde le détail d’un groupe de rôles (`DetailGroupe`), « Rôles et services » (`RolesEtServices`) et le prévu calé de la Synthèse (`rendreJour`), pour la page « Calage » |
| `calage-page.js` / `calage-page.css` | La page « Calage » (v1, évolution 32, seconde moitié) : les calages gardés, les mois passés, un panneau à côté (« Ajouter des mois », « Nouveau calage », un calage, un mois, « Rôles et services », l’aide) ; ce que « Période » et la Synthèse lisent du calage utilisé (`prevuDesJours`, `reelDesMois`, `ligneDuCalage`) ; `allerA` (un endroit de la page, depuis « Contrôles » ou « Fichiers ») ; `points` et `pointsDeControle` (les points de « Contrôles ») ; `reglagesDe` (la base proposée, 7,5 h et 7 h) ; les mots de la page, purs, testés en Node. Retouche 50b.1 : la signature par `signatureDuCalage` (`moteur/apprendre.js`) ; l’état d’un mois, partie par partie (`partiesDeLEtatDuMois`) ; le refus d’un nom (`refusDuNom`) ; en tête du fichier, pourquoi il dépasse 800 lignes |
| `calage-nuage.js` | Le nuage de points d’une ligne calée (v1, évolution 17 c) : ses jours appris, la courbe retenue et celle de « × a », les jours laissés de côté marqués — les données, le dessin, les mots de qui ne le voit pas |
| `echanges-calage.js` | Le classeur du calage sur le réel (v1), le même depuis la page et l’outil ; les colonnes « Statut » et « Besoin au plus (ETP) » ajoutées à la feuille Période du classeur de la période (qui vient d’`echanges.js`, commun aux deux versions et non modifié) |
| `classeur-compresse.js` | Le classeur compressé (v1, banc d’essai, correction 16 c) : les entrées du classeur que `tableur.js` écrit, compressées (deflate) — zlib sous Node, `CompressionStream("deflate-raw")` dans le navigateur, sinon tel quel ; pour les classeurs de la période, de la charge et du calage, depuis la page et les outils |
| `echanges-charge.js` | Les indicateurs de charge dans les classeurs (v1, évolution 12 d) : le classeur de la journée (Lisez-moi, Charge, Créneaux) et les deux feuilles du classeur de la période, depuis la page et les outils ; `echanges.js`, commun aux deux versions, ne change pas |
| `replay.js` / `simulation.js` | Relecture de la journée calculée : états à l’instant t, vue Simulation |
| `comparaison.js` | Scénarios A/B : capture, tableau, verdict et écart signé par ligne |
| `vols-demo.js` | Programme de vols **fictif** de démonstration, sans QR ni DL ; il reçoit des vols d’essai pour chaque compagnie que l’unité prépare ou a ajoutée sans départ au programme (jamais un programme importé). Version 1, évolution 30 : il ne se charge que sur demande (« Charger des vols d’exemple ») |
| `vols-enregistres.js` | Les vols restent (v1, évolution 30) : l’entrée des vols enregistrés (`ory-vols-v1`) — un programme au modèle (une ligne par vol), un export de l’ERP (une fiche par livraison, sans prix ni montant ni remarque), ou la marque des vols d’exemple ; `duProgramme`, `deLExport`, `dExemple` la construisent, `valider` la refuse en disant quoi corriger, `programme` en tire les vols aux règles d’import du moment, `lire`, `ecrire`, `retirer` prennent le nom de l’entrée en paramètre ; `texteDeLaSauvegarde` écrit le fichier de sauvegarde (sans vols : celui d’avant, à l’octet près), `deLaSauvegarde` relit ses vols pour la restauration et les outils ; évolution 32 (g) : il regroupe les livraisons d’un export par `moteur/import-flights.js`, sans copie |
| `mois-appris.js` | Les mois appris (v1, évolution 32, première moitié) : le classeur des mois passés (évolution 45 d ; avant, « classeur standard d’apprentissage » : `modele`, `LISEZ_MOI`, `lireClasseur`) et un export de l’ERP (`lireExport`) lus mois par mois ; l’entrée `ory-apprentissage-v1` (par mois, ses vols et ses heures, aucun nom ni prix) : `valider`, `ajouter` (ce qui serait remplacé d’abord : `remplacerait`), `retirer`, `remettre`, `lister`, `place` (la place de chaque entrée de l’outil) ; `texteDeLaSauvegarde` et `deLaSauvegarde` (le fichier de « Tout sauvegarder ») |
| `calages-gardes.js` | Les calages gardés (v1, évolution 32 e) : l’entrée `ory-calages-v1`, vingt calages au plus et celui qui est utilisé ; `garder`, `renommer`, `supprimer`, `remettre`, `utiliser`, `lister` (« à refaire » d’après la signature du moment), `utilise` ; `reprendre` (la politique de `ory-calage-v1` devenue un calage gardé, non branchée) |
| `parcours.js` | Chemins des repas : validation, chemins types, tableau « Qui prépare quoi », suivi d’un repas dans le temps, éditeur |
| `tableur.js` | Lecture et écriture de classeurs Excel (.xlsx) et de CSV, sans bibliothèque |
| `mots/*.js` | Les mots de la version 1 (évolution 19 a) : les copies des modules communs que la page charge à leur place (`unite.js`, `parcours.js`, `reglages.js`, `echanges.js`, `flow-center.js`, `plan-editor.js`, `temps.js`, `comparaison.js`, `simulation.js`), où seul le texte affiché change. **Écrites par `outils/vocabulaire.cjs`, jamais à la main** |
| `outils/vocabulaire.cjs` / `outils/vocabulaire-regles.cjs` | L’outil qui écrit `mots/*.js` (`--verifier` : sort en erreur si une copie a vieilli) et ses règles : par fichier (un extrait exact), puis générales (« case » → « équipe », « flux » → « chemin », « barème » → « temps par vol »…) |
| `classeurs-anciens.js` | Les classeurs d’avant se relisent (v1, évolution 19 a) : enveloppe la lecture de `tableur.js` — le nom d’une feuille d’avant, la clé d’un nouvel en-tête |
| `jouent.js` / `jouent-vue.js` / `jouent.css` | Un réglage qui ne joue pas ne s’affiche pas (v1, évolution 19 b) : `jouent.js` dit, pour une équipe, les réglages qui portent une valeur et que le calcul ne lit pas, avec leur raison ; si un service travaille par compagnie ; si « Liens entre services » sert (une commande sans chemin). `jouent-vue.js` l’applique aux fiches à chaque rendu : le champ masqué, la ligne « n réglages ne jouent pas ici » et ses champs grisés, les minutes par compagnie dans « Temps par vol par service » |
| `plan-menage.js` | Les stockages vides du plan (v1, évolution 19 c) : un ancien stockage « à rattacher », rattaché à aucune zone et sans contenu, est retiré — du panneau, de la sauvegarde suivante, d’une sauvegarde restaurée (« n stockages vides retirés du plan ») ; un stockage rattaché ou renseigné ne change pas |
| `mots-moteur.js` | Les messages du moteur avec les mots de la page (v1, évolution 19 a) : les anomalies d’une journée, les formules et les statuts du calage, réécrits à l’affichage et dans le classeur du calage ; le résultat du moteur et l’export de la journée inchangés |
| `echanges.js` | Les trois classeurs (ateliers, barème, vols) : format et conversions ; le classeur des résultats d’une période (v1, en lecture) |
| `plan-editor.js` / `editor.css` | Dessin, annotations, historique et sauvegarde du plan |
| `ui-model.js` | Import CSV et échappement, testables |
| `flow-center.js` / `flow-center.css` | Réseau configurable, règles humaines, onglet et affichage des flux |
| `ateliers.js` / `ateliers.css` | Onglet « Ateliers de travail » : saisie, planning, couverture par classe |
| `reglages.js` / `reglages.css` | Centre des réglages : barème, rendement, régime de poste |
| `demarrage.js` / `histoire.css` | L’accueil : l’histoire en quatre images, « à faire ensuite », puis le guide, une rangée par étape du travail (`etapes`, `suite`), avec son état et sa page (v1, évolution 26 f ; avant, les deux blocs du menu en tuiles, évolution 22 a) ; `histoire.css` porte aussi le graphisme : couleurs par sens, jauges, tableau des départs, plan de métro, barres |
| `graphe.js` / `graphe.css` | Le diagramme de nœuds des chemins et des liens de l’unité : disposition en colonnes avec couloirs, tirer un trait pour relier, clavier, disposition retenue |
| `onglets.js` | Le menu (v1, évolution 22 a ; évolution 26 f : l’entrée de l’accueil en tête, « Régler » dans l’ordre du travail, sans sous-groupes) : deux blocs (`BLOCS`), leurs espaces (`PARTIES`) et leurs treize entrées (quatorze avant l’évolution 23 a : « Plan » en est sorti ; `PAR_NOM` : ce qui ne s’ouvre que par son nom, « En direct, à plat »), toutes visibles — une page, ou un groupe de pages en onglets internes (`GROUPES`) ; `menu`, `entrees`, `entreeDe` ; chaque page est un sous-onglet d’une vue ; la règle qui masque les autres, le clavier, la dernière page choisie de chaque espace et de chaque groupe (la page ouverte au démarrage n’en est pas une) ; une page conditionnelle (la Période, avec un programme daté) ; `ANCIENNES`, `resoudre` (évolution 22 b2) : les pages qu’une page nouvelle a reprises — leur nom, leur nom plus ancien, la page qui les reprend et l’endroit où y arriver (`lieu`) ; `choisir(id, …, lieu)` y mène |
| `menu.css` | Le menu de la version 1 : l’entrée de l’accueil, les deux blocs, les entrées, la barre repliée pendant la modification du plan ; le guide de l’accueil (évolution 26 f). Les couleurs sont celles de la barre latérale de `ds.css`, qu’elle ne modifie pas |
| `notifications.js` | Le retour des gestes (09/10) : une notification par geste, en bas à droite, avec « Annuler » quand il se défait (même sur deux historiques), et les questions du site pour ce qui ne se défait pas ; les historiques (cases, barème, plan, liens) s’y inscrivent |
| `problemes.js` | Le registre des Problèmes (09/10) : à corriger, à compléter, ce que la journée montre ; le nombre au pied de la barre latérale, et ceux des onglets qui en dérivent. **Version 2** ; la version 1 a le sien, `avis.js` (évolution 19 d) |
| `avis.js` / `avis.css` | Les avis en trois niveaux (v1, évolution 19 d) : « bloquant », « à corriger », « information ». `niveauDuCode` donne le niveau d’un point du calcul ; `lister` fait le registre (du bloquant à l’information) ; `compte` ne compte que les deux premiers ; `panneau` et `blocs` écrivent le panneau des Problèmes et les avis d’une page, informations repliées ; `Registre` tient le panneau, le nombre du menu et ceux des onglets Évolution 22 (d) : le panneau « Problèmes » a rejoint « Contrôles » (`panneau` retiré) ; chaque avis porte son code, son équipe, ses commandes, son étape — de quoi mener à l’endroit où il se règle ; les vols d’exemple sont une information. Correction 23 (c) : `nommer` (quatre noms au plus, puis « et n autres ») ; `regrouperTrous` regroupe les étapes sans équipe d’une même commande en un point (le plus petit nombre de points qui dise tout ; à égalité, par étape) ; le point bloquant nomme les commandes et les compagnies ; « Vos services et leurs équipes » ne s’affiche pas quand ses services sont déjà cités |
| `vols-mots.js` | Les fichiers de vols parlent le métier (v1, évolution 43 a) : la table des en-têtes (« Vol », « Départ ou retour », « Heure de départ », « Business »…) ; enveloppe la lecture (`parseFlights`, `parseFlightRows`, `classeurVersVols`) et l’écriture (`volsVersClasseur`) des modules communs, qui ne changent pas — les anciens mots se lisent encore, un refus nomme la colonne telle qu’elle est écrite ; les modèles CSV (`modeleCsv`), le programme de `outils/importer-flights.cjs` (`csvDuMetier`), le texte d’un CSV en UTF-8 ou Windows-1252 (`lireTexte`) |
| `vols-page.js` / `vols-page.css` | La page des vols montre les vols (v1, évolution 19 e) : `reconnaitre` dit le format d’un fichier de vols d’après ses en-têtes (le modèle CSV, le CSV daté, l’export de l’ERP, le classeur des vols), `phrase` le dit, `refus` refuse un format inconnu en disant les colonnes lues ; `lignes`, `compte` et `tableau` dressent le tableau des vols du jour (trié par heure, avec une recherche). Il ne lit aucun vol Évolution 23 (f) : le compte rendu d’un import en deux lignes (`compteRendu`, `compteRenduHTML`) — le fichier et son format ; la période, les jours, les vols, la fourchette par jour ; les jours sans vol ; le détail jour par jour à part, replié. La feuille : « Programme » et « Retours » ne défilent plus, leur tableau prend le reste de l’écran et défile dans son cadre, en-tête figé. Évolution 27 c : le compte ne compte pas les départs fixes, chacun garde sa ligne avec le mot « fixe » |
| `rendu.js` | Redessiner sans perdre ce qu’on tape : tant qu’on écrit dans un champ, la zone qui le contient attend pour se redessiner ; elle le fait dès que le champ est validé (Entrée, quitté), le focus revenant au même champ. Posé une fois, à la source (`innerHTML`), pour tous les écrans |
| `champs.js` | Les champs (09/10) : l’heure en 24 h (champ texte `data-heure` : « 0430 », « 4:30 », « 4h30 » → « 04:30 », gardée « HH:MM » comme avant ; tout choisi au focus ; ↑↓ un quart d’heure, Maj+↑↓ une heure), Maj+↑↓ dix pas dans un nombre, et le refus d’une saisie sous son champ (bordure, message lié au champ, valeur gardée remise) |
| `ds.js` | Les composants scriptés du système de dessin (09/10) : l’infobulle des graphiques (tout de suite au survol, ce que porte le `data-info` d’une barre, d’un avion, d’un nom ; seulement dans un graphique `ds-graphique`), et le trait « maintenant » (l’heure rejouée sur chaque graphique qui déclare son axe du temps, `data-axe="t0 t1 x0 x1 y0 y1"` ; le repère d’axe qu’il chevauche s’efface) |
| `palette.js` | La palette et la fiche des raccourcis (12/10, v1 = v2) : Ctrl K (⌘ K) ou « Aller à… » ; chercher sans accents ni majuscules dans ce que le site lui donne (pages, services, équipes, commandes, gestes), le meilleur en tête de son groupe, ce qui répond marqué ; flèches, Entrée, Échap ; la touche ? ouvre la fiche des raccourcis. `chercher` et `surligner` sont purs. Rien n’est enregistré |
| `icones.js` | Les pictogrammes (étapes, services, états) et les couleurs d’étape |
| `demarrage.css` | Ce que montre chaque vue (lecture de la journée seulement dans « La journée ») et couleurs du plan en lecture |
| `plan-prive/` | Fond de plan **local, non versionné** (voir ci-dessous) |
| `tests/ui-model.test.cjs` | Régressions de l’import CSV |
| `tests/noyau.test.cjs` | Régressions du noyau : ordre, horloge, conditions, interruptions, erreurs |
| `tests/grille-services.test.cjs` | Les flux de production et la grille des équipes : le flux d’une classe naît au premier coche, cocher renvoie ce que le flux ne traverse pas, « tout le flux » (s’intercale, sans raccourci), « seulement pour cette commande » (une variante partagée, nommée par son écart, retirée quand plus personne ne la suit), une équipe par service, l’ordre des départs, les liens de l’unité sans boucle, une salle annexe, regrouper les chemins identiques (le calcul voit les mêmes chemins), le calcul |
| `tests/production.test.cjs` | Régressions du modèle par ateliers : enchaînement des lots, attente des amonts, robot, pauses, validation |
| `tests/non-regression.test.cjs` | Les options du banc d’essai désactivées, rien ne change : pour la démo et deux unités fictives relevées avant elles (`tests/non-regression.attendu.json`), les mêmes arguments du moteur et la même journée, champ par champ, hors champs nouveaux déclarés |
| `tests/commandes-sans-vol.test.cjs` | Une commande d’une équipe qui ne vole pas ce jour-là (v1, banc d’essai) : absente de la journée, les autres commandes faites, une information ; une équipe dont rien ne vole ; une commande mal écrite toujours refusée ; une compagnie jamais vue (un avertissement) ; commande ajoutée et armement ; par l’outil |
| `tests/equipe-sans-vol.test.cjs` | Une équipe sans aucun vol ce jour-là (v1, banc d’essai, correction 10) : 0 personne même avec des minutes au barème, la commande faite en temps nul et l’aval servi (ajoutée à la main, armement) ; la personne en temps nul seulement si une commande vole sans minutes ; l’effectif fixe inchangé ; les journées enregistrées inchangées |
| `tests/robot-calcule.test.cjs` | L’équipe d’un robot calculée d’après le barème de son service de robots (v1, banc d’essai, évolution 9) : 300 min par vol × 4 vols, 3 personnes ; 2 vols, 2 ; sans minutes au barème ou à effectif fixe, l’effectif saisi ; au moins le minimum, sans arrêt annoncé ; la ligne à la même durée ; sans vol, 0 personne, renforts actifs compris ; sa compagnie qui ne vole pas ; la journée part de l’effectif saisi ; le récap en heures par vol ; le barème repris du service dont il dépend ne compte pas ; hors d’un service de robots, seulement sur demande, et sinon le résultat d’avant ; journées enregistrées inchangées |
| `tests/commandes-sans-vol-browser.cjs` | La même chose dans la page : la journée se calcule, l’information et l’avertissement parmi les points à regarder, une commande mal écrite refuse la journée |
| `tests/journee.test.cjs` | Jouer une journée hors du navigateur : la sauvegarde relue et refusée comme par « Restaurer », les options et leurs bornes, les réglages forcés, les vols lus comme dans la page (CSV, classeur), mêmes entrées même journée, l’outil en ligne de commande |
| `tests/heures-sup.test.cjs` | Les heures supplémentaires de la v1 (banc d’essai) : 0 dans le poste, 40 min pour 40 min de débordement, le plafond coupe, ni mise à disposition ni appui, option désactivée = journée d’avant ; robot (la ligne continue), plonge par vol (le vol commencé seulement) et au débit (elle s’arrête à la fin de sa présence), handling avec et sans créneaux, effectif calculé inchangé, réglage validé, options du banc |
| `tests/handling-24h.test.cjs` | Le handling 24 h/24 de la v1 (banc d’essai) : une tournée charge A puis décharge B, pas de rechargement avant le déchargement, escale courte (un échange), compagnie sans escale (la règle des retours), un vol pas prêt ne bloque plus, VL et gros camions à part, échéance des commandes selon la tournée, sale à la plonge à la fin du vidage, chauffeur en heures sup ; la veille au soir, le long courrier, la validation, Excel, heure_eta |
| `tests/programme-date.test.cjs` | Le programme de vols daté (v1, banc d’essai, évolution 10) : la colonne date en CSV, en feuille unique et en Départs / Retours, ses formats, l’export en première colonne et la relecture à l’identique, les lignes non datées ou illisibles refusées avec leur numéro, le rapport de la période et les jours sans vol, l’outil d’une journée |
| `tests/periode.test.cjs` | Le calcul d’une période (v1, banc d’essai, évolution 10) : une période d’un jour = la journée d’aujourd’hui, chaque journée = l’outil d’une journée avec ce que la veille lui laisse, le sale non lavé et le stock propre au lendemain, « J+1 », le jour sans vol ; le bilan par jour de travail (le jour de chaque équipe, les jours incomplets, la somme des homme-minutes, les mesures, le prorata d’un lot de deux compagnies) ; pas à pas, déterminisme et temps de calcul ; une journée rejouée d’après son entrée, comme la page la montre |
| `tests/simuler-periode.test.cjs` | L’outil `outils/simuler-periode.cjs` : le JSON de la période (la période, le bilan, chaque journée), chaque journée rejouée seule par `simuler-journee` avec ses options, `--sans-detail`, le classeur daté, le déterminisme, les refus ; `--xlsx` écrit le classeur de la page |
| `tests/periode-handling24.test.cjs` | Une période avec un handling 24 h/24 (v1, banc d’essai, correction 11) : un départ de la veille dont le handling décharge l’avion ne revient pas en « J+1 » (numéros de vol qui changent, même numéro les deux jours) ; une compagnie sans escale ni ETA, ou hors de la liste du handling, garde « J+1 » ; le jour 2 = `simuler-journee` avec le sale du jour 1 ; sans handling 24 h/24, rien ne change |
| `tests/charge-periode.test.cjs` | La charge de chaque équipe et l’arrondi au service (v1, banc d’essai, évolution 11 a) : 2,3 + 1,4 ETP, 5 personnes, 4 au service, 1 de surplus ; un robot saisi à 6, sa ligne 210 min sur 420, 3 ETP ; les plonges ; 2,25 pour 3 personnes 6 h ; une mise à disposition ; l’encadrement à part ; les totaux et les moyennes ; le classeur ; les autres mesures du bilan inchangées (`tests/periode-bilan.attendu.json`, relevé avant ces champs sur les unités fictives) |
| `tests/reel.test.cjs` | Le réel et sa comparaison (v1, banc d’essai, évolution 11 b, `moteur/reel.js`) : le fichier « Réel par jour » (heures décimales ou HH:MM, en-têtes sans casse ni accents, une colonne « heures », le service devant le rôle), refusé entier s’il est mal formé, la ligne nommée ; ETP, écarts, erreurs, biais et corrélation connus ; bases par catégorie et par rôle ; une ligne de deux rôles, l’encadrement, les chauffeurs, les heures supp ; un jour incomplet écarté, les rôles sans ligne ; chaque anomalie écartée ou signalée avec sa raison, réintégrée ou écartée ; « hors » dans le total de l’unité ; la correspondance ; la sauvegarde sans heure ; le modèle CSV |
| `tests/calage-periode.test.cjs` | Le calage sur le réel (v1, banc d’essai, évolution 11 c, `moteur/calage-periode.js`) : réel = 0,8 × simulé, « × a » à 2 % près ; un réel constant, la constante ; un bruit sans lien avec le volume, refusé par le placebo ; un effet du jour de la semaine, « × a × jour », refusé s’il s’inverse d’un mois à l’autre ; a = 3, hors bornes ; un seul mois, des semaines seulement ; un a qui dérive, instable ; un candidat qui ne s’apprend pas sur une part ; Wilcoxon calculé à la main ; déterministe, 60 jours et 20 lignes en moins de 2 s ; le prévu calé et sa bande |
| `tests/calage-formes.test.cjs` | Le catalogue de formes du calage (v1, banc d’essai, évolution 17 a, `moteur/calage-formes.js`) : des heures fabriquées avec une graine en puissance, en logarithme, avec un plancher, avec un plafond — la bonne forme retenue, ses paramètres à 10 % près, sa formule en clair ; des heures constantes, la constante ; un bruit sans lien, rien de retenu ; vingt candidats sur du bruit pur, aucun retenu (le seuil du test divisé par le nombre de candidats) ; une forme plus riche retenue seulement si elle bat la plus simple de plus de 0,1 ETP ; les butées ; une seconde variable lue par une fiche ; une politique d’avant relue telle quelle, le même prévu ; les nouvelles formes gardées dans leurs bornes |
| `tests/calage-statut.test.cjs` | Le statut d’une ligne calée (v1, banc d’essai, évolution 17 b, `moteur/calage-statut.js`) : des heures qui suivent la charge avec des heures supp les jours chargés, « à la limite » ; des heures constantes sans heures supp, « en sur-effectif », la borne calculée à la main ; « indéterminé », le critère qui manque nommé ; sans colonne d’heures supp ; moins de cinq jours chargés, pas de borne ; la politique garde le statut et le rythme, sans aucune heure réelle ; le prévu et son besoin « au plus » |
| `tests/calage-sorties.test.cjs` | Une formule par service, dans les sorties (v1, évolution 17 c) : le nuage de points d’une ligne (`calage-nuage.js`), les colonnes ajoutées de la feuille Calage et de la feuille Période, les outils `caler-periode` et `simuler-periode` — sur l’unité fictive de `tests/calage-17-fictif.cjs` |
| `tests/calage-17-fictif.cjs` | L’unité fictive de l’évolution 17 : une cuisine dont les heures suivent le travail au barème en puissance (à la limite), une plonge à effectif fixe (en sur-effectif), un bureau hors simulation ; son programme daté et son réel fabriqué (évolution 32 : son chargement dans la page passe par « Ajouter des mois », dans les tests qui s’en servent) ; une variante qui a ses propres règles d’import (un statut exclu, un code exclu, une production fictive gardée : `sauvegardeAvecRegles`, retouche 50b.1) |
| `tests/calage-avant-17.cjs` | Le rapport d’un calage, la comparaison, la politique et le prévu sans ce que l’évolution 17 leur ajoute (candidats du catalogue, formule, choix, seuil corrigé ; statut, rythme des jours chargés, besoin « au plus », heures du jour), pour les comparer aux références figées avant elle |
| `tests/caler-periode.test.cjs` | L’outil `outils/caler-periode.cjs` (évolution 11) : la comparaison et le calage du module, avec ou sans `--sans-detail`, un réel en CSV ou en classeur, `--xlsx` (Lisez-moi, Réel, Comparaison, Calage), les erreurs (appel mal formé, réel refusé en nommant la ligne, période ou service inconnus) |
| `tests/sigma-unite.test.cjs` | La bande du total de l’unité (v1, banc d’essai, correction 16), sur trois lignes fictives : σ du total mesuré hors échantillon, plus large que √Σσ² quand les lignes dérivent ensemble, plus étroit quand elles se compensent ; la politique le garde, le prévu le prend et dit lequel ; une politique d’avant donne le prévu d’avant ; un σ du total invalide refusé ; le rapport d’avant en dehors des nouveaux champs ; la ligne de la page et des classeurs |
| `tests/politique-calage.test.cjs` | Se servir du calage (v1, banc d’essai, évolution 11 d) : la politique d’effectif gardée et relue, sans heure réelle, une sauvegarde forgée refusée ; le prévu calé d’un programme futur et sa bande, une ligne sans calage dans le total ; « × a × jour » sans date et le jour de travail d’une journée ; « Appliquer au barème » × 0,8 et « Annuler » à l’identique, le lavage et le handling refusés, une équipe d’appui, une annexe, l’ordre d’annulation ; après une nouvelle période, a = 1 à 2 % près ; une ligne dégradée ; la feuille Période et l’outil `simuler-periode`, avec et sans politique |
| `tests/rejeu-planning.test.cjs` | Le rejeu à effectif imposé (v1, banc d’essai, évolution 11 f) : le planning (noms sans casse ni accents, refus qui nomment la ligne) ; trois jours rejoués, effectifs et horaires imposés, une équipe absente qui ne travaille pas, une vacation qui passe minuit ; sans planning, rien ne change ; la comparaison du rejeu ; le calage du travail qui retrouve 1,3 à 4 % près ; les outils `--planning` et `--travail` |
| `tests/reel-absent.test.cjs` | Une cellule absente du réel n’est pas un zéro (v1, banc d’essai, correction 12) : un rôle sans ligne dix jours, ses jours hors de sa ligne ; une ligne à 0 h, un vrai zéro ; une ligne de deux rôles dont l’un manque, une cellule aux heures négatives, avec leur raison ; le total de l’unité qui saute et liste les jours où une ligne manque ; l’anomalie « rôle absent » en périodes ; le total aussi en validation par semaines ; la non-régression d’un réel complet (`tests/reel-complet.attendu.json`) |
| `tests/reel-vide.test.cjs` | Une case vide du réel n’est pas un zéro (v1, banc d’essai, correction 13) : des heures supp vides dix jours, hors des heures supp mais pas des ETP ; titulaires et intérim vides, le jour hors de la ligne (« heures vides ») ; l’intérim vide, les titulaires remplies : 0 ; un jour écarté, un double réintégré, le rejeu, un jour tout vide, le signal d’un mois à zéro ; la non-régression d’un réel complet ; le classeur dit « heures inconnues » (évolution 32 ; avant, « heures écartées ») |
| `tests/plusieurs-onglets.test.cjs` | Plusieurs onglets ne s’écrasent plus (v1, banc d’essai, correction 14) : le garde de `stockage.js` sur un stockage simulé ; les clés gardées (hors préférences d’affichage et tiroir de la v2) ; un seul onglet, les mêmes données champ par champ, plus la révision ; la même valeur réécrite sans révision ; deux onglets sans événement, B en retard n’écrit rien ; le retard relu à la révision ; tout effacer sans revenir à un numéro lu ; le signal d’un autre onglet ; un stockage plein ; l’évolution 53 : les événements du document d’avant, après une restauration ou une remise à zéro dans le même onglet, ne le mettent pas en retard, le premier réglage s’écrit ; un autre onglet ou un effacement ailleurs, tout de suite ; une donnée sans révision, au bout d’une seconde |
| `tests/stockage-tot.test.cjs` | La page ne touche pas son stockage trop tôt (v1, banc d’essai, correction 22 b), sans navigateur : dans `index.html` et `accueil.html`, aucun script en ligne ne touche le stockage, et le premier qui le fait est `theme-tot.js`, en tête, avant les feuilles de style ; `theme-tot.js` lit `document.cookie` puis le thème, et ne casse rien sans stockage ni sans témoins ; `secours.html` reste autonome, son script en ligne lit `document.cookie` avant le stockage ; le garde (`stockage.js`) aussi ; la règle vaut pour toute page de la version 1 |
| `tests/batterie.test.cjs` | La batterie dans un clone propre (correction 15) : sur un dépôt Git fictif, la copie sans les fichiers ignorés, les tests Node puis navigateur, un échec qui se voit et son journal, un commit joué dans un worktree retiré ensuite ; à plusieurs, les tests de la liste `SEULS` joués seuls, après les autres, jamais comptés comme rejoués, chacun dans une seule tranche (retouche 52.3 e) |
| `tests/indicateurs.test.cjs` | Les indicateurs de charge d’une journée (évolution 12 a) : une équipe de 2 et un lot de 600 homme-minutes, créneau par créneau (occupation 300 ÷ 420, consommé 600 ÷ 840, pic à 06:00) ; deux équipes qui se chevauchent ; un lot en file de 07:00 à 09:00 ; un robot et un tunnel de plonge ; une mise à disposition et une équipe d’appui sans objet ; le handling et un camion de trois vols ; une équipe à J−1 ; les renforts ; un robot dont la ligne s’arrête ; les heures sup ; une équipe sans personne ; la somme des « au travail » ; la non-régression ; les journées de référence |
| `tests/reponses.test.cjs` | Les cinq réponses d’une journée (v1, évolution 15 a, `moteur/reponses.js`), sur des journées fictives calculées à la main : un service en sous-effectif, un en sur-effectif, l’arrondi au service, le matin et l’après-midi ; un goulot « personnel », un « amont », une journée sans goulot, une équipe inoccupée qui ne dilue pas l’occupation ; un service qui finit après son horaire ; une journée sans retard (liste vide), un vol et une commande en retard avec leur cause, un vol pas chargé, un vol sans équipe ; deux essais comparés ; les seuils (défauts, enveloppe, refus nommé) ; l’outil `--reponses` ; le résultat et les indicateurs inchangés |
| `tests/seuils-alerte-browser.cjs` | Les seuils d’alerte dans la page (v1, évolution 15 a), sur l’unité fictive : les réponses de la page égales à celles du module, le réglage dans « Réglages de la simulation » gardé dans `ory-seuils-v1`, une valeur refusée en la nommant sans rien écrire, « Tout sauvegarder » et « Restaurer », une sauvegarde d’avant qui rend les défauts, une clé abîmée |
| `tests/synthese-vue.test.cjs` | La Synthèse sans navigateur (v1, évolution 15 b, `synthese-vue.js`) : les deux phrases en tête, « Les services » dans l’ordre du chemin (une ligne par service et jour, la file, la fin et les heures sup une fois par service), les tons seulement au-delà d’un seuil et jamais le rouge, la courbe (les créneaux de l’unité, un repère par départ, la bulle), les cartes (rien ne coince, rien en retard, l’essai seulement avec deux essais) ; la ligne des comptes de « Détails › Vols », handling partiel : « 2 sur 4 ; 12 vols sans handling », rien ne s’ajoute sinon (évolution 48 c) |
| `tests/synthese-questions-browser.cjs` | La Synthèse dans la page (v1, évolution 15 b), sur l’unité fictive, à 1 280 et 1 920 px : les phrases et les chiffres du tableau égaux à ceux du module, la page tient sur la largeur, la bulle de la courbe (souris, flèches), le clic sur une ligne qui ouvre ce service dans le planning, la carte de l’essai seulement avec deux essais, une journée sans retard sans couleur critique |
| `tests/comparer-vue.test.cjs` | « Comparer deux essais » rangé selon les cinq questions (v1, évolution 15 c, `comparer-vue.js`) : le scénario d’abord, puis personnes, goulot, fins et heures sup, retards ; chaque ligne de `comparaison.js` trouve sa place ; une seule écriture du temps (« 3 h 47 », jamais « 227 min » ; « 69 h » de travail, l’écart et le verdict lus sur les heures affichées) ; un nom de fichier qui contient « 90 min » reste tel quel |
| `tests/reponses-classeur.test.cjs` | La feuille « Réponses » du classeur de la journée (v1, évolution 15 e, `echanges-reponses.js`) : à la fin, les autres feuilles telles quelles ; les cinq réponses dans l’ordre du contrat, celles du module ; « Aucune exception », « Sans second essai » ; avec deux essais, ce que change le scénario ; de vraies heures Excel ; l’outil `simuler-journee --xlsx` écrit la même feuille |
| `tests/non-regression-15.test.cjs` / `tests/empreintes-resultats.cjs` | La non-régression de l’évolution 15 : le JSON de `simuler-journee` et de `simuler-periode`, et chaque feuille de leurs classeurs, ont les empreintes calculées sur le commit d’avant l’évolution (unité et vols fictifs) ; le classeur de la journée gagne la seule feuille « Réponses » |
| `tests/captures-resultats-browser.cjs` | Les captures de contrôle des résultats (v1, évolution 15 e), sur l’unité et les vols fictifs, en thème clair et sombre, à 1 280 et 1 920 px : la Synthèse avec et sans goulot, avec et sans retard ; Détails (Commandes, Vols) ; la Période ; chacune vérifiée, gardée hors du dépôt (`$ORY_CAPTURES`) |
| `tests/captures-correction-18-browser.cjs` | Les captures de contrôle de la correction 18 (v1), sur des données fictives, en thème clair et sombre, à 1 366 × 768 et 1 920 × 1 080 : la Synthèse (« rien ne coince » ; un goulot dû à une mise à disposition fermée ; le tableau avec « Personnes sans travail » et « Attente d’un arrivage ») et le planning des équipes de l’unité fictive de 15 services (replié, un service déplié, en plein écran) ; chaque capture vérifiée et gardée hors du dépôt (`$ORY_CAPTURES`) |
| `tests/evolution-17-non-regression.test.cjs` | La non-régression de l’évolution 17 : une sauvegarde d’avant se relit et donne le prévu d’avant ; le résultat d’une journée, ses indicateurs et le bilan d’une période ne dépendent pas de la politique gardée ; le classeur de la période d’avant, sans politique ou avec une politique d’avant |
| `tests/ordre-services.test.cjs` | L'ordre des services (v1, correction 17 b, `moteur/ordre-services.js`) : trois chemins fictifs qui se croisent, l'égalité (l'ordre du premier chemin), un service hors chemin en fin de liste, une case sans équipe, les boucles et les chemins mal formés ; le même ordre pour les lignes de la Synthèse, les groupes du planning et les colonnes de la Période ; sans chemin, l'ordre d'avant |
| `tests/ordre-services-browser.cjs` | L'ordre des services dans la page (v1, correction 17 b), sur l'unité fictive : la Synthèse, le planning des équipes et la page Période affichent l'ordre du module ; aucun service avant un service qui l'alimente ; les services hors chemin à la fin |
| `tests/reponses-arrivages.test.cjs` | Des attentes qui disent vrai (v1, correction 18 a), sur des journées fictives calculées à la main : des lots livrés ensemble (à l'ouverture, ou une heure après) n'attendent pas ; trois arrivages dont le deuxième attend 3 h ; une plonge par vol ; les personnes sans travail en trois moments, dont la somme est le temps sans travail des indicateurs ; une équipe arrivée avant l'ouverture d'une mise à disposition (nommée, avec son heure, jusque dans la cause du goulot) ; un dépassement de 10 min ne fait pas un goulot, un de 40 min en fait un ; deux services rangés par heures sup ; un vol en retard sans dépassement ; un besoin non mesuré hors du besoin ; cinq seuils, les mêmes clés et les mêmes défauts ; la non-régression du résultat et des indicateurs |
| `tests/periode-lisible-browser.cjs` | La page Période se lit sans chercher (v1, correction 17 d), sur l'unité fictive, à 1 280 px : la colonne « Unité » juste après le jour, visible sans faire défiler ; les champs « 7,5 h titulaire » et « 7 h intérim » montrent leur valeur entière, à la française (une valeur refusée est nommée) ; les jours incomplets expliqués une seule fois, en une phrase, le détail dépliable ; (correction 18 c) « Période simulée : … » une seule fois sur la page Période, dans sa carte — ni dans la bande du haut, ni en notification ; ailleurs, la bande la garde |
| `tests/reponses-vrai.test.cjs` | Des lignes qui disent vrai (v1, correction 17 c), sur des journées fictives calculées à la main : un service permanent et un d'appui (« fixe », pas d'écart, hors de « Il faut ») ; un handling à chauffeurs (les mêmes personnes dans Présents, Matin et Après-midi, une note sur ce qui n'est pas compté) ; un surplus sans couleur d'alerte et un manque avec ; les seuils par défaut (6 h, 3 personnes) et un réglage enregistré inchangé ; des lots qui attendent 2 h dans l'horaire (« rien ne coince ») ; un service qui dépasse le seuil et son horaire, ou fait partir une commande en retard (le goulot) ; deux essais (« fixe », pas « absent ») |
| `tests/reponses-jours.test.cjs` | Le jour de travail jusqu'au bout de la ligne (v1, correction 17 a), sur une journée fictive calculée à la main : un service avec une équipe la veille et une le jour des vols a deux lignes, chacune avec sa fin, sa fin d'horaire, son dépassement, ses heures sup, sa file et son attente ; la somme des lignes fait le service ; chaque ligne dit son jour ; le goulot dit le sien ; la feuille « Réponses » et « Comparer deux essais » aussi |
| `tests/reponses-fins.test.cjs` | La fin d'un service contre l'horaire de ses équipes du jour (v1, correction 18, retouches), sur des journées fictives calculées à la main : trois équipes, une absente, une qui dépasse — la fin d'horaire est celle des équipes qui travaillent ; l'équipe qui dépasse est nommée avec sa fin et son horaire (la ligne, la carte « Où ça coince », la feuille « Réponses ») ; un petit dépassement ; un service dont aucune équipe ne travaille ; une équipe d'appui ; le tableau à onze colonnes |
| `tests/synthese-largeur-browser.cjs` | Le tableau « Les services » à 1 366 × 768 (v1, correction 18, retouches), sur l'unité fictive (des retards ; une équipe qui dépasse ; des noms longs) et l'unité fictive de 15 services : onze colonnes à l'écran, ni le tableau ni la page ne défilent en largeur, 100 px de marge au moins ; l'équipe qui dépasse et les heures sup sous la fin |
| `tests/periode-unite.test.cjs` | La page Période sans navigateur (v1, évolution 15 d) : la colonne « Unité » égale à la somme des services, le pic et l'occupation de l'unité (`chargeDeLUnite`), la moyenne des personnes seule, un seul bloc dans un mois, les jours complets d'abord, une seule écriture du temps, la courbe (un point par jour, le réel) |
| `tests/calage-bases.test.cjs` | La correspondance propose 7,5 h / 7 h par ETP quand rien n'est réglé, sans l'enregistrer ; un réglage enregistré ne change pas ; le moteur garde ses 7 h (v1, évolution 15 d ; depuis l’évolution 32, par `reglagesDe` de `calage-page.js`) |
| `tests/calage-page.test.cjs` | Les mots de la page « Calage » (v1, évolution 32, seconde moitié), purs : les mois en mots, le nom proposé, les trois seuils d’un verdict et un verdict d’avant, l’état d’un calage, l’effectif prévu et l’état de chaque groupe, un mois passé, ce qu’un fichier apporte, un export de l’ERP reconnu, les rôles du relevé ; les points de « Contrôles », chacun avec son panneau |
| `tests/periode-page-browser.cjs` | La page Période dans la page (v1, évolution 15 d), sur l'unité fictive : la colonne Unité, la courbe (souris, flèches) et le réel importé, la première colonne collante et le défilement qui se voit à 760 px, les moyennes des personnes, un seul bloc dans un mois, les jours complets d'abord, aucune durée en minutes au-delà de 60, les bases de la correspondance |
| `tests/periode-entete-browser.cjs` | L’en-tête figé du tableau de « Période » (v1, correction 23 i), sur l’unité fictive et un programme daté fictif d’un mois, à 1 366 × 768 et 1 920 × 1 080 : le tableau défile dans son cadre, qui tient dans la zone de la page ; après un défilement du cadre, l’en-tête est toujours en haut du cadre, par-dessus les lignes, et la dernière ligne s’atteint ; après un défilement sur le côté, la première colonne et le coin restent en place ; la zone défile toujours pour ce qui suit, le cadre garde son défilement ; une période de trois jours ne défile pas ; la fenêtre ne défile jamais. |
| `tests/details-browser.cjs` | Moins de pages (v1, évolution 15 c), sur l’unité fictive : le menu des Résultats (« En direct » après la Synthèse, évolution 16 g) et les onglets de « Détails » dans l’ordre (au clavier, le focus reste dans les onglets), les anciens identifiants et « Aller à… », les compteurs égaux sur la Synthèse et dans « Détails », les exceptions d’abord, aucune durée en minutes au-delà de 60, pas d’alerte de stock sans seuil, « Bouchon » selon le sale du soir et le seuil d’attente, « À regarder » qui se tait |
| `tests/classeur-compresse.test.cjs` | Le classeur compressé (v1, banc d’essai, correction 16 c) : 60 journées fictives, relu identique feuille par feuille, au moins trois fois plus léger, le même fichier pour les mêmes données ; le chemin du navigateur (CompressionStream), et sans lui le classeur tel quel ; un classeur d’avant non compressé qui se relit ; les outils `simuler-periode` et `simuler-journee` qui écrivent compressé |
| `tests/indicateurs-definitions.test.cjs` | Trois définitions des indicateurs de charge (v1, banc d’essai, correction 16), sur des journées fictives : le disponible = personnes × (présence − pauses prises) + heures sup, une plonge en heures sup sous 100 %, une équipe qui n’atteint pas sa pause ; « en appui ou à disposition », les quatre catégories font les présents ; le débit en vols servis d’une équipe aux lots « @… », sans vol « sans objet » ; les renforts reçus et un lot coupé dans le consommé ; la non-régression sur les journées de référence |
| `tests/import-flights.test.cjs` | L’export « Flights » de Winrest lu tel quel (v1, banc d’essai, évolution 13 a, `moteur/import-flights.js`), sur des exports fictifs calculés à la main : chaque règle de 1 à 12 (les colonnes par leur en-tête, une livraison = un vol, la Guest qty comptée une fois, la table des Guest types, les statuts, ICAO et Flight No exclus, les codes compagnie, le vol_id et « -2 », le vol sans repas, les réserves fondues ou orphelines, les vols fictifs aux lignes annulées, le tri et les colonnes du CSV daté) ; le rapport d’import ; les points à vérifier ; aucun prix dans la sortie ; les refus qui nomment la colonne ou la ligne ; 50 000 lignes en moins de 10 s |
| `tests/import-flights-regles.test.cjs` | Les règles d’import Winrest gardées (v1, banc d’essai, évolution 13 b) : la clé `ory-import-winrest-v1` et son enveloppe (schéma, version, règles complètes) ; l’aller-retour à l’identique ; une enveloppe ou une règle invalide refusée, nommée ; la clé dans « Tout sauvegarder », retirée à la restauration si elle manque |
| `tests/import-flights-sauvegarde-browser.cjs` | Les règles d’import Winrest dans « Tout sauvegarder » et « Restaurer » : les défauts sans clé, l’enveloppe enregistrée, une règle invalide ou inconnue qui refuse la sauvegarde entière sans rien remplacer, la restauration à l’identique, une sauvegarde d’avant qui rend les défauts, une clé abîmée lue comme les défauts |
| `tests/import-flights-browser.cjs` | L’export Winrest dans la page (v1, banc d’essai, évolution 13 c), sur un export fictif : l’export importé par « Importer des vols » (un seul bouton depuis l’évolution 19 e), le programme daté chargé, le rapport (une ligne et « Voir le rapport » sous l’import, puis son panneau à côté depuis la retouche 45b.1 : les totaux, les listes sans repli, le texte piégé qui reste du texte, aucun prix), le classeur du rapport compressé, les règles d’import (exclusion, code compagnie, vol fictif, Guest type, refus sous le champ), le réimport et sa question, les refus, 50 000 lignes en moins de 10 s, les couleurs en clair et en sombre |
| `tests/import-flights-classeur.test.cjs` | Le classeur du rapport d’import Winrest (évolution 13 c, `echanges-import-flights.js`) : les totaux de la page et du Lisez-moi, une feuille par liste, de vraies dates Excel, aucun prix, un rapport vide |
| `tests/importer-flights.test.cjs` | L’outil `outils/importer-flights.cjs` (évolution 13 d), sur un export fictif tiré de l’unité fictive des tests : le CSV daté du module avec les règles de la sauvegarde, `simuler-periode` qui le lit tel quel, les défauts sans sauvegarde ou avec une sauvegarde d’avant, `--rapport` et `--xlsx` (compressé), aucun prix, les refus (appel, option sans valeur ou répétée, sortie qui écraserait l’export ou la sauvegarde, colonne manquante, règle forgée, fichier trop gros, rien de gardé) |
| `tests/indicateurs-periode.test.cjs` | Les indicateurs de charge sur une période (évolution 12 b) : une équipe à J−1 au jour des vols − 1, un jour de travail qui réunit J−1 et J ; par équipe et par jour de travail ; un jour incomplet hors des moyennes, la somme sur la période égale à celle des jours, le plus haut pic ; sans indicateurs dans les extraits, le bilan d’avant champ par champ ; le débit du handling sur la période, une mise à disposition sans objet ; deux mois, une période vide ; 60 journées de 50 vols en moins de 2 s |
| `tests/charge-browser.cjs` | La vue « Charge » de la page Planning (v1, évolution 12 c), sur une unité et des vols fictifs : la courbe de chaque service sur sa ligne du planning, sur l’échelle de ses barres (évolution 14 c, correction 18 b : un trait par lot, plus de barres de file), le tableau dessous ; les indicateurs de la page égaux à ceux de l’outil ; une courbe par service et son pic (la cuisine à J−1, la veille) ; le tableau des équipes et ses « sans objet » ; la bulle d’un créneau ; les couleurs en clair et en sombre ; un nom piégé qui reste du texte ; la page Période (pic au travail, occupation, totaux et moyennes) et le clic qui ouvre la page Planning ; le tableau des équipes replié par défaut et le choix gardé (correction 16 d) |
| `tests/charge-export.test.cjs` | Les indicateurs de charge dans les classeurs et le JSON des outils (v1, évolution 12 d), sur une unité et des vols fictifs : le classeur de la journée (Charge, une ligne par équipe ; la veille datée ; « sans objet » vide et dit), la feuille Créneaux (sommes, horloge du jour de travail, pas de ligne vide), relu par `tableur.js` et déterministe ; la période (deux feuilles après Équipes, les autres inchangées ; sans indicateurs, le classeur d’avant) ; `simuler-journee` et `simuler-periode`, leur JSON et `--xlsx` |
| `tests/vacations-longues.test.cjs` | Les vacations longues (v1, banc d’essai, évolution 11 e) : une présence au contrat sur l’encadrement d’un service et sur une équipe, les heures sup d’office (2 personnes 10 h pour 7 h 30 : 5 h par jour) ; l’ancienne forme de l’encadrement lue et inchangée ; la comparaison au réel qui les ajoute ; la non-régression ; le classeur de la période avec et sans |
| `tests/periode-export.test.cjs` | Le classeur d’une période (v1, banc d’essai, évolution 10) : les huit feuilles et leurs colonnes, le Lisez-moi, de vraies dates Excel (la veille comprise), les lignes du bilan et de chaque journée, la charge et l’arrondi au service (évolution 11 a), relu par `tableur.js`, filtres et volets figés, déterministe ; deux mois fictifs écrits en quelques secondes |
| `tests/handling-vagues.test.cjs` | Le handling 24 h/24 par vagues (v1, banc d’essai, évolution 8) : le véhicule selon l’heure de départ (la journée, les chauffeurs et le plan de chaque véhicule) ; plusieurs vols par tournée (6 départs en 2 tournées de camion, 9 en une tournée de VL, un vol qui ne tiendrait pas dans une autre, une vague qui attend un vol pas prêt, pas de vague plus chère en minutes-chauffeur, le quai par vol, l’échange avion par avion), dans la journée et dans le plan des chauffeurs (la borne basse sous le résultat, le déterminisme et le temps de calcul) ; l’échange sur le même avion par compagnie (aucune tournée de déchargement à part) ; les durées en VL ; la validation, Excel, les options du banc |
| `tests/chauffeurs-calcules.test.cjs` | Les chauffeurs calculés au plus juste (v1, banc d’essai) : des tournées qui ne se chevauchent pas demandent un chauffeur, deux long courrier simultanés quatre, l’enchaînement baisse le besoin, aucun vol en retard faute de chauffeur, la borne basse sous le résultat, la flotte respectée, le mode « saisis » inchangé ; pauses, heures fixes, sortie, selon la préparation, déterminisme et temps de calcul, validation, Excel, options du banc |
| `tests/spml-cabines.test.cjs` | Les SPML par cabine (v1, banc d’essai) : un vol qui n’a que des SPML éco n’entre pas dans la commande SPML d’un service réglé sur BC et PC, mais dans celle d’un service sans réglage ; un import sans les nouvelles colonnes ne change rien ; somme, détail incomplet, effectif calculé, validation, options du banc, Excel |
| `tests/spml-cabines-browser.cjs` | Les SPML par cabine dans la page : l’import du détail, le réglage par service (Réglages de la simulation), « Tout sauvegarder » |
| `tests/plonge-nuit.test.cjs` | La plonge qui ne vient que s’il reste du sale (v1, banc d’essai) : sous le seuil, fermée et sans personne ; au-dessus, ouverte, elle lave ; un shift après minuit compte le jour où il commence ; le sale de la veille lavé (liste ou nombre) ; l’heure de la mesure, deux équipes conditionnelles, au débit, l’enchaînement des jours ; déterminisme, validation, options du banc, Excel |
| `tests/plonge-nuit-browser.cjs` | La plonge conditionnelle dans la page : la case, l’heure et le seuil dans la fiche de la plonge, son bilan du jour, le sale de la veille (Réglages de la simulation), « Tout sauvegarder » |
| `tests/ordre-souple.test.cjs` | L’ordre souple (v1, banc d’essai) : lot 1 pas prêt, lot 2 prêt, le lot 2 d’abord ; la priorité de la liste entre lots prêts ; les commandes réunies par « + » ; aucun lot prêt, le premier qui le devient ; désactivé, la même journée ; la règle d’une équipe ; avec les heures sup ; déterminisme, validation, options du banc, Excel |
| `tests/ordre-souple-browser.cjs` | L’ordre souple dans la page : la case des Réglages de la simulation, l’ordre des lots dans la fiche d’une équipe, le rechargement, « Tout sauvegarder » |
| `tests/mise-a-disposition-servie.test.cjs` | Une mise à disposition fermée ne bloque pas une équipe déjà servie (v1, banc d’essai) : un robot qui enchaîne après la fermeture du magasin ne l’attend plus ; une équipe qui commence avant l’ouverture l’attend pour son premier lot, et seulement lui ; une journée magasin ouvert ne change pas |
| `tests/heures-sup-personnes.test.cjs` | Les heures sup en minutes × personnes (v1, banc d’essai) : une équipe à la main, heures sup × personnes ; une plonge par vol n’en fait plus (évolution 18) — un ou deux tunnels en cours à la fin de sa présence, un tunnel à vitesse 2, sans liste de tunnels : 0, le vol s’arrête avec sa durée restante ; sans l’option, 0 ; le récap des cases |
| `tests/heures-sup-personnes-browser.cjs` | « Détails » : une plonge par vol ne fait plus d’heures sup ; le vol en cours s’arrête, avec sa durée restante |
| `tests/heures-sup-sans-attente.test.cjs` | En heures sup, on ne paie personne à attendre (v1, banc d’essai) : un dernier lot prêt 2 h après la présence est hors poste, sans heure sup ; un lot commencé finit en heures sup ; un lot prêt à la fin de la présence est fait, puis l’équipe part au premier lot pas prêt ; le robot ; le renfort en heures sup ; sans l’option, comme avant |
| `tests/plonge-heures-sup.test.cjs` | La plonge à la fin de sa présence (v1, banc d’essai) : sans équipe pour le reprendre, elle arrête le vol dans son tunnel et ne commence pas celui qui attend (il va à la nuit, ou au sale de fin de journée) ; une nuit ne commence aucun vol après la fin de sa présence ; le retard compte le vol arrêté et ce que l’après-midi n’a pas commencé ; l’option des heures sup n’y change rien ; déterminisme |
| `tests/plonge-relais.test.cjs` | Le relais à la plonge par vol (v1, banc d’essai, évolution 18 a), sur des journées fictives calculées à la main : deux équipes qui se chevauchent, un seul lot et deux parts, sans heures sup, le vol propre à la même heure ; deux équipes qui ne se touchent pas (la reprise à l’arrivée, correction 19) ; une seule équipe ; un tunnel d’un autre nom ; trois équipes dont une nuit sous condition ; la condition sur le retard ; deux jours (la durée restante) ; la période ; les indicateurs de charge ; les non-régressions ; le déterminisme |
| `tests/robot-relais.test.cjs` | Le relais sur la ligne du robot (v1, banc d’essai, évolution 21 a), sur des journées fictives calculées à la main : la première équipe, ses commandes finies, avance les vols de la suivante dans l’ordre des départs ; une seule commande, avec ses parts ; aucun vol fait deux fois, aucun oublié ; la ligne tourne le même temps, la suivante finit plus tôt ; la pause due pendant un vol avancé se prend à sa fin, pour sa durée entière ; un vol qui ne tient pas avant la fin de la présence n’est pas commencé (aucune heure sup) ; la suivante arrive pendant un vol avancé ; sous son minimum, rien n’est avancé ; l’amont pas prêt (ordre strict, ordre souple) ; le matériel qui manque ; le plus petit temps par vol d’abord ; trois équipes ; le même jour de travail, l’équipe sous condition absente ; les renforts ; les non-régressions, champ par champ (sans temps libre, seule sur sa ligne, en « ligne propre », sans robot) |
| `tests/robot-relais-resultats.test.cjs` | Le relais du robot dans les résultats (v1, évolution 21 c), sur l’unité fictive de `tests/robot-relais-fictif.cjs` : les indicateurs de charge lisent les parts (au travail, plateaux finis sans double compte, file, l’avance de chaque équipe) ; la fin d’une équipe est la fin de sa dernière part ; « Où ça coince » ne cite plus le robot quand le relais suffit, et le cite quand il ne suffit pas ; le planning (les deux parts, le repère, les mots) ; la vue en direct (la ligne tourne avec l’équipe qui avance) ; les feuilles « Réponses » et « Charge » ; sans relais, aucun champ ni colonne de plus |
| `tests/robot-relais-browser.cjs` | Le relais du robot dans les pages (v1, évolution 21 c), sur la même unité fictive : la commande en relais sur les deux lignes du planning, avec son repère et ses mots au survol ; la Synthèse dit qui avance et combien de vols ; « Où ça coince » ne cite plus le robot quand le relais suffit à tenir les deux postes, et le cite encore quand il ne suffit pas ; le récapitulatif des équipes (« avance n vols de … », « n vols déjà faits par … ») |
| `tests/robot-plafond.test.cjs` | L’effectif calculé d’un robot ne dépasse pas ses postes de travail (v1, banc d’essai, évolution 21 b), sur une journée fictive calculée à la main : le calcul au-dessus du maximum donne le maximum, sans changer la durée de la ligne ; sous le maximum, le calcul d’avant ; sans maximum, le résultat d’avant, champ par champ ; un maximum sous le minimum ne s’applique pas (le minimum l’emporte, un avis « à corriger » le dit) ; le robot saisi et les équipes à la main ne changent pas ; le besoin, les indicateurs de charge et les réponses lisent l’effectif plafonné ; la sauvegarde, la restauration, l’export et l’import Excel |
| `tests/robot-plafond-browser.cjs` | Les postes de travail dans la fiche d’une équipe de robot (v1, évolution 21 b), sur les données de démonstration : le champ toujours visible, à côté du minimum, avec ses deux effets (« au plus, renforts compris ») ; pas de champ pour une équipe à la main sans les renforts ; un maximum sous le minimum refusé sous le champ ; l’effectif calculé plafonné, et la fiche le dit ; le minimum ne passe pas au-dessus ; vidé, le calcul d’avant |
| `tests/chaine-manuelle.test.cjs` | Le calcul de la chaîne manuelle (v1, évolution 42), sur des journées fictives : au minimum de 1, sans postes de travail, la journée de la même équipe qui prépare, à l’octet près (petits cas, renforts, étape d’avant faite d’un bloc, unité fictive et grande unité fictive par les outils) ; sans la marque, ni minimum ni postes ne bornent une équipe à la main ; l’effectif calculé entre le minimum et les postes, une journée plus longue, des postes sous le minimum (l’avis du robot) ; les renforts s’arrêtent aux postes ; sous son minimum, la chaîne ne tourne pas (l’avis « à corriger », ses commandes pas finies), une pause ne l’arrête pas ; des renforts la font tourner (évolution 45 b) ; un minimum sous 1 ne joue pas, l’avis le dit (évolution 45 a) ; sans minimum, l’avis et le calcul ; la validation garde la marque |
| `tests/chaine-renforts.test.cjs` | Les renforts dans le minimum d’une chaîne manuelle (v1, évolution 45 b), sur l’unité fictive (« Montage EST », 3 personnes, minimum 4) : sans renfort, arrêtée, le point ; avec, elle tourne de 10:00 à 10:30, s’arrête au départ des renforts du Robot, reprend à 10:57 avec un renfort du Montage ; « Qui peut aider qui » décide qui l’aide ; avec 2, 3 ou 4 postes de travail, les renforts s’arrêtent aux postes ; une chaîne qui atteint son minimum seule ne change pas, à l’octet |
| `tests/chaine-manuelle-classeur.test.cjs` | Le classeur des équipes et la chaîne manuelle (v1, évolution 42) : exporté puis relu, la même équipe ; sans minimum, relue à saisir ; les écritures à la main ; un minimum faux refuse le fichier ; sans chaîne, le classeur et sa lecture d’avant ; le module commun seul (le code d’avant) refuse « chaîne manuelle » |
| `tests/chaine-manuelle-sauvegarde.test.cjs` | La sauvegarde et la chaîne manuelle (v1, évolution 42) : une sauvegarde d’avant se lit comme avant ; une sauvegarde d’après garde la marque et le minimum ; la version 2 la lit sans erreur, en équipe qui prépare, avec la même journée, et la perd en réenregistrant ; une sauvegarde au minimum 0 s’ouvre sans erreur, la chaîne « à compléter », rien n’est écrit à sa place (évolution 45 a) |
| `tests/chaine-manuelle-browser.cjs` | La chaîne manuelle dans la page (v1, évolution 42), sur l’unité fictive : le genre dans le choix, ses deux bornes, « à saisir », leurs aides ; le point de « Contrôles » et son bouton ; les refus (0 et un nombre négatif, évolution 45 a) ; à l’arrêt sous son minimum ; ↶, ↷, Ctrl+Z et Ctrl+Shift+Z ; le classeur exporté puis relu ; une chaîne aidée par ses renforts dans le Planning, ses postes et son minimum défaits par Ctrl+Z et ↶ (évolution 45 b) |
| `tests/captures-evolution-21-browser.cjs` | Les captures de contrôle de l’évolution 21 (v1, partie d), sur l’unité fictive de `tests/robot-relais-fictif.cjs`, en thème clair et sombre, à 1 366 × 768 et 1 920 × 1 080 : le planning des équipes avec un relais de robot (la commande sur les deux lignes, le repère à la jointure, la légende), puis avec l’infobulle de la part reprise ; la Synthèse d’une journée où le relais ne suffit pas (la ligne du service du robot, la carte « Où ça coince ») ; seize captures vérifiées (taille, contenu, page qui tient sur la largeur), gardées hors du dépôt (`ORY_CAPTURES`) |
| `tests/sans-chargement.test.cjs` | Une compagnie sans chargement par camion (v1, évolution 21 e), sur une journée fictive : la compagnie qu’aucun handling ne charge lève l’avis, choisie « sans chargement » elle ne le lève plus ; le résultat est le même avec et sans le choix, à l’avis près ; la liste, vide par défaut, se garde avec les réglages (sauvegarde, restauration) ; une compagnie qu’un handling charge en sort d’elle-même ; la journée jouée depuis la sauvegarde lit la liste ; le panneau des Problèmes : le même avis, avec le bouton « C’est voulu » pour sa compagnie, échappée ; la liste mise au propre (un code à tiret, un code long, plusieurs handlings, un handling qui charge tout, aucun handling) |
| `tests/sans-chargement-browser.cjs` | Une compagnie sans chargement, dans la page (v1, évolution 21 e), sur l’unité fictive : l’avis et son bouton « C’est voulu » ; l’avis disparaît, le résultat de la journée ne change pas, le panneau reste ouvert et garde le clavier ; la liste dans la fiche du handling, qui se défait (l’avis revient) ; annuler, rétablir, recharger ; une compagnie qu’un handling charge sort de la liste |
| `tests/handling-sans-chargement-browser.cjs` | Le tableau par compagnie du handling sans les compagnies « sans chargement » (v1, correction 23 f), sur l’unité fictive : sans compagnie dans la liste, une ligne par compagnie, comme avant ; déclarer une compagnie sans chargement retire sa ligne, la laisse dans la liste au-dessus, et ne change pas la sauvegarde en dehors de la liste (ses durées et son courrier y restent) ; aucun calcul ne change ; l’en retirer rend la ligne et ses valeurs ; deux compagnies, deux lignes de moins ; « Annuler » |
| `tests/plonge-reprise.test.cjs` | La reprise à l’arrivée, à la plonge par vol (v1, banc d’essai, correction 19 a et sa retouche), sur des journées fictives calculées à la main : la nuit arrive une heure après le départ de l’après-midi et reprend d’abord le vol arrêté, pour sa durée restante ; la même journée sans nuit ; une équipe à un tunnel reprend un lavage arrêté sur un tunnel d’un autre nom ; deux lavages arrêtés et un seul tunnel, l’un après l’autre dans l’ordre des arrêts ; un tunnel pris, une équipe déjà là ; deux vols arrêtés repris dans l’ordre de leur arrêt ; la somme du travail des parts ; un tunnel plus rapide, une pause, une reprise trop courte ; une nuit sous condition qui s’ouvre lave ce qui l’a fait venir, sur sa machine ou sur une autre ; des chaînes (relais, arrêt, reprise, relais ; deux reprises) ; qui reprend, une équipe de J+1 ; entre deux tunnels, celui où la reprise finit le plus tôt, quel que soit l’ordre de saisie ; avec un handling 24 h/24, la reprise à l’arrivée de l’équipe ; l’heure de la reprise dans le planning ; les non-régressions ; le déterminisme |
| `tests/site-genere.test.cjs` | Le site de la vue en direct, généré par des règles (v1, évolution 16 a), sur des unités fictives : les parts par défaut (1/5, 1/5, 1/5, 2/5) et des parts réglées ; la somme des surfaces égale le site, les zones remplissent les deux bandes ; un service sans atelier n’a pas de zone ; la préparation et le montage dans la zone FOOD ; les lignes robotisées (aucune, une par service robot), dans la zone FOOD ; le nombre de tunnels de la plonge, ceux d’un quai qui lave ; quatre lignes, quatre et six tunnels dans leur zone, sans recouvrement ; une part réglée minuscule ou énorme ; des équipes à cheval sur minuit, à J−1 et J+1 ; une unité à un seul service ; 300 unités tirées d’une graine fixe (toutes les règles) ; le magasin, la pause, l’ordre du chemin ; la place des ateliers ; deux générations identiques ; la part gardée dans la sauvegarde, une sauvegarde d’avant aux défauts |
| `tests/direct-face.test.cjs` | La vue d’ouverture d’un site disposé (v1, correction 21 b, évolution 21 f), sans navigateur : l’angle d’ouverture — l’inclinaison de la maquette et un cap de 25° (entre 20° et 30°, du côté de la maquette) pour un site disposé, celui de la maquette sinon ; à cet angle, les colonnes vont de gauche à droite dans l’ordre où on les a rangées, les rangées du bas sont sous les colonnes, la scène tient entière, les volumes montrent une face latérale (aucune au cap 0) ; sans disposition, la caméra d’avant, champ par champ ; tourner, incliner et « Cadrer » partent de cet angle. |
| `tests/direct-cadrage.test.cjs` | Le cadrage d’un site disposé (v1, évolution 21 f), sans navigateur : les parties libres d’une toile (sous la barre de la caméra rien ; à côté de la légende dépliée, ou au-dessus d’elle) ; le site cadré au centre de la partie libre où il est le plus grand, ni sous la légende ni sous la barre, ses marges haute et basse égales ; la légende repliée : seule la barre compte ; sans rien qui recouvre, le cadrage d’avant, champ par champ ; une toile trop petite pour ses commandes ; changer de bandes ne déplace rien à l’écran. |
| `tests/direct-camera.test.cjs` | La caméra de la vue en direct (v1, évolution 16 b), sans navigateur : la projection de la maquette (isométrique) et à plusieurs angles, son inverse au sol ; sans fuite de perspective ; les bornes (360°, de 25° à 80°) ; glisser, zoomer autour du pointeur, tourner ; « Tout voir » à 24 px des bords à tout angle, à 1 280 et 1 920 px ; l’ordre de dessin du fond vers l’avant ; les boîtes longues en tronçons ; les murs du fond à tout angle ; d’un angle à l’autre par le plus court ; les étiquettes à leur taille, sans recouvrement |
| `tests/direct-scene.test.cjs` | La scène de la vue en direct et ce qu’elle lit de la journée (v1, évolution 16 b), sans navigateur, sur l’unité fictive : des personnes entières par état, celles des créneaux des indicateurs, équipe par équipe et à chaque créneau ; les lots qui attendent devant un service, ceux des séjours en stock ; le décor (sols, murs bas sauf du côté du couloir, machines des réglages) ; les murs du fond seulement ; les étiquettes (« n au travail / n présents », « n lots à faire ») ; à « Tout voir », aucune étiquette n’en recouvre une autre, à 1 280 et 1 920 px, à quatre angles |
| `tests/direct-ilots.test.cjs` | Les ateliers et les personnes de la vue en direct (v1, évolution 16 c), sans navigateur, sur l’unité fictive : un îlot par atelier réglé, dans la zone de son service ; un atelier ajouté ou retiré ; à chaque créneau de la journée, les personnages de chaque atelier égaux à ses présents aux indicateurs, état par état ; la couleur de l’état, la pause dans l’aire de pause, l’arrivée et le départ en chemin ; une équipe d’appui, une mise à disposition ; une équipe en heures sup après son horaire ; le poste de travail (cinq choix ; trois tables pour cinq personnes, aucune aux trolleys) ; les défauts par type et par service ; le réglage gardé, une sauvegarde d’avant aux défauts ; le poste ne change ni le résultat ni les indicateurs ; des îlots qui se resserrent sans sortir de leur zone |
| `tests/direct-ateliers-browser.cjs` | Les ateliers et les personnes dans la page (v1, évolution 16 c) : un îlot par atelier réglé ; à six heures de la journée, les personnages égaux aux présents des indicateurs, à leur couleur ; la pause dans l’aire de pause ; la légende et la phrase sous elle ; le poste de travail réglé dans la fiche de l’équipe, gardé, sans effet sur la journée ; un atelier ajouté, un îlot de plus ; les noms au zoom ; « Tout sauvegarder » et « Restaurer », une sauvegarde d’avant aux défauts ; la version 2 sans rien de cela |
| `tests/direct-circulation.test.cjs` | Ce qui circule dans la vue en direct (v1, évolution 16 d), sans navigateur, sur l’unité fictive : un chariot par tranche de repas, un au moins par lot, la tranche doublée au-delà de 500 chariots ; une couleur par nature ; à chaque heure de la journée, les chariots en file devant un service égaux aux stocks du résultat, dans sa zone ; la file en rangs depuis le couloir, qui s’étale puis s’entasse ; un lot en cours dans l’îlot de son atelier (au bout d’une table, sur son trolley) ; le convoi de deux minutes et son pousseur ; un véhicule pendant son trajet et seulement là, du quai à l’avion de son vol, camion ou véhicule léger ; un avion par vol, sa place, son décollage ; un vol chargé en retard au critique, avec son retard ; une unité sans handling ; les retours sales, le tunnel qui lave et lui seul, le relais, l’arrêt marqué « arrêté », le reste du soir ; la cadence de la ligne robotisée ; rien ne circule quand rien n’attend ; la lecture ne touche à rien. |
| `tests/direct-circulation-browser.cjs` | Ce qui circule, dans la page (v1, évolution 16 d) : la légende (depuis la retouche 52.2, « à la couleur de sa compagnie » ; « un chariot = 50 repas ») aux couleurs de la scène ; à sept heures de la journée, les chariots en file égaux aux stocks du résultat, les lots en cours dans l’îlot de leur atelier, un véhicule par tournée en route ; l’étiquette d’un vol chargé en retard teintée de critique, avec son retard ; « Tout voir » avec l’aire des avions ; seul le tunnel qui lave est éclairé ; la cadence de la ligne robotisée ; la lecture et la pause ; le thème sombre ; rien à plat ni en version 2. |
| `tests/direct-lire.test.cjs` | Lire la vue en direct (v1, évolution 16 e), sans navigateur, sur l’unité fictive : `quand` du module des réponses égal à ce que ses goulots et ses lignes résument, sans changer ses réponses ; les moments où un goulot coince (autour de ses lots en retard ; après la fin d’horaire de l’équipe qui dépasse) et sa phrase, celle de la Synthèse ; la teinte critique dans ces moments et seulement là ; l’avertissement pour un arrivage au-delà du seuil réglé, et pour des personnes après leur horaire ; « Point suivant » et l’heure d’ouverture ; la barre du temps (les personnes au travail, les arrivages en attente, les départs, les jours, sa géométrie) ; le détail d’un service ; le vol suivi ; le panneau en liste de boutons, tout texte de l’unité échappé ; les étiquettes des zones vides, la phrase repliée ; un service choisi sans équipe : le panneau le dit et propose d’en ajouter une. |
| `tests/direct-lire-browser.cjs` | Lire et agir, dans la page (v1, évolution 16 e) : l’ouverture au début du premier goulot ; sa zone critique (la couleur lue dans le canvas), son contour qui pulse, son étiquette ; le panneau en liste de boutons ; « Point suivant » jusqu’au début du goulot, puis de point en point ; le clic sur un service ouvre son détail, au clavier et panneau replié aussi ; le clic sur un avion ou un chariot suit son vol (ses lots nets, le reste pâli : depuis la retouche 52.2, un chariot qu’aucune personne ne couvre, lu là où il porte sa couleur), Échap annule ; la barre d’espace ; les flèches sur la barre du temps ; un goulot qui dépasse son horaire ; sans animation ; rien à plat ni en version 2. |
| `tests/direct-questions.test.cjs` | Les cinq réponses à côté de la scène (v1, évolution 16 f), sans navigateur, sur l’unité fictive : les cinq questions dans l’ordre ; à huit heures de la journée, les personnes par service et par état égales à celles des indicateurs, l’unité leur somme ; ce qui coince à cette heure (les goulots du moment, leur phrase) et sur la journée (la carte de la Synthèse) ; la fin, l’horaire et les heures sup de chaque ligne du module ; les exceptions et leur cause ; le choix « Référence / Essai » ; dans le panneau, les cinq réponses ou le détail du service ; tout texte de l’unité échappé. |
| `tests/direct-questions-browser.cjs` | Les cinq réponses, dans la page (v1, évolution 16 f) : à six heures de la journée, les chiffres du panneau égaux à ceux du module ; le nom d’un service ouvre son détail ; avec deux essais retenus, « Référence » et « Essai » rejouent l’un ou l’autre à la même heure (ses ateliers, ses personnes, ses réponses), en lecture aussi ; la scène dit quelle journée elle rejoue ; les essais effacés, la journée en cours ; sur un écran étroit, le panneau sous la scène ; rien à plat ni en version 2. |
| `tests/direct-cumul-browser.cjs` | Les chiffres cumulés dans « En ce moment » (v1, correction 23 h), sur l’unité fictive et ses vols fictifs, à 1 366 × 768 : la ligne est en tête du panneau, en 13 px au moins ; à douze heures de la journée rejouée, elle dit ce que calcule le module et ce que dit la bande de la vue à plat, mot pour mot — les commandes prêtes jusqu’ici sur le total (dont en retard), les commandes en retard à cette heure, les services au travail et ceux qui attendent le service d’avant ; elle reste en tête avec le détail d’un service et suit l’heure ; la fenêtre ne défile pas. |
| `tests/direct-portable-browser.cjs` | La vue en direct sur un portable (v1, évolution 16, retouches), sur l’unité fictive de 15 services, à 1 366 × 768 et 1 920 × 1 080 : à l’ouverture, après « Tout voir » et après un changement de taille, ce qu’on cadre (le bâtiment et les avions présents) remplit la toile (sa marge, 5 % au plus, du côté qui le limite ; les parts de la toile sont affichées) ; à 1 366 × 768 la toile fait au moins 560 px de haut et le bâtiment en occupe au moins 70 % de la largeur ou de la hauteur ; le titre et « En relief / À plat » sur une ligne, la légende dans un coin de la toile, repliable ; « Plein écran » puis Échap (évolution 19, retouche) ; « En ce moment » replié sous 1 500 px, ouvert par son bouton, le choix retenu après un rechargement ; les étiquettes, le nom seul sauf le goulot, moins de 15 % de la toile ; les chiffres au survol et sur le service choisi ; les vols étiquetés à chaque heure (chargés ou dans l’heure, six au plus), un autre au survol ; la somme des trois colonnes des personnes égale aux présents à trois heures, dont une où des chauffeurs sont en route ; le détail du service avec les mêmes mots. Six captures de contrôle, hors du dépôt (`ORY_CAPTURES`) Depuis la correction 21 (d), la légende y est repliée à l’ouverture à 1 366 × 768 (dépliée d’un clic), dépliée à 1 920 × 1 080. |
| `tests/captures-direct-browser.cjs` | Les captures de contrôle de la vue en direct (v1, évolution 16 g), sur l’unité et les vols fictifs, en thème clair et sombre, à 1 280 et 1 920 px : à l’ouverture, pendant un goulot (cadré sur son service, son détail dans le panneau), en suivant un vol chargé en retard, sous deux autres angles (au pic de travail ; pendant une tournée du handling) — la scène entière à 24 px des bords, aucune étiquette sur une autre, les traits des étiquettes tracés avant tous les cartouches (aucun ne barre une étiquette). Et la non-régression dans la page : le résultat, les indicateurs, les réponses et l’export de la journée identiques, octet pour octet, avant et après ; « À plat » montre les mêmes personnes au travail, à la même heure. Gardées hors du dépôt : `ORY_CAPTURES=dossier node tests/captures-direct-browser.cjs`, sinon un dossier temporaire, dit à la fin ; retouche 49.1 (i) : l’attente des deux images où se lit l’ordre des tracés est bornée — chaque image est demandée, puis attendue 5 s au plus, et l’échec dit laquelle manque et l’état de la vue ; une scène au repos (la journée en pause, aucun goulot dont le contour pulse) ne bloque plus le test |
| `tests/direct-dessin.test.cjs` | Le dessin d’une étiquette de la vue en direct (v1, évolution 16 g), sans navigateur : son trait et son cartouche en deux passes, les deux ensemble égales au dessin d’un coup ; pas de trait pour une étiquette posée sur son ancre. Retouche 52.2 : le trait du dessus d’une boîte (pas sur le socle) ; la taille d’une pastille de chariot, les faces qui la portent, les chariots dont un voisin la cache, l’ordre du dessin d’un chariot ; une personne 1,2 fois le décor, ses pieds au même point, le pion au même zoom |
| `tests/non-regression-16.test.cjs` / `tests/empreintes-resultats.cjs` | La non-régression de l’évolution 16 : le JSON de `simuler-journee` et de `simuler-periode`, et chaque feuille de leurs classeurs (« Réponses » comprise), ont les empreintes calculées sur le commit d’avant l’évolution ; sur la journée fictive que la vue rejoue, avec et sans retard, le résultat du moteur, les indicateurs de charge et les réponses à deux jeux de seuils aussi ; tout ce que la vue lit, à chaque demi-heure, ne change rien à la journée |
| `tests/direct-face-browser.cjs` | La scène s’ouvre comme on a rangé les zones (v1, correction 21 b, évolution 21 f), à 1 366 × 768 et 1 920 × 1 080, sur l’unité fictive : sans disposition, l’angle de la maquette à l’ouverture et sur « Tout voir » ; avec une disposition, l’inclinaison de la maquette et un cap entre 20° et 30° — la première colonne à gauche de la dernière à l’écran, les rangées du bas sous les colonnes, une face latérale ; après une rotation, « Cadrer » garde l’angle, « Tout voir » et la touche 0 reviennent à la vue d’ouverture ; après un rechargement aussi ; la disposition automatique rend l’angle de la maquette. |
| `tests/direct-cadrage-browser.cjs` | Le cadrage d’un site disposé et le retour à « À plat » (v1, évolution 21 f), à 1 366 × 768 et 1 920 × 1 080, sur l’unité fictive : à l’ouverture, l’emprise du site ne recoupe ni la légende dépliée ni la barre de la caméra, aucune zone n’est dessous, ses marges haute et basse dans la partie libre sont égales à 3 px près ; replier ou déplier la légende ne déplace pas la caméra, « Tout voir » recadre selon son état ; après un rechargement aussi ; sans disposition, toute la toile et la caméra d’avant, champ par champ ; le retour à « À plat » après un déplacement de l’heure montre les chiffres de l’heure courante dès la première image, le plan cadré en entier ou zoomé. |
| `tests/direct-camera-browser.cjs` | La vue en relief dans la page (v1, évolution 16 b), à 1 280 et 1 920 px : en relief à l’ouverture, à l’angle de la maquette, la scène entière à sa marge des bords (24 px, 4 % du petit côté au plus) ; elle tient encore à quatre angles, à 25° et à 80° ; les étiquettes sans recouvrement, à leur taille, leurs chiffres ceux de la journée ; les murs dessinés au fond ; glisser, Maj + glisser, le bouton droit, la molette ; les flèches, ZQSD, A et E, + et −, 0 ; les boutons ; un clic choisit un service, « Cadrer » ; un doigt, deux doigts ; les deux thèmes ; « À plat » et retour ; sans animation avec « réduire les animations » ; à plat, un plan aux coordonnées négatives entier sur « Tout voir » |
| `tests/direct-ips-browser.cjs` | La fluidité de la vue en relief (v1, évolution 16 b) : une unité fictive de 300 personnes et 500 chariots, la caméra en mouvement à chaque image — les images par seconde et le temps de dessin, affichés ; un garde-fou large (30 images par seconde) ; depuis l’évolution 40, la même mesure de près (22 px/m, avec les détails) et de loin (9 px/m), sous le même garde-fou |
| `tests/site-zones.test.cjs` | Qui partage la zone de qui (v1, évolution 20 a), sans navigateur : une annexe rattachée n’a pas de zone, ses équipes et sa ligne sont dans celle de son parent ; une annexe à part entière garde la sienne, le plan dit qui est rattaché à qui ; deux services partagent une zone (son nom, ses équipes et leurs îlots, les parts qui s’additionnent, de proche en proche, la production, le quai, la plonge) ; la boucle refusée en la nommant ; une ligne par robot (deux équipes en même temps : une ligne ; deux robots : deux lignes) ; dans la scène, chaque ligne s’anime dans sa zone ; des machines de plusieurs sortes sans recouvrement ; 200 unités tirées d’une graine fixe ; sans réglage, le site d’avant, champ par champ (`tests/site-avant-20.attendu.json`, calculé sur le commit d’avant par `tests/site-unites.cjs`) ; le réglage gardé dans la sauvegarde |
| `tests/disposition.test.cjs` | La disposition du site (v1, évolution 20 b), sans navigateur (`moteur/disposition.js`) : quatre colonnes et deux rangées du bas dont une ne longe que deux colonnes — les rectangles calculés à la main, sans trou ni chevauchement, la somme des surfaces ; des colonnes seules, une rangée sur toute la largeur ; une zone oubliée, en double, disparue ; sans disposition ; les rangées (la plus large en bas, côte à côte, trois niveaux, deux rangées croisées) ; les cas limites ; 300 dispositions tirées d’une graine fixe ; les gestes du panneau ; le point de départ |
| `tests/site-disposition.test.cjs` | Le site disposé (v1, évolution 20 b), sans navigateur : sans disposition, le site d’aujourd’hui champ par champ ; avec, les mêmes zones et les mêmes parts à une autre place, un rectangle sans trou, les portes sur une allée, les machines dans leur zone ; les avions le long du bord extérieur du quai ; une zone oubliée, en double, disparue, avec une zone partagée ; 200 unités tirées ; la disposition gardée par la sauvegarde |
| `tests/direct-disposition.test.cjs` | La scène d’un site disposé (v1, évolution 20 b), sans navigateur, sur la journée fictive : les allées au sol, les murs ouverts du côté de l’allée ; le chemin par les allées (`direct-allees.js`) ; à chaque heure, les personnes et les chariots dans leur zone, dans une allée, dans la pause ou sur la route ; les mêmes comptes que dans le site automatique ; l’aire des avions en bas ou à droite, les véhicules depuis le bord du quai ; sans disposition, la scène d’avant |
| `tests/direct-disposer.test.cjs` | Le panneau « Disposer les zones » (v1, évolution 20 b), sans navigateur (`direct-disposer.js`) : ce qu’il liste, ses boutons (désactivés au bout), ce que le site a à dire en phrases, l’échappement ; chaque geste et ce qu’il dit |
| `tests/direct-disposer-browser.cjs` | « Disposer les zones » dans la page (v1, évolution 20 b), sur l’unité fictive : le bouton et le panneau à côté de la scène ; une zone déplacée d’une colonne à l’autre au clavier, le focus gardé, les flèches ; « En rangée du bas », de quelle colonne à quelle colonne ; le glisser-déposer ; ajouter et retirer une colonne, « Annuler » et « Rétablir » ; une zone absente signalée ; le rechargement, « Tout sauvegarder » et « Restaurer », une sauvegarde d’avant ; le retour à l’automatique ; la journée inchangée ; la version 2 sans ce panneau |
| `tests/direct-files-zone.test.cjs` | Une zone n’a qu’une file (v1, correction 21 a), sans navigateur, sur la journée fictive : la préparation et le montage avec chacun des lots en attente — à la suite, service après service, aucune emprise ne se recouvre ; le compte des chariots et leur identité, ceux d’avant (relevés sur le commit d’avant) ; les chariots des zones à un seul service, et ceux de la production quand un seul de ses services a une file, à la même place au millionième de mètre ; deux services qui partagent une zone ; la plonge partagée (les retours sales à la suite) ; au quai, une commande sans handling à la suite de ce que le handling va charger. |
| `tests/direct-attente.test.cjs` | Où attend ce qui est prêt (v1, évolution 20 c), sans navigateur, sur la journée fictive : le site dit la zone choisie (`attentes`), seulement si le réglage joue (une équipe de handling, une autre zone que la sienne, un service qui existe) ; avec le réglage, les lots en attente de chargement sont dans la zone choisie et non sur le quai ; sans lui, au quai, comme avant ; le compte des chariots ne change pas, ni les véhicules, les avions, les personnes, ni les chariots des autres zones ; dans la zone choisie, aucun chariot sur un autre ; un lot qui attend un service reste dans la zone de ce service, y compris une autre équipe du quai ; une commande sans handling suit le quai ; la production comme zone d’accueil, un site disposé, une zone disparue ; le handling 24 h/24 en tournées ; le réglage gardé par la sauvegarde, sans aucun effet sur le calcul. |
| `tests/direct-attente-browser.cjs` | Le choix « Ce qui attend le chargement se range dans la zone de : » dans la fiche de l’équipe de handling (v1, évolution 20 c), sur l’unité fictive : « le quai » par défaut, puis les autres zones ; dans la scène, les lots en attente de chargement au quai, puis dans la zone choisie, autant de chariots ; la journée inchangée ; « Annuler » et « Rétablir » ; une zone partagée, un site disposé ; le rechargement, « Tout sauvegarder » et « Restaurer », une sauvegarde d’avant ; une zone inconnue refusée, un nom de zone échappé ; la version 2 sans ce champ. |
| `tests/direct-postes.test.cjs` | Le poste de travail pour tout un service (v1, correction 21 c), sans navigateur : le choix du service s’applique à ses équipes sans réglage propre, une équipe qui a le sien le garde, les autres services ne bougent pas ; chaque poste ; une machine dans un service qui n’en a pas ; sans réglage (absent, vide, illisible, poste inconnu), la liste des équipes elle-même et les îlots d’avant, champ par champ ; le site généré ne lit pas le réglage ; avec des rayonnages dans la zone, un service réglé sur « rayonnages » travaille entre eux ; le réglage gardé par la sauvegarde, les équipes non touchées. |
| `tests/site-postes-browser.cjs` | Le choix « Poste de travail de ses équipes, dans la vue en direct » dans la fiche d’un service (v1, correction 21 c), sur l’unité fictive : après la case des rayonnages, avec les mots de la fiche d’une équipe ; toutes les équipes du service à ce poste dans la scène, la journée et le site inchangés ; une équipe avec son propre réglage le garde, sa fiche dit « celui de son service » tant qu’elle n’en a pas ; « Annuler » et « Rétablir » ; le rechargement, « Tout sauvegarder » et « Restaurer », une sauvegarde d’avant ; la version 2 sans ce choix. |
| `tests/site-rayonnages.test.cjs` | Des rayonnages et des postes dans la même zone (v1, évolution 20 d), sans navigateur : sans le réglage, le site de référence et ses îlots, champ par champ ; avec, des rayonnages au fond de la zone, les tables de ses équipes devant, les deux dessinés, sans chevauchement, la moitié de la profondeur au plus, une place minimale plus grande ; des chariots, une machine, une équipe sans poste, une équipe aux rayonnages ; les tunnels et la ligne robotisée devant les rayonnages ; le magasin seul, l’entrepôt d’aujourd’hui quel que soit le poste de ses équipes ; une zone partagée ; un site disposé, une part de surface minuscule, une zone de moins d’un mètre de profondeur ; 200 unités tirées d’une graine fixe, des réglages au hasard : jamais un îlot sur une machine ni hors de sa zone ; le réglage gardé par la sauvegarde. |
| `tests/site-rayonnages-browser.cjs` | La case « Des rayonnages dans sa zone » dans la fiche d’un service (v1, évolution 20 d), sur l’unité fictive : non cochée par défaut, après la part de surface et la zone partagée ; le magasin sans case ; cochée, des rayonnages au fond de la zone et les tables devant, dans la scène ; la journée inchangée ; « Annuler » et « Rétablir » (la case se remet à jour) ; un service dont la zone a déjà des rayonnages par un autre ; le magasin seul, inchangé ; le rechargement, « Tout sauvegarder » et « Restaurer », une sauvegarde d’avant ; la version 2 sans cette case. |
| `tests/non-regression-20.test.cjs` | La non-régression de l’évolution 20 (v1, partie e), sans navigateur : avec ses quatre réglages (zone partagée, disposition, zone d’attente du chargement, rayonnages), le JSON des outils d’une journée et d’une période et chaque feuille de leurs classeurs sont ceux d’une sauvegarde sans réglage ; sur la journée fictive du plan rejoué, le même résultat, les mêmes indicateurs, les mêmes réponses ; une sauvegarde d’avant se relit sans aucun de ces réglages et donne le site de référence ; les réglages jouent (un autre site), sans rien changer d’autre à l’état des équipes ni à ce que le calcul lit. |
| `tests/direct-legende-browser.cjs` | La légende d’« En direct » (v1, évolution 34 ; un coin à déplier depuis la correction 21 d), à 1 366 × 768 et 1 920 × 1 080, dans les deux thèmes, sur l’unité fictive : plus rien à déplier ni sur la toile que la barre de la caméra ; le « ? » de la page ouvre la légende à côté de la toile (les personnes, leurs bulles — évolution 40 —, ce qui circule, la tranche d’un chariot, la phrase, les gestes ; retouche 52.2 : le petit chariot d’inox et ses pastilles, aux couleurs de la scène, « par équipe, service ou zone » en moins de 12 mots) ; un seul panneau à côté (« En ce moment › », un service choisi, Échap) ; « Plein écran » garde l’aide ; à plat, pas de « ? ». |
| `tests/direct-temoin.cjs` / `tests/direct-temoin.attendu.json` / `tests/direct-temoin.test.cjs` | Le témoin de la scène (v1, évolution 40), sans navigateur : sur l’unité fictive et la grande unité fictive, à dix heures de la journée, ce que rendent `personnages` et `circulation` (comptes et empreinte) et le résultat de la journée, relevés sur le commit de départ ; le test les rejoue : le nouveau dessin ne change ni les objets, ni leurs places, ni leurs états. |
| `tests/direct-bulles.test.cjs` | Les bulles de la vue en relief (v1, évolution 40 e), sans navigateur, sur les deux unités fictives : une bulle « … n » par équipe qui a des personnes sans travail, n celui de `direct-etat.js` ; une seule « II n » sur l’aire de pause, sans celles qui y vont ou en reviennent ; jamais une par personne ; posées avec les étiquettes à quatre caps et deux inclinaisons, sans recouvrement, dans la toile, les étiquettes à leur place ; si la place manque, l’étiquette passe avant. Retouche 52.1 : plus de trois bulles « … » dans une zone, une par service. Retouche 52.2 : quatre services fictifs sans travail dans une zone, une seule bulle, au total juste ; jamais plus de trois bulles « … » par zone sur les unités fictives, personne n’est perdu. Retouche 52.3 : la hauteur des bulles est 2,2 m à l’échelle des personnes, « II » comprise ; la tête touche leur pied à 74,2° ; aucune ne recouvre une étiquette ni une autre bulle, à « Tout voir » et de près, à l’inclinaison d’ouverture et à 80°. |
| `tests/direct-compagnie.test.cjs` | La compagnie d’un chariot (v1, retouche 52.2), sans navigateur : un lot en file, celle de sa commande ; un lot en cours, celle de ses commandes si elles sont toutes de la même, sinon aucune ; à défaut, celle de son vol ; aucune pour un retour sale ; sur les deux unités fictives, rien n’est ajouté aux chariots, et leurs files portent au moins deux compagnies. |
| `tests/direct-jetons.test.cjs` | Les couleurs de la vue en relief (v1, évolution 40 f), sans navigateur : chaque nom demandé à la palette est un jeton ; chaque jeton `--dv-…` est déclaré dans `direct.css`, fait des jetons du visuel, dans les deux thèmes ; aucune couleur en dur dans `direct-*.js`. Retouche 52.3 : un jeton de relief (`--dv-chariot-relief`) est un nombre de 0 à 1, déclaré dans les deux thèmes. |
| `tests/direct-details-browser.cjs` | Les détails de la vue en relief, dans la page (v1, évolution 40), sur l’unité fictive à 6 h 05 : à quatre caps, deux inclinaisons, de près et de loin, dans les deux thèmes, chaque détail se dessine (de loin, tables et rayonnages en boîtes, ni dalles, ni coiffes, ni pastilles, les ombres restent) ; les bulles dans la toile, sans recouvrement ; un vol suivi les pâlit. Retouche 52.2 : de près, la pastille d’un chariot se lit à la couleur de sa compagnie, sur une face tournée vers l’œil (dans une file serrée, son dessus) ; de loin, son dessus ; deux compagnies, deux couleurs ; un choix de couleur fait dans l’outil se voit dans la scène, ↶ le défait ; le bandeau d’un chariot d’équipement. |
| `tests/direct-couleurs-browser.cjs` | Les couleurs de la vue en relief, mesurées dans la page (v1, évolution 40 b et f ; retouche 52.2 b), dans les deux thèmes, sans couleur en dur : l’écart entre une zone neutre, qui attend, qui coince pas sous celui du commit de départ (six mesures) ; le corps d’une personne dans chaque état, le trait d’une bulle et le retour sale à 3 pour 1 au moins contre le sol d’une zone ; chaque meuble sous la personne la moins contrastée ; l’inox loin du travail, du texte et du sale ; le trait du dessus de l’inox, aucun sur un dessus coloré ; les contrastes des pastilles, imprimés. Retouche 52.3 : les douze pastilles et le ton neutre à 3 pour 1 au moins contre chacune des quatre faces d’un chariot d’inox, dans les deux thèmes ; son dessus ne change pas ; en thème sombre, ses faces non plus ; ses tons et le relief le plus fort qui tient, imprimés. |
| `tests/six-pages-charte-browser.cjs` | Évolution 34 (v1) : « Détails » (Commandes, Vols, Stocks et retours), « Programme des vols », « Planche retour » et « En direct » tiennent le budget de la règle 8 sans dette, dans les deux thèmes, sur l’unité fictive et la grande unité fictive ; ce qui se repliait est à sa place nouvelle (le « ? », « Liste · Étapes », « Trier par », les compteurs, « Par heure · Jour par jour », « Règles d’import » et ses gestes défaits, « Classes ramenées », la légende) ; `tests/charte-dette.json` ne porte plus aucune des six pages ; le résultat d’une journée est celui de la base du prompt, à l’octet près. Retouche 45b.1 : la vue « Étapes » et la planche à trois lignes tiennent le budget avec leur exception ; « Programme des vols » le tient juste après l’import d’un export fictif de l’ERP qui écarte des livraisons pour chaque raison, son rapport en une ligne et dans un panneau à côté. Évolution 36 : « Détails › Commandes » avec cinq commandes retirées du programme, en liste plate (« Retirées du programme », « La remettre au programme »), tient le budget ; le geste se fait et se défait ; en lecture seule, il se cache. |
| `tests/dernieres-pages-charte-browser.cjs` | Évolution 35 (v1) : « Services et équipes », la fiche d’un service (chacun de ses onglets), la fiche d’une équipe, « Chemins » (chaque vue, l’étape choisie, l’ajout), « Réglages » (chaque section), « Contrôles » et « Fichiers » (ses deux vues) tiennent le budget de la règle 8 sans dette, dans les deux thèmes, sur l’unité fictive et la grande unité fictive ; chaque chose qui se repliait est retrouvée (le « ? », les onglets, les vues, les points dans « Contrôles ») ; les liens venus d’ailleurs ouvrent le bon onglet ; `pages` de `tests/charte-dette.json` est vide ; le résultat d’une journée est celui de la base du prompt, à l’octet près ; tout s’atteint à la souris à 1 366 × 768 sur la grande unité. |
| `tests/reglages-sections-browser.cjs` | Évolution 36 (v1) : les dix sections de « Réglages » tiennent le budget de la règle 8, réglages éteints puis allumés (heures supplémentaires, renforts, ordre des lots), en haut comme en bas de leur zone, sur l’unité fictive à 1 366 × 768 ; chaque chose relevée avant l’évolution se retrouve, à l’écran ou derrière le « ? » de la page ; un seul « ? » ; « Réglages avancés » à plat ; tout s’atteint à la souris ; chaque réglage s’écrit et se défait comme à la base du prompt (règle 19) ; la lecture seule verrouille comme avant ; le résultat d’une journée est celui de la base, à l’octet près. |
| `tests/charte-mesure-listes-browser.cjs` | La mesure de la règle 8 (v1, évolution 35 a), sur 18 écrans fabriqués : une liste plate est reconnue (un seul cadre, des rangées du même genre bord à bord, un trait entre deux), ses mots et ses phrases ne comptent pas, les boutons de ses rangées sont des gestes ; une barre de boutons, des cartes, des sections ou une rangée à titre n’en sont pas ; les boutons du corps d’un tableau et les étapes d’un schéma ne comptent pas. |
| `tests/fiches-aide.test.cjs` | Le « ? » des fiches (v1, évolution 35 c), sans navigateur (`fiches-aide.js`) : les mots comptés comme la mesure de la règle 8 ; une alerte coupée à onze mots ; des noms, puis le nombre de ceux qui restent ; la barre des onglets, à la manière de « Liste · Étapes » ; ce qu’une fiche envoie derrière le « ? » de la page. |
| `tests/details-vols-charge-browser.cjs` | « Détails › Vols » sur une unité chargée (v1, retouche 45b.1 b) : la grande unité fictive, son handling 24 h/24 et ses chauffeurs calculés, deux thèmes, 1 366 × 768 : les compteurs et la première rangée dans l’écran, le budget tenu ; chaque compteur à la souris ; la dernière rangée et le bas du plan des chauffeurs à la molette ; « Le handling ↓ » (souris, clavier), absent sans handling ; « Détails › Commandes » et « Stocks et retours » atteints jusqu’en bas. Il échoue sur 57e16a7. |
| `tests/commande-retirer-browser.cjs` | Retirer une commande du programme depuis sa fiche (v1, retouche 45b.1 c) : sur l’unité fictive sans liste des compagnies, chaque commande de « Détails › Commandes » se retire depuis sa fiche, puis se remet depuis « Chemins » ; « Annuler », ↶ et ↷ ; avec une liste, « Retirer du programme » et « Ôter de la liste », nommés à part, chacun avec ce qu’il fait ; le budget de la fiche, telle qu’elle s’ouvre, sur les deux unités. |
| `tests/details-defaire-browser.cjs` | Un geste fait dans « Détails » se défait (v1, évolution 38), sur l’unité fictive : une commande retirée dans sa fiche, remise depuis « Détails › Commandes » ; ↶, ↷, Ctrl+Z, Ctrl+Maj+Z et le « Annuler » de sa notification ; ↶ allumé sur les quatre pages « Détails » ; la carte du handling de « Détails › Vols » ; la lecture seule |
| `tests/captures-correction-21-browser.cjs` | Les captures de contrôle de la correction 21 (v1), sur l’unité fictive, en thème clair et sombre, à 1 366 × 768 et 1 920 × 1 080 : deux services d’une même zone avec chacun des lots en attente (une seule file, aucun recouvrement) ; un site disposé, à l’ouverture (l’angle de l’évolution 21 f) ; le poste de travail réglé pour tout un service ; la légende à l’ouverture, puis dans l’autre état (dépliée : 20 % de la toile au plus). Chaque capture vérifiée et gardée hors du dépôt (`$ORY_CAPTURES`). Dans la page : le résultat, les indicateurs et les réponses de la journée identiques avant, pendant et après. |
| `tests/captures-disposition-browser.cjs` | Les captures de contrôle de la disposition du site (v1, évolution 20 e), sur l’unité fictive, en thème clair et sombre, à 1 366 × 768 et 1 920 × 1 080 : la disposition automatique ; quatre colonnes et deux rangées du bas ; le panneau « Disposer les zones » ouvert (sur un portable, la légende s’efface) ; une zone partagée ; une zone avec rayonnages et tables. Chaque capture vérifiée (sa taille, ce qu’elle montre, la page sur la largeur) et gardée hors du dépôt (`$ORY_CAPTURES`). Dans la page : le résultat, les indicateurs, les réponses et l’export de la journée identiques sans réglage, avec tous, et une fois retirés. |
| `tests/site-zones-browser.cjs` | Le choix « Dans la vue en direct, partage la zone de » dans la fiche d’un service (v1, évolution 20 a), sur l’unité fictive : l’annexe rattachée dans la zone de son service, une seule ligne robotisée ; une zone pour deux services, la journée inchangée, chaque service à sa ligne à côté de la scène ; la boucle refusée sous le champ ; « Annuler », le rechargement, « Tout sauvegarder » et « Restaurer », une sauvegarde d’avant ; la version 2 sans ce champ |
| `tests/site-surface-browser.cjs` | La part de surface d’un service dans sa fiche (v1, évolution 16 a) : le champ de la section « Avancé », la part par défaut dite, la part réglée gardée et relue après rechargement, la journée inchangée, le retour au défaut ; « Tout sauvegarder » et « Restaurer », une sauvegarde d’avant aux parts par défaut ; la version 2 sans le champ |
| `tests/plonge-reste-lendemain.test.cjs` | Un reste normal ne fait pas coincer la plonge (v1, banc d’essai, correction 19 b), sur des journées fictives calculées à la main : le jugement du moteur (`P.absorptionDuReste`), le même que la mesure « absorbable » avec ou sans équipe sous condition ; un reste que le matin absorbe (la plonge ne coince pas, sa ligne l’affiche sans alerte) ; un reste qu’il n’absorbe pas (elle coince, avec la phrase) ; sans reste, rien ; le « Bouchon » ; la reprise dans le planning et la feuille « Réponses » |
| `tests/plonge-reprise-browser.cjs` | La reprise et le reste du lendemain dans les pages (v1, correction 19), sur une unité fictive : la reprise sur les deux lignes du planning, avec son trou et ses mots (« arrêté à 21:00, repris par … à 22:00 ») ; un reste que le matin n’absorbe pas : la Synthèse (la phrase, la case en alerte, la carte) et le plan rejoué |
| `tests/plonge-relais-resultats.test.cjs` | Le relais dans les résultats (v1, évolution 18 b) : les réponses lisent les parts ; une plonge qui laisse au lendemain plus que le matin ne peut en absorber coince, après les autres (correction 19 b) ; la Synthèse (« reste à laver le lendemain »), le « Bouchon », les feuilles « Réponses » et « Charge », le planning ; sans relais ni reste, aucun champ de plus |
| `tests/plonge-relais-browser.cjs` | Le relais dans les pages (v1, évolution 18 b), sur une unité fictive : le lot en relais sur les deux lignes du planning, avec son repère et ses mots ; la Synthèse sans heures sup à la plonge, avec le reste du lendemain ; « Où ça coince » ; le plan rejoué sans coupure |
| `tests/captures-evolution-18-browser.cjs` | Les captures de contrôle de l’évolution 18 (v1), sur une unité fictive, en thème clair et sombre, à 1 366 × 768 et 1 920 × 1 080 : le planning des équipes avec un relais ; la Synthèse avec un reste au lendemain, sa ligne et sa carte « Où ça coince ». Douze captures, vérifiées une à une et gardées hors du dépôt (`ORY_CAPTURES`) |
| `tests/plonge-absorbable.test.cjs` | La plonge de nuit qui ne vient que si le matin ne peut pas absorber le retard (v1, banc d’essai) : un petit retard absorbé la laisse fermée (la journée de l’unité sans elle), tout juste à la fin de la présence ; un gros retard l’ouvre, avec le dépassement du matin ; une seule plonge ; des heures sup pour l’absorber ne comptent pas ; l’équipe par défaut et l’équipe désignée ; au débit ; avec une plonge sur le sale ; déterminisme, validation, options du banc, Excel |
| `tests/plonge-absorbable-seule.test.cjs` | La plonge de nuit sur le retard juge l’équipe du matin seule (v1, banc d’essai) : seule, elle lave le retard et ses retours avant la fin de sa présence, la nuit reste fermée même si au rejeu l’après-midi prend un de ses retours ; 20 min de dépassement l’ouvrent ; les autres cas et la condition « sale » ne changent pas ; déterminisme |
| `tests/plonge-absorbable-browser.cjs` | Cette règle dans la page : la règle et l’équipe désignée dans la fiche de la plonge, son bilan du jour, le rechargement, « Tout sauvegarder » |
| `tests/renforts.test.cjs` | Les renforts de la v1 (banc d’essai) : sans renfort possible, la même journée ; une équipe qui finit à 10:00 aide une équipe qui aurait débordé de 60 min, et le débordement baisse selon l’efficacité ; la matrice interdit un passage ; familles ; `personnesMax` ; un renfort part à la fin de sa présence ; l’amont ; l’ordre des équipes aidées ; pauses ; robot ; handling ; déterminisme, validation, options du banc, Excel |
| `tests/renforts-browser.cjs` | Les renforts dans la page : la case et ses réglages (Réglages de la simulation), qui peut aider qui, les postes de travail d’une équipe, le tableau de la Synthèse, « Tout sauvegarder » |
| `tests/chauffeurs-calcules-browser.cjs` | Les chauffeurs calculés dans la page : le mode et ses réglages dans la fiche du handling, rangés avec l’équipe seulement saisis, le plan lisible comme des créneaux, « Tout sauvegarder », la reprise en créneaux saisis |
| `tests/programme-date-browser.cjs` | Le programme daté dans la page : « Modèle CSV daté » (dans le menu « Modèles »), le rapport d’import de la période et du jour sans vol, le refus d’une ligne non datée, l’export Excel avec la date en première colonne ; depuis l’évolution 22 (e), le modèle et l’export sont dans « Fichiers » |
| `tests/periode-browser.cjs` | La période dans la page (v1, banc d’essai, évolution 10) : sans programme daté rien de nouveau ; le sélecteur de journée de vols ; « Simuler la période » par étapes, Annuler ; le bilan de la page = celui du moteur ; la journée affichée part du sale laissé la veille dans la période, puis, « à relancer » après un réglage modifié, du sale saisi ; la page Période (jours incomplets, totaux et moyennes par mois, la charge, les personnes du service et le surplus d’arrondi, un clic ouvre la journée, le détail par équipe et par compagnie) ; « Exporter les résultats » propose le classeur de la période, le même que l’outil (`--xlsx`), la journée reste en JSON ; depuis l’évolution 22 (e), la période et la journée s’exportent dans « Fichiers » |
| `tests/handling-vagues-browser.cjs` | Le handling 24 h/24 par vagues dans la page : le véhicule d’une compagnie selon l’heure de départ, les vols par VL, le quai par vol de plus, l’échange sur l’avion et les durées en VL, rangés avec l’équipe seulement saisis, le bilan des tournées, le rechargement, « Tout sauvegarder » |
| `tests/handling-24h-browser.cjs` | Le handling 24 h/24 dans la page : la case et les réglages de la fiche, rangés avec l’équipe seulement saisis, l’heure_eta de l’import, le bilan des tournées, la page des départs, « Tout sauvegarder » |
| `tests/heures-sup-browser.cjs` | Les heures supplémentaires dans la page : la case et le plafond des Réglages de la simulation, rangés avec le barème, gardés au rechargement et dans « Tout sauvegarder » ; la Synthèse par service et par équipe ; désactivées, rien ne se montre |
| `tests/journee-browser.cjs` | Le banc d’essai joue la journée de la page : pour la démo et une unité fictive, « Tout sauvegarder » et le programme, rejoués par l’outil, rendent la journée de la page ; restaurée, la sauvegarde redonne la même journée |
| `tests/effectif-calcule.test.cjs` | L’effectif calculé dans le moteur (v1 et v2) : minutes du poste (pauses fixes et de régime), plus petit effectif qui tient (rendement, étape d’avant faite d’un bloc), suit le nombre de vols de chaque compagnie, minutes propres à la case, robot et services constants non touchés, équipe sans commande ; poste constant sans minutes (temps nul, sans alerte de barème) ; effectif imposé (essai) ; choix par équipe |
| `tests/regime.test.cjs` | La règle de poste (v1 et v2) : 8 h de présence dont 1 h de pause par défaut (3 h, 15 min, 3 h, 45 min, 1 h) ; une sauvegarde restée sur une règle par défaut d’avant y passe, une règle réglée à la main reste |
| `tests/replay.test.cjs` | Relecture : états d’un service, ponctualité à l’instant t, pas suivant |
| `tests/comparaison.test.cjs` | Scénarios A/B : capture, déterminisme, verdicts, jeu de démonstration |
| `tests/parcours.test.cjs` | Parcours : graphe de nœuds et de liens, conversion des branches, boucle refusée, chemins parallèles, jonction, étape enjambée, hors parcours, boucle ; tableau « Qui prépare quoi », choisir une équipe, remplir, suivi dans le temps |
| `tests/tableur.test.cjs` | Classeurs Excel : aller-retour, fichier compressé d’un autre logiciel, CSV |
| `tests/echanges.test.cjs` | Les trois classeurs : aller-retour, ajouts, erreurs regroupées |
| `tests/excel-browser.cjs` | Chemins (dans « Chemins » : variante, lien tiré, boucle refusée, étape retirée) et tableau « Étapes de chaque commande » (dans « Détails › Commandes ») dans l’interface, classeurs ateliers et vols de bout en bout |
| `tests/menu-browser.cjs` | Le menu de la version 1 (évolution 22 a ; évolution 26 f) : sur un site neuf, l’accueil (son entrée en tête du menu, le guide en six étapes, états, « à faire ensuite »), les entrées du menu en deux blocs, sans « Plus » ni partie à ouvrir, chaque entrée et ses onglets internes, la nature de chaque page, les outils qui suivent la page, le clavier d’un bloc à l’autre, la page retenue, « Fichiers », le menu grisé pendant la modification du plan (même après un recalcul), la hauteur des bandeaux, l’écran de 1 024 px ; sur l’unité fictive avec un programme daté, à 1 366 × 768 et 1 920 × 1 080 : les quatorze entrées dans l’ordre, sans défilement du menu, une seule pastille (sur « Contrôles », bloquants plus à corriger), chaque ancien nom de page par « Aller à… », l’ouverture sur la Synthèse quand une journée se calcule, sans effacer la dernière page choisie; depuis l’évolution 22 (b2) : « Services et équipes » est une page sans onglets internes, et chacune des cinq pages qu’elle a reprises se cherche par son nom et par son nom plus ancien, et mène au bon endroit |
| `tests/petits-mots-browser.cjs` | Les petits mots (v1, évolution 46 e), sur l’unité fictive : sur chaque page du menu, le fil d’Ariane nomme le groupe du menu (« Lire », « Régler » ; « Fichiers » seul), son lien mène à la première page du groupe, « Aller à… » dit le même groupe ; la barre du haut, « vols importés le … » et « commandes fixes seules », soulignée à l’encre des liens dans les deux thèmes ; « Détails › Vols », le handling qui charge tous les vols puis une partie : les compteurs disent « chargés » et le même nombre que la ligne du haut, ou « prêts » ; « Calage », « Ajouter des mois » : « Ce classeur apporte » pour un classeur, « Ce fichier apporte » pour un export ; depuis l’évolution 48 (c), le lien du fil d’Ariane souligné à l’encre des liens dans les deux thèmes, la ligne du haut d’un handling partiel (« Vols chargés à l’heure 2 sur 4 ; 12 vols sans handling »), deux refus qui disent quoi faire |
| `tests/liaisons-browser.cjs` | Une donnée, partout la même : barème, récap des man-minutes, récap des cases, fiches, chemin, « Qui prépare quoi », calcul, Excel, renommage, Annuler — changée à un endroit, vérifiée à tous les autres |
| `tests/fantome-browser.cjs` | Un service qu'on ne retrouve pas : « Armement » sans équipe, ses salles au travail — la note des Contrôles et « Supprimer », la recherche, les salles qui gardent ses liens, un service supprimé encore cité (« Effacer partout », « Passer dans… », « Remettre ») |
| `tests/boutique-browser.cjs` | La légumerie comme une boutique : d'un clic depuis les vagues, fermée la cuisine attend l'ouverture, les heures dans le récap des cases et « Qui prépare quoi », Annuler |
| `tests/plonge-vol-browser.cjs` | La plonge par vol : une ligne par compagnie des vols revenus, un vol par tunnel qui tourne, au temps de sa compagnie ; retour au débit ; depuis l’évolution 49 (d), le choix se fait dans la fiche du service |
| `tests/ajout-cie-browser.cjs` | Ajouter une compagnie et ses classes d'un coup depuis les chemins, la classe qui manque à une compagnie existante, une compagnie dans le tableau du handling |
| `tests/planche-browser.cjs` | Vols › Planche retour : saisir une ligne, export Excel modifié puis réimporté, classeur faux refusé, « Utiliser la planche retour », les réglages de la simulation (J+1, délai), rechargement, « ⇄ Comparer J+1 et planche retour » |
| `tests/lisibilite-browser.cjs` | Ce qui se lisait mal : message qui s’efface, heures du planning espacées (jour écrit une fois), cause d’une commande pas finie, « en retard » ≠ « pas finie », durées en heures, horloge « J 00:00 », Contrôles (à corriger / ce que la journée montre, badge) |
| `tests/robot-ligne-browser.cjs` | La ligne robot : matin et après-midi sur une seule ligne (l’après-midi attend), arrêt 12:15–13:00 valable pour les deux équipes, second robot à sa propre ligne, récap, rechargement |
| `tests/mon-unite-browser.cjs` | Le menu en deux blocs (« Chemins » s’ouvre sur la vue d’ensemble, « Contrôles » sur « Prêt à simuler ? »), le pas à pas, un service ouvert depuis lui, deux équipes, toute une ligne / une colonne cochée sans rien prendre à l’autre équipe, l’ordre des départs, une commande déplacée, l’heure tapée et les personnes, décocher sort le service du chemin, les minutes dans la fiche, « Qui en a besoin ? » de la légumerie, un nouveau service placé dans le chemin, le calcul, les outils « Plus » des Équipes, rechargement ; depuis l’évolution 22 (c, d), « Chemins » et « Contrôles » sont chacune une page |
| `tests/fusion-browser.cjs` | Deux étapes d’un bloc (évolution 45 c ; avant, « à la chaîne ») : « Montage AF » fait aussi la Prépa depuis sa fiche, AF quitte la case de la Prépa, durée à 1 et 2 personnes, récap, « Qui prépare quoi », chemin, fusion visible (halos et trait dans le diagramme, liste et fiches des services, badge et réglage de l’équipe, planning), retour à deux cases, rechargement |
| `tests/condition-browser.cjs` | Règle ⚡ (v1 et v2) : bouton, phrase pré-remplie pour aujourd’hui, seuil au-dessus des vols du jour → l’équipe ne travaille pas, ses commandes et sa personne passent au montage général (badge, constat, calcul), repas, retrait, équipe seule dans son service |
| `tests/flux-retrait-browser.cjs` | Retirer un service d’un flux ou un atelier d’un chemin (v1 et v2) : ses équipes lâchent les commandes, cases hors flux non cochables, « Faire passer un flux par ici », ancienne saisie signalée et retirée en un clic |
| `tests/chaine-services-browser.cjs` | Une équipe qui fait deux étapes d’un bloc (v1 et v2) : présente et modifiable dans ses deux services (Prépa et Montage), retirée de la Prépa quand elle ne la fait plus ; la liste dit « Prépa + Montage, d’un bloc » en v1 (évolution 45 c), « à la chaîne » en v2 |
| `tests/d-un-bloc.test.cjs` | « D’un bloc » (v1, évolution 45 c), sans navigateur : aucun texte affiché par les scripts de la page ni par `index.html` ne dit « à la chaîne », « bout de chaîne » ou « toute la chaîne » ; « chaîne » ne sert qu’à la chaîne manuelle ; le classeur des équipes écrit « D’un bloc avec », et un classeur d’avant à « À la chaîne avec » se lit de même |
| `tests/categories-browser.cjs` | Armement par compagnie, lié au handling (v1 et v2) : la fiche le propose ; sans chemin, pas de case ; intégré aux chemins, chaque compagnie a sa case, cochable — FWI absente de la liste du handling, EZY ajoutée sans vol ; minutes par vol ; une colonne ; calcul ; le handling attend l’armement ; « Le retirer des flux » ; retour aux commandes. En version 1 (correction 23 e), la phrase dit le service par son nom et la fiche n’a plus de bouton qui écrit un lien : le test écrit le lien comme le faisait le bouton |
| `tests/armement-chemins-browser.cjs` | Armement intégré à tous les chemins, relié seulement au handling (v1 et v2) : migration au chargement (par compagnie, cases reprises, branche à part dans chaque chemin, sorti du milieu d’un chemin), pas de trou, le handling attend l’armement ; un nouveau chemin sans armement n’est pas à reprendre, un armement mal relié se relie d’un clic, « Annuler », une seule fois. En version 1 (correction 23 e), plus de bouton « Le relier au seul handling » : le test fait le même geste dans l’état |
| `tests/nom-equipe-browser.cjs` | Le nom d'une équipe (v1 et v2) : « CRL » en Dotation quand la Cuisine a le sien ; vide ou déjà pris dans le service : refusé, et le champ revient au nom gardé ; plus de « nommez-le » |
| `tests/parallele-browser.cjs` | Un service en même temps qu'un autre (v1 et v2) : une cuisine chaude en atelier unique, « en même temps que Cuisine » — plus de flèche entre elles, les mêmes entrées et sorties ; une compagnie cochée ensuite s'y range ; « aucun » garde les chemins |
| `tests/focus-browser.cjs` | Le focus se voit partout (v1 et v2, thèmes clair et sombre) : sur chaque page, chaque élément atteint au clavier porte un anneau (contour, ombre pleine ; dans un diagramme, le trait du nœud ou la bande du lien) ; le thème choisi est retenu, et s’efface revenu au clair |
| `tests/coquille-browser.cjs` | La coquille (v1 et v2) : barre latérale sur toute la hauteur, chaque page en deux clics (sa partie, puis elle, dépliée dessous), fil d’Ariane (la partie, en v2, le groupe du menu, en v1 depuis l’évolution 46 e, mène à sa première page), flèches haut et bas, sauvegarde au pied ; un seul Annuler / Rétablir pour ce que la page modifie (cases, barème, plan en édition), au bouton et au clavier (Ctrl Z, Ctrl Maj Z, Ctrl Y), jamais dans un champ de texte ; barre repliée pendant l’édition du plan ; rien de coupé à 1 280 et 1 024 px, sur toutes les pages |
| `tests/notifications-browser.cjs` | Le retour des gestes (v1 et v2) : supprimer une case sans question, « Annuler » qui la rend ; une notification par source et par geste, trois au plus ; refus annoncé, routine muette ; un geste sur deux historiques défait d’un bloc ; la question pour supprimer un service et ses équipes (Échap, « Ne rien changer », puis « Supprimer le service » et « Annuler ») ; aucune boîte du navigateur |
| `tests/notifications-courtes.test.cjs` | Une notification fait moins de 12 mots (v1, évolution 46 a), sans navigateur : le relevé d’`outils/releve-notifications.cjs` sur les scripts que charge `index.html` (« dire », « afterHistory », les gestes qui passent leur message, les fonctions qui écrivent une phrase) ne trouve aucun appel de 12 mots ou plus ; sa méthode, sur de petites sources |
| `tests/problemes-browser.cjs` | Le registre des Problèmes (v1 et v2) : le nombre au pied de la barre, les trois niveaux, les nombres des onglets qui en dérivent, « Contrôles détaillés » qui compte pareil, un problème qui mène à sa page (un service à sa fiche), Échap, l’attente pendant l’édition du plan ; en version 1, depuis l’évolution 22 (d), le nombre est la pastille de « Contrôles », les avis ses colonnes, et un avis mène à l’endroit où il se règle |
| `tests/problemes.test.cjs` | Le registre, en Node : ses niveaux, ses pages, et les nombres de chaque onglet ; une source en panne ne le bloque pas |
| `tests/plan-unite-browser.cjs` | Le plan de l’unité a sa page (v1 et v2) : L’unité › Plan (v1), Équipes › Plan de l’unité (v2) ouvre l’édition, le menu attend, « Terminer » ramène à la page d’avant, la page n’est pas retenue ; calques à gauche, toile au centre (barre d’outils flottante), inspecteur à droite ; calques par type, cadenas en pictogramme ; poignées carrées de 8 px à tout zoom, taille affichée, zone fixée expliquée ; contours constants ; « Modifier le plan » et la fiche d’un service y mènent. Aucune capture d’écran |
| `tests/rejeu-browser.cjs` | Rejouer la journée (v1 et v2, sans le plan privé et avec une tuile fictive hors du dépôt, `tests/plan-fictif.cjs` : la même mise en page) : le plan occupe au moins 75 % de la hauteur utile, la barre de lecture en bas, indicateurs, légende et zoom posés sur le plan ; « En ce moment » se replie et le choix est retenu ; replié d’office sur un écran étroit ; l’édition garde son panneau ; rien à relire, la barre dit pourquoi. Aucune capture d’écran |
| `tests/donnees-intactes-browser.cjs` | Le garde-fou de la refonte de l’interface (v1 et v2) : une unité complète, parcourue page par page (plan ouvert en édition puis refermé, thème changé), garde toutes ses clés du navigateur identiques après rechargement ; la journée calculée donne les nombres relevés avant la refonte (`tests/donnees-intactes.attendu.json`) |
| `tests/sans-armement-browser.cjs` | Des compagnies sans armement, déduites (v1 et v2) : un chemin à elle sans armement et cochée dans une équipe — armée, la fiche le dit ; décochée — plus de case, « Sans armement : TX », rien à reprendre ni à cocher, aucune alerte ; plus de colonne « Armée » ; l’armement remis dans son chemin, elle est à cocher |
| `tests/armement-vols-browser.cjs` | L'armement suit toujours les vols (v1 et v2) : jamais constant (un ancien choix s'efface), minutes par vol × vols de chaque compagnie, plus de minutes → plus de monde, fiche sans case « constant », vols du jour et journée par compagnie, saisie sans erreur de page |
| `tests/liste-commandes-browser.cjs` | Liste des commandes (Chemin d’une commande ; version 2 seulement depuis l’évolution 22 c) : la recherche n’est pas recouverte, la liste défile seule, un clic en bas de liste ne la ramène pas en haut, une commande ouverte d’ailleurs est amenée en vue |
| `tests/jeu-essai.test.cjs` | Jeu de démonstration (v1 et v2) : ni QR ni DL, 12 départs et 6 retours ; compagnies utilisées ; vols d’essai avec les seules classes préparées |
| `tests/jeu-essai-browser.cjs` | Jeu d’essai dans le site (v1 et v2) : QR et DL retirées d’un état enregistré (une fois), vols d’essai pour EZY, RAM, DAH et leur case d’armement, une compagnie cochée reçoit ses vols sans recharger |
| `tests/vols-fixture.cjs` | Programme figé (l’ancien jeu, fictif) pour les tests d’échanges Excel |
| `tests/saisie-heure-browser.cjs` | Taper une heure touche par touche (Récap des cases, fiche d’une case) : rien n’est arraché, Entrée ou quitter le champ enregistre, le tableau garde son défilement — en version 1, depuis l’évolution 22 (b2) : dans la fiche de l’équipe (« Services et équipes ») |
| `tests/champs.test.cjs` | L’heure tapée → « HH:MM » (« 0430 », « 4h30 », « 7 »…), une heure impossible refusée jamais devinée, ↑↓ au quart d’heure, Maj à l’heure, dix pas dans les bornes ; v1 et v2 portent le même `champs.js` |
| `tests/champs-browser.cjs` | Les champs dans un navigateur en anglais (v1 et v2) : plus de champ natif ni de « AM » ; frappe, Entrée, Tab ; « 2500 » et un champ vidé refusés sous le champ, la valeur gardée remise, retaper efface ; ↑↓ et Maj+↑↓ ; un nom d’équipe ou de service refusé sous son champ, sans notification ; les heures gardées restent « HH:MM » |
| `tests/services-page.test.cjs` | « Services et équipes » (v1, évolution 22 b), sans navigateur : ce que le tableau dit d’une équipe (nom, début, jour, personnes — « calculé » sans nombre quand l’effectif se calcule —, ce qu’elle prépare), d’une plonge, d’un handling, d’une mise à disposition ; ce que la liste dit d’un service (son nombre d’équipes, « toujours ouvert ») ; le nom de la section des temps selon le type |
| `tests/services-page-browser.cjs` | « Services et équipes » dans la page (v1, évolution 22 b), sur l’unité fictive : la liste de l’amont vers l’aval, « Ajouter un service » en tête, un service supprimé retrouvé par le lien du bas et remis ; la fiche du service (nom et type en tête, tableau des équipes, section des temps selon le type, réglages avancés repliés, lien vers les résultats) ; la fiche d’une équipe au même endroit, au clic et au clavier, avec un retour ; aucun résultat sur chaque service et chaque équipe ; dix-huit réglages faits ici et, par les pages d’avant, dans la version 2 : les deux sauvegardes changent des mêmes champs, aux mêmes valeurs ; une équipe changée de service, que la page suit ; la page ne défile pas; et, depuis l’évolution 22 (b2) : un service de quatre équipes tient en un écran à 1 366 × 768 ; les cinq pages d’avant n’existent plus, un lien vers l’une d’elles mène ici, au bon endroit ; « Annuler » et « Rétablir » sur les deux histoires (équipes, temps par vol) ; les trois classeurs dans « Fichiers », leurs boutons et leurs fichiers ; une mise à disposition où une équipe prépare retrouve ses temps par vol ; la fiche reste à sa place quand un champ est validé |
| `tests/fichiers-page.test.cjs` | « Fichiers », le tableau des classeurs Excel (v1, évolution 22 b2), sans navigateur : une ligne par classeur, une colonne par sens ; un sens qui n’existe pas dit « sans objet » ; les trois classeurs des pages reprises par « Services et équipes » Évolution 22 (e) : trois sens, dix classeurs, la date de la dernière sauvegarde. Retouche 50b.1 : la place prise (« Dans ce navigateur : 0,52 Mo sur 5 Mo environ. », neuf mots) ; la question de la remise à zéro, ses trois réponses, ce qu’elle efface (la révision en dernier, avec le vrai garde de `stockage.js`) |
| `tests/fichiers-page-browser.cjs` | « Fichiers » dans la page (v1, évolution 22 e), sur l’unité fictive, à 1 366 × 768 : « Tout sauvegarder », « Restaurer un fichier », la date de la dernière sauvegarde (hors du fichier), les limites, dont la ligne qui dit que la règle d’enchaînement joue (retouche 49.1, h) ; onze classeurs (le classeur d’apprentissage depuis l’évolution 32, seconde moitié), trois colonnes, « sans objet » ; chaque export et chaque import depuis « Fichiers » (les vols, les liens et la planche : le même fichier que le bouton d’avant, resté en version 2) ; un geste grisé dit pourquoi ; le classeur vide ; plus de bouton d’import ou d’export en tête des pages, un lien discret vers « Fichiers » ; la page tient dans l’écran |
| `tests/chemins-page.test.cjs` | « Chemins » (v1, évolution 22 c), sans navigateur : la liste des chemins (ceux des classes, les variantes, les chemins à part ; leurs commandes, leurs étapes), les commandes sans chemin, ce que le tableau d’une étape dit d’une commande (son équipe, à la chaîne, une mise à disposition, « à corriger ») |
| `tests/chemins-page-browser.cjs` | « Chemins » dans la page (v1, évolution 22 c), sur l’unité fictive, à 1 366 × 768 : la liste (commandes, étapes), « Ajouter un chemin » en tête, les commandes sans chemin en bas ; le chemin choisi et son éditeur ; le tableau d’une étape (commande, équipe, temps par vol, « à corriger ») ; le nom d’une équipe qui mène à sa fiche ; huit gestes (créer un chemin, y mettre une étape, y rattacher une commande, choisir son équipe, renommer, retirer une étape, dupliquer, supprimer) faits ici et, par les pages d’avant, dans la version 2 : les deux sauvegardes changent des mêmes champs, aux mêmes valeurs ; une commande sans chemin qui choisit le sien ; une variante ; les commandes exclues et ajoutées ; un chemin à part, « Regrouper » ; la page ne défile pas ; (c2) un seul éditeur de chemin dans l’application, page par page ; les noms d’avant dans « Aller à… », un lien et la page retenue mènent à « Chemins », au bon endroit ; « Suivre ces commandes dans les résultats » et le tableau des étapes, dans « Détails › Commandes » ; « Liens entre services » jamais au menu ; « + » dans un service sans équipe qui sert toutes les commandes ; « Relier à… » au clavier |
| `tests/controles-page.test.cjs` | « Contrôles » (v1, évolution 22 d), sans navigateur : où mène chaque sorte d’avis, le nom de son bouton, la ligne d’état (le calcul, le dernier réglage changé et son heure), les trois colonnes (les mêmes avis, au même niveau), les informations repliées au-delà de trois, une colonne vide, « C’est voulu », le texte échappé |
| `tests/controles-page-browser.cjs` | « Contrôles » dans la page (v1, évolution 22 d), sur l’unité fictive, à 1 366 × 768 : les mêmes avis qu’avant la fusion, au même niveau ; la ligne d’état ; chaque bouton mène à la bonne page et au bon endroit (le tableau de l’étape et sa commande, la fiche de l’équipe, celle du service, la Synthèse…) ; la pastille sans les informations ; « C’est voulu » ; les informations repliées ; les noms d’avant ; la page tient dans l’écran ; la lecture des liens, avec les liens |
| `tests/lecture-seule.test.cjs` | « Lecture seule » (v1, évolution 22 f), sans navigateur : le choix gardé comme le thème (une clé `ory-ui-…`), les pages fermées (celles de « Régler », sauf « Contrôles », qui se lit depuis l’évolution 23 d), les règles des liens, la garde d’un réglage (refusé en marche, la méthode d’avant à l’arrêt), le menu (le bloc replié, les pages qui ne s’ouvrent pas, le même menu à l’octet près sans page fermée), « Fichiers » (les imports et « Restaurer » grisés, la raison ; tout revient) ; « Contrôles » sous « Lire » avec sa pastille, au menu et sur l’accueil (évolution 23 d) |
| `tests/lecture-seule-browser.cjs` | « Lecture seule » dans la page (v1, évolution 22 f), sur l’unité fictive, à 1 366 × 768 : l’interrupteur en bas du menu ; « Régler » replié, au menu et sur l’accueil ; ses sept pages ne s’ouvrent par aucun chemin et la page le dit (huit avant l’évolution 23 d : « Contrôles » se lit, sous « Lire », et tout ce qui s’y clique est cliqué aussi) ; un lien d’un résultat vers un réglage le dit ; « Fichiers » (imports et « Restaurer » grisés, exports qui marchent) ; **aucun réglage ne change par l’interface** — tout ce qui se clique sur les pages ouvertes est cliqué, les portes des réglages sont essayées : les mêmes données à l’octet près, la même sauvegarde ; l’état survit au rechargement ; à l’arrêt, tout revient |
| `tests/captures-evolution-22-browser.cjs` | Les captures de contrôle de l’évolution 22 (v1), sur l’unité fictive, en clair et en sombre, à 1 366 × 768 et 1 920 × 1 080 : le menu (deux blocs, douze entrées, « Fichiers », « Lecture seule », le thème), « Services et équipes », « Chemins », « Contrôles », « Fichiers », la Synthèse en lecture seule. Chaque capture est vérifiée ; pour les quatre nouvelles pages : la page ne défile pas, chaque colonne défile seule, aucun texte sous 13 px. Les mesures de l’après sont dites à la fin. Captures hors du dépôt (`$ORY_CAPTURES`, sinon un dossier temporaire) |
| `tests/plan-hors-menu-browser.cjs` | Le plan et la vue à plat hors de l’écran (v1, évolution 23 a), sur l’unité fictive, à 1 366 × 768 : le menu a treize entrées (douze sans programme daté), « Plan » n’y est plus ; « En direct » n’a plus le choix « À plat » et s’ouvre en relief, y compris après une visite de la vue à plat et après un rechargement ; « Aller à… » ouvre la vue à plat et la page du plan ; la fiche d’un service y mène par un lien discret ; aucun lien d’une page du menu, ni l’accueil, ni « Liens entre services », ne mène au plan ; en lecture seule, le plan reste verrouillé et la vue à plat s’ouvre ; une sauvegarde d’avant se restaure, ses services et son plan intacts |
| `tests/barre-jour-browser.cjs` | La barre « Journée de vols » (v1, évolution 23 b), sur l’unité fictive et un programme daté fictif de trois jours, à 1 366 × 768 : sans programme daté, aucune barre ; avec, elle est présente sur les douze pages où le jour compte (le bloc « Lire », « Programme », « Retours », « Contrôles ») et absente sur « Services et équipes », « Chemins », « Liens entre services », « Réglages », « Fichiers » et le plan, où elle ne prend plus de place ; le jour choisi tient après un passage par une page sans barre |
| `tests/chemins-schema-browser.cjs` | Le schéma d’un chemin (v1, évolution 23 c), sur l’unité fictive de 15 services (un chemin de dix-huit étapes), à 1 366 × 768 et 1 920 × 1 080 : à l’ouverture, le plus petit texte du schéma fait 12 px au moins ; plus large que son cadre, le schéma y défile ; la barre d’outils est au-dessus du cadre et ne recoupe aucune case ; « Tout voir » le fait tenir entier, « Taille lisible » y revient ; un clic sur une étape, un lien tiré suivent l’échelle ; « En ligne » de même ; un chemin court n’a rien à réduire |
| `tests/controles-lecture-seule-browser.cjs` | « Contrôles » en lecture seule (v1, évolution 23 d), sur l’unité fictive, à 1 366 × 768 : la page reste au menu, sous « Lire », avec sa pastille ; elle s’ouvre par le menu, « Aller à… », un lien et l’accueil, et se lit en entier (les mêmes points, les mêmes textes, sans faire défiler la fenêtre) ; « Régler dans… » et « C’est voulu » grisés, chacun avec « Paramétrage verrouillé » ; « Voir dans Synthèse » marche ; **aucun de ses boutons ne change un réglage** — tous cliqués, les grisés essayés de force : les mêmes données à l’octet près, la même sauvegarde ; hors lecture seule (avant, et après l’arrêt), la page d’avant |
| `tests/controles-points-browser.cjs` | « Contrôles » : chaque point dit quoi faire, et son bouton mène à l’endroit exact (v1, correction 23 c), sur l’unité fictive et un vol d’une compagnie de plus, à 1 366 × 768 : le point bloquant nomme les commandes et les compagnies, et a un bouton par service ; dans la fiche d’un service, l’encart « à compléter » nomme, et chaque nom mène à sa case (dans la fiche de l’équipe) ou à son champ du temps par vol, mis en évidence, le clavier dessus ; pour chaque sorte de point qui a un bouton, l’élément qui a le clavier après le clic est celui qui règle le point (le choix de l’équipe dans « Chemins », la case, le champ, le tableau des fournisseurs, la ligne du service dans la Synthèse, le premier geste des services supprimés, l’import des vols) ; une commande sans équipe à trois étapes donne un point, pas trois, avec « Choisir ses équipes » et « Lui donner un autre chemin » ; la pastille suit ; « Vos services et leurs équipes » ne se répète pas ; un point sur trois services a trois boutons ; en lecture seule, ses boutons sont grisés |
| `tests/synthese-controles-browser.cjs` | Le bandeau de la Synthèse mène à « Contrôles » (v1, correction 23 d), sur l’unité fictive, à 1 366 × 768 : le bouton du bandeau « n commandes que personne ne prépare » s’appelle « Voir dans Contrôles » et ouvre « Contrôles », le point bloquant en tête avec un bouton par service ; en lecture seule aussi ; l’autre écriture du bandeau (`resultats-vue.js`) de même ; nulle part la version 1 ne dit plus « Cocher dans un service » ; sans commande que personne ne prépare, pas de bandeau |
| `tests/lien-handling-browser.cjs` | L’encart « Lié au handling » d’un service par compagnie (v1, correction 23 e), sur l’unité fictive : la phrase dit le service par son nom, et ne contient « armement » que pour un service de ce nom (renommé « Presse », le mot n’y est plus) ; la fiche n’a plus de bouton qui écrit un lien, dans aucun de ses trois états ; chaque chemin à reprendre est un lien qui l’ouvre dans « Chemins », ce service choisi, sans rien écrire ; les liens d’une sauvegarde rouverte ne bougent pas |
| `tests/tous-les-temps-browser.cjs` | « Tous les temps par vol » (v1, correction 23 g), sur l’unité fictive, à 1 366 × 768 : l’entrée à part, au-dessus des services, sous « Pour toute l’unité » ; le tableau d’avant, sa recherche par compagnie, sa légende, sans import ni export (ils restent dans « Fichiers ») ; il défile dans son cadre, ses deux rangées d’en-tête et sa première colonne figées, sans faire défiler la fenêtre ni la fiche ; une valeur changée dans le tableau donne la même sauvegarde que la même valeur changée dans la fiche du service, et se lit des deux côtés ; « Annuler » et « Rétablir » de la barre du haut ; « Aller à… › Temps par vol » y mène ; fermée en lecture seule. Depuis l’évolution 28 (e), l’entrée mène au récap des temps de « Commandes » ; le test le suit là |
| `tests/reglages-page.test.cjs` | « Réglages » en liste et fiche (v1, évolution 23 e), sans navigateur : les dix sections et leur titre, la règle qui ne montre que la section choisie, la liste, la section retenue, « Réglages avancés » (sous leur titre, après un trait, sans repli), les seuils rares rangés sans changer un champ, l’aide d’une section derrière le « ? » de la page, une phrase d’état coupée, le bilan du matériel pour « Détails » et le lien qui le remplace |
| `tests/reglages-page-browser.cjs` | « Réglages » dans la page (v1, évolution 23 e), sur l’unité fictive : la liste des sections à gauche, la section choisie seule à droite, sur toute la largeur ; chaque section tient en un écran à 1 366 × 768 et à 1 920 × 1 080 ; les réglages rares sous « Réglages avancés » ; plus de résultat sur la page, le bilan du matériel dans « Détails › Stocks et retours » avec les mêmes chiffres ; **chaque réglage de la page d’avant se modifie depuis la nouvelle et donne la même sauvegarde** — la page d’avant est le même site servi sans `reglages-page.js` ni sa feuille ; les mêmes gestes sont faits des deux côtés, les données comparées à l’octet près après chacun, les deux sauvegardes à la fin |
| `tests/horaires-vols.test.cjs` | Les horaires des vols se gardent (v1, évolution 38), sans navigateur : l’entrée, sa validation, sa lecture (abîmée : les défauts), son écriture (aux défauts, elle part), le point de « Contrôles » |
| `tests/horaires-vols-browser.cjs` | Les horaires des vols dans la page (v1, évolution 38), sur l’unité fictive : changés, défaits, rechargés ; l’écran, l’entrée, le calcul et l’état de sauvegarde à chaque pas ; le point de « Contrôles » et son bouton ; « Tout sauvegarder » et « Exporter sans les vols » ; la remise à zéro ; un fichier restauré, un fichier d’avant, une entrée abîmée |
| `tests/programme-ecran-browser.cjs` | « Programme » et « Retours » en un écran (v1, évolution 23 f), sur l’unité fictive et un programme daté fictif de trente jours : le compte rendu en deux lignes, son détail jour par jour replié (déplié : les phrases d’avant) ; à 1 366 × 768, les six premiers vols du jour à l’écran sans défiler, le tableau jusqu’au bas de l’écran, qui défile dans son cadre, en-tête figé ; un jour sans vol sur la deuxième ligne ; un programme sans date ; un fichier refusé ; « Retours » de même, sur une planche fictive de quarante lignes |
| `tests/pages-menu-browser.cjs` | Le parcours automatique des pages du menu (v1, évolution 23 g), à 1 366 × 768 et 1 920 × 1 080, sur l’unité fictive et un programme daté fictif : les seize pages du menu, les dix sections de « Réglages » (et les renforts en marche), la fiche d’un service, celle d’une équipe, un chemin. Trois règles, et le test échoue si l’une manque : **la taille des textes** (13 px ; 12 px à l’écran dans un dessin), **le défilement** (ni la fenêtre ni la page ; des zones, une par colonne, jamais l’une dans l’autre ; rien de coupé), **la largeur** (le contenu d’un bord à l’autre) ; et aucun champ ne coupe sa valeur ni son texte d’attente. `PAGES_MENU_RELEVE=1` liste tout ce qui manque sans s’arrêter. Évolution 25 (b) : le parcours se fait dans les deux thèmes (120 vues), et vérifie en plus qu’aucun élément visible n’est en capitales forcées et que le fond du menu (uni) et l’accent sont ceux du nouveau visuel |
| `tests/captures-evolution-23-browser.cjs` | Les captures de contrôle de l’évolution 23 (v1), sur l’unité fictive et un programme daté fictif de trente jours, en clair et en sombre, à 1 366 × 768 et 1 920 × 1 080 : le menu (treize entrées), « Chemins » (le schéma lisible, sa barre au-dessus du cadre), « Réglages » (la liste, la section choisie), « Programme » (le compte rendu en deux lignes, six vols à l’écran), « Contrôles » en lecture seule, la Synthèse ; chaque capture est vérifiée (sa taille, la fenêtre qui ne défile pas, aucun texte sous 13 px). Gardées hors du dépôt (`$ORY_CAPTURES`, sinon un dossier temporaire) |
| `tests/fournisseurs.test.cjs` | Les fournisseurs et leurs clients (v1, évolution 24), sans navigateur : qui est un fournisseur (une mise à disposition où rien n’arrive ; pas celle qui a un amont) ; l’état d’un client (partout, nulle part, « en partie : n chemins sur m ») ; cocher écrit le lien dans tous les chemins où le service est une étape, et dans aucun autre ; décocher l’enlève partout, et un fournisseur sans client sort du chemin ; « Partout » puis « Nulle part » ; la liste vaut pour la suite (étape ajoutée, chemin créé, dupliqué, service hors de tout chemin) ; seul le réglage des fournisseurs change un lien de fournisseur ; une sauvegarde d’avant ne bouge pas ; relue par le code de la version 2, le même résultat ; **une journée fictive calculée à la main** (un client ajouté attend l’ouverture d’un fournisseur à horaires ; avec un fournisseur toujours ouvert, aucune heure ne change) ; les étapes et les fournisseurs d’un chemin ; plus de tableau (évolution 33) ; la fiche d’un fournisseur, texte échappé |
| `tests/fournisseurs-commandes.test.cjs` | Les fournisseurs d’une commande (v1, évolution 33), sans navigateur : sans exception, le résultat d’avant ; une commande qui retire un fournisseur à une étape change seule, pas les autres commandes du même chemin ; le même choix deux fois, le même résultat ; la lecture validée (commandes, étapes, fournisseurs, boucles, limites) ; une sauvegarde d’avant « en partie » ; la copie, le renommage et le retrait d’une compagnie ; « pour toutes » ; la version 2 |
| `tests/fiche-fournisseurs-browser.cjs` | « Se fournit chez » dans la fiche d’une commande (v1, évolution 33), sur l’unité fictive : cocher, décocher, ↶ et Ctrl+Z ; la notification « … pour cette commande seule » et « Faire pareil pour les N autres commandes de <service> », sa seconde notification et ↶ ; le mot « pas comme son chemin » ; la fiche tient la charte (budget, un bouton plein, clavier, deux thèmes) |
| `tests/fournisseurs-browser.cjs` | Les fournisseurs dans la page (v1, évolution 24 a, puis évolution 33), sur l’unité fictive : une sauvegarde d’avant avec un client « en partie » — rien n’est modifié à l’ouverture, l’export est celui de la page d’avant (la même, sans `fournisseurs.js`), le résultat aussi ; restaurée puis réexportée, au caractère près ; ni entrée « Fournisseurs » ni tableau dans « Chemins » ; plus de point « en partie » dans « Contrôles » ; la fiche de chaque commande dit ses fournisseurs ; la fiche d’un fournisseur et le point de « Contrôles » d’un fournisseur sans équipe ouvrent la fiche d’une commande, le clavier sur sa case ; la version 2 lit la même sauvegarde |
| `tests/chemins-fournisseurs-browser.cjs` | Le schéma sans les fournisseurs (v1, évolution 24 b), sur l’unité fictive, à 1 366 × 768 et 1 920 × 1 080 : moins de cases et de liens que le dessin complet ; une pastille par étape cliente (le nom entier, 12 px au moins à l’écran) ; la ligne « Fournisseurs de ce chemin » et « Régler dans la fiche d’une commande », au-dessus du schéma (correction 23 j) ; ni entrée « Fournisseurs » ni tableau (évolution 33) ; le compte « n étapes · n fournisseurs » ; l’interrupteur « Montrer les fournisseurs sur le schéma » (éteint par défaut, une préférence hors de la sauvegarde, gardée d’une visite à l’autre) ; **aucun geste dans le schéma ne crée ni ne retire un lien de fournisseur** — chacun mène à la fiche d’une commande du chemin, le clavier sur la case de ce lien ; la page d’avant, sans le module |
| `tests/chemins-retouches-browser.cjs` | Deux retouches de « Chemins » (v1, correction 23 j), sur l’unité fictive, à 1 366 × 768 et 1 920 × 1 080 : le texte d’une pastille est le nom entier du fournisseur — un nom court à sa place, un nom plus long sur la largeur de la case, un nom trop long sur deux lignes (coupé entre deux mots), un nom très long sur les lignes qu’il lui faut, toujours dans sa case et dans le dessin ; une étape à deux fournisseurs, deux pastilles qui ne se recouvrent pas ; le rond de l’étape par-dessus ; la ligne « Fournisseurs de ce chemin », son lien et l’interrupteur dans l’en-tête du chemin, au-dessus du schéma — à 1 366 × 768, à l’ouverture d’un long chemin, l’interrupteur se voit sans défiler ; le lien et l’interrupteur font ce qu’ils faisaient. |
| `tests/captures-evolution-24-browser.cjs` | Les captures de contrôle de l’évolution 24 (v1), sur l’unité fictive, en clair et en sombre, à 1 366 × 768 et 1 920 × 1 080 : « Chemins » sans et avec les fournisseurs sur le schéma, la ligne des fournisseurs, la fiche d’un fournisseur (le tableau « Qui se fournit où », jusqu’à l’évolution 33). Chaque capture est vérifiée (taille, contenu, fenêtre qui ne défile pas, aucun texte sous 13 px — 12 px dans un dessin) ; elles sont gardées hors du dépôt (`$ORY_CAPTURES`, ou un dossier temporaire) |
| `tests/captures-prompt-45a-browser.cjs` | Les captures de contrôle du PROMPT 45a (v1, évolution 33), sur l’unité fictive, en clair et en sombre, à 1 366 × 768 : la fiche d’une commande (une case décochée, « pas comme son chemin »), la notification de la case et son lien « Faire pareil… », la notification « pour toutes », « Chemins » sans entrée « Fournisseurs ». Chaque capture est vérifiée (taille, contenu, fenêtre qui ne défile pas, aucun texte sous 13 px) ; le budget de la fiche et de « Chemins » se lit dans le journal ; elles sont gardées hors du dépôt (`$ORY_CAPTURES`, ou un dossier temporaire) |
| `tests/captures-correction-23-browser.cjs` | Les captures de contrôle de la correction 23 (v1), sur l’unité fictive, à 1 366 × 768 et 1 920 × 1 080 : le Planning d’un programme daté, « J−2 » toujours choisi le troisième jour (a) ; « Heures sup et renforts » avec des heures sup et des renforts (b) ; « Contrôles » avec une commande sans équipe à trois étapes (un point, ses deux boutons), puis la fiche ouverte par « Choisir ses équipes », le clavier sur le choix de son équipe (c) ; la fiche d’un service par compagnie, l’encart « Lié au handling » (e) ; « Tous les temps par vol » (g) ; « Chemins », les pastilles au nom entier et l’interrupteur au-dessus du schéma (j). Chaque capture est vérifiée (taille, contenu, fenêtre qui ne défile pas, aucun texte sous 13 px — 12 px dans un dessin) ; elles sont gardées hors du dépôt (`$ORY_CAPTURES`, ou un dossier temporaire) |
| `tests/fiche-equipe.test.cjs` | La fiche d’une équipe allégée sans navigateur (v1, évolution 49, `fiche-equipe.js`) : ce qu’elle montre et ce que la ligne « Différent des Réglages pour cette équipe : » propose, selon les valeurs de l’équipe ; ce qu’efface « revenir aux Réglages » (les clés d’avant, rien de plus) ; l’encadrement ; les notifications, courtes ; la phrase du matériel propre et la ligne du moteur qu’elle décrit ; aucun code de compagnie écrit en dur dans la règle « ⚡ » |
| `tests/fiche-equipe-browser.cjs` | La fiche d’une équipe allégée dans la page (v1, évolution 49 a à c), sur l’unité fictive : une équipe sans exception (aucun des trois champs, les trois liens ; un lien montre son champ sans rien changer, l’état et l’empreinte du résultat identiques) ; une présence propre, des pauses coupées, un ordre choisi (« revenir aux Réglages » efface, « Annuler » remet) ; une sauvegarde fictive avec une présence au contrat sur une équipe et un encadrement (les champs se montrent, le jour et la période ceux de la base, à l’octet) ; « Leur présence : comme les équipes · … · changer » ; « Personnes » sur une ligne, quatre cas |
| `tests/lavage-service-browser.cjs` | « Comment se compte le lavage ? » dans la fiche du service (v1, évolution 49 d), sur l’unité fictive : le choix écrit `parVol` dans toutes les équipes de lavage, « Annuler » défait tout ; la fiche d’une équipe de plonge y renvoie ; une sauvegarde mélangée dit « les deux : à choisir », et le bouton du point de « Contrôles » mène à la ligne |
| `tests/fiches-mots-browser.cjs` | Les mots des fiches (v1, évolution 49 e), sur l’unité fictive : « h sur la journée » ; l’aide d’« Emporte du matériel propre » ; « Ce service… » en entier à 1 366 × 768 et à 1 920 × 1 080, chacun de ses choix ; le champ « Repas prêts combien de minutes avant le départ ? (en minutes) » trouvé par son nom ; « ⚡ » propose la compagnie qui a le plus de vols |
| `tests/fiches-budget-browser.cjs` | Le budget de la règle 8 des fiches allégées (v1, évolution 49), mesuré par `tests/lire-charte.cjs` : une équipe qui prépare, une plonge, un robot, les « Réglages avancés » d’un service ; à 1 366 × 768, le budget ; toute la fiche à l’écran, moins de champs qu’à la base, pas plus de boutons |
| `tests/fiche-service-browser.cjs` | La fiche d’un service en feuille de propriétés (v1 et v2) : sections repliables, repli gardé d’un service à l’autre et au rendu, Entrée au clavier ; l’avancé replié qui dit ce qui y est réglé ; la règle ⚡ dans « Plus de réglages », dont la ligne dit ce qui est réglé ; la matrice (en-têtes collants, ligne et colonne survolées, Espace) ; rien ne change dans les données |
| `tests/tableaux-browser.cjs` | Les tableaux d’heures et d’horaires au clavier (v1 et v2) : Horaires (case à gauche, service en cours sous les titres), Entrée qui enregistre et descend dans la même colonne, Maj+Entrée qui remonte, une heure refusée en descendant ; Heures de travail (nombres à droite, 0,3 h gardées 18 min, Entrée dans la colonne, sans saut) ; planche retour et barème marqués — en version 1, depuis l’évolution 22 (b2) : l’heure d’une équipe dans sa fiche (Entrée enregistre, une heure impossible refusée), les temps par vol dans la fiche du service (nombres à droite, Entrée descend dans la colonne, la fiche ne saute pas) |
| `tests/palette-browser.cjs` | Les finitions (v1 et v2) : « Rien à calculer » puis « Calcul à jour », son point qui bat, vers la synthèse ; la palette (Ctrl K l’ouvre et la referme, le focus dans son champ, gestes et pages sans texte, une équipe et une commande sans accents, ce qui répond marqué, les flèches, Entrée et le focus rendu à la page, Échap, un clic, rien de trouvé dit, pas pendant la modification du plan, aucune donnée enregistrée) ; la fiche des raccourcis (« ? », pas dans un champ) ; Espace sur le plan rejoué (pas sur un bouton) ; les mouvements, et plus aucun quand les animations sont réduites ; en version 1, la rubrique « En direct » de la fiche des raccourcis, avec les touches de la scène (évolution 16 g), celle de la version 2 inchangée |
| `tests/palette.test.cjs` | Ce que la palette trouve et dans quel ordre : gestes et pages sans texte, sans accents ni majuscules, début du nom d’abord, tous les mots, au plus N par groupe ; le surlignage échappé ; v1 et v2 portent la même `palette.js` |
| `tests/latence-browser.cjs` | La latence d’un changement, sans chronomètre (v1 et v2) : un bilan par service au plus pendant un changement ; aucun sur une page qui n’en a pas besoin, le registre des problèmes refait juste après et son compte suivi ; le menu jamais mesuré quand il ne change pas |
| `tests/graphiques-browser.cjs` | Le planning, la frise des vols et les stocks (v1 et v2) : la palette des données, une barre par lot à l’heure de son lot ; l’étiquette quand elle tient, et seulement alors ; la bulle tout de suite au survol, plus de `<title>` natif ; le trait « maintenant » absent avant le rejeu, à l’heure rejouée ensuite (planning, frise, plonge), qui suit la lecture, sans repère d’axe dessous, et s’en va au début ; la valeur d’une courbe de stock à l’heure survolée, d’après le calcul |
| `tests/accueil-browser.cjs` | La page d’entrée (`accueil.html`) : les jetons, la police et les deux thèmes du design system, sans la grille de l’application (elle défile, rien ne déborde à 390 px) ; les deux applications au clavier avec l’anneau de focus ; rien n’est écrit |
| `tests/vocabulaire.test.cjs` | Un seul mot par chose (v1, évolution 19 a) : l’outil ne réécrit que le texte d’une chaîne (ni identifiant, ni commentaire, ni expression régulière, ni classe CSS) ; chaque copie de `mots/` est à jour, sans règle inutile, au même code que le module commun, sans mot banni ; la page et Node chargent les copies ; les classeurs écrivent les nouveaux mots, et un classeur d’avant se relit comme un classeur d’aujourd’hui, tel quel puis modifié ; les messages du moteur à l’affichage |
| `tests/vocabulaire-browser.cjs` | Dans la page (v1, évolution 19 a), sur l’unité fictive de 15 services : toutes les pages du menu sont parcourues (la vue en direct en relief et à plat, le panneau des problèmes) sans aucun mot banni dans le texte, les bulles, les libellés lus ni les exemples des champs ; « Aller à… » trouve une page par son ancien nom et y mène ; un classeur d’équipes d’avant (ses feuilles, ses en-têtes) s’importe et donne le même état que celui d’aujourd’hui. `VOCABULAIRE_RAPPORT=1` liste les écarts |
| `tests/jouent.test.cjs` | Un réglage qui ne joue pas (v1, évolution 19 b), en Node : pour la plonge, le robot, la mise à disposition et le handling, les réglages qui ne jouent pas et leur raison, dans les deux sens ; la lecture ne change rien ; la ligne « n réglages ne jouent pas ici » (des champs grisés, un nom échappé) ; un service qui travaille par compagnie ; « Liens entre services » au menu seulement s’il y a une commande sans chemin |
| `tests/jouent-browser.cjs` | Dans la page (v1, évolution 19 b), sur l’unité fictive : les six cas dans les deux sens (plonge par vol et au débit ; robot ; mise à disposition toujours ouverte, ouverte de … à …, à heures fixes ; handling aux chauffeurs comptés, non comptés, calculés ; « Temps par vol par service » ; le menu et « Aller à… ») ; la ligne et ses raisons, dans la fiche d’une équipe et dans celle de son service ; la journée identique, champ par champ ; une valeur masquée survit à une sauvegarde et à une restauration |
| `tests/plan-menage.test.cjs` | Les stockages vides du plan (v1, évolution 19 c), en Node : un stockage non rattaché et vide est retiré, un stockage rattaché ou renseigné ne change pas ; le plan donné n’est pas modifié ; la phrase de l’avis |
| `tests/menage-browser.cjs` | Ce qui se supprime, dans la page (v1, évolution 19 c), sur l’unité fictive : les mises à disposition hors de « Temps par vol par service » et de « Temps par vol », leurs valeurs gardées, dans les deux sens ; une sauvegarde aux stockages vides non rattachés se restaure en le disant, le panneau ne les liste plus, la sauvegarde suivante part sans eux ; plus de mention « Version 2 » au menu ; plus aucune attente en minutes dans les pages de réglage des équipes, l’heure de fin et le lien vers le planning |
| `tests/avis.test.cjs` | Les trois niveaux d’avis (v1, évolution 19 d), en Node : le niveau de chaque code du calcul ; les codes que le moteur laisse passer (relus dans sa source) sont « à corriger » ou « information », ni plus ni moins ; le registre du bloquant à l’information ; le compteur sans les informations (une commande sans vol n’est pas comptée) ; le panneau et les avis d’une page, informations repliées ; l’échappement |
| `tests/avis-browser.cjs` | Dans la page (v1, évolution 19 d), sur une unité fictive qui porte un avis de chaque niveau : une commande que personne ne prépare (bloquant), une compagnie qu’aucun handling ne charge (à corriger), une commande sans vol ce jour-là (information) ; le compteur, son ton et sa bulle ; le panneau et ses informations repliées ; les nombres des onglets ; les mêmes mots dans les pages d’équipes, « Contrôles détaillés », la Synthèse et l’état du calcul ; un calcul refusé ; tout corrigé ; depuis l’évolution 22 (d), dans « Contrôles » : trois colonnes, un bouton par avis nommé par sa destination, « C’est voulu » |
| `tests/vols-mots.test.cjs` | Les fichiers de vols aux mots du métier (v1, évolution 43 a) : la table des mots ; un fichier aux anciens mots lu comme la base le lit ; les mots du métier lus sans tenir compte de la casse, des accents ni des espaces ; « DEP », « RET », « départ », « retour » ; les refus qui nomment la colonne ; l’aller et retour du classeur des vols, des modèles CSV, du programme de l’outil d’import et du classeur des mois passés ; le texte en Windows-1252 ; `installer` une fois, et moteur/journee.js qui lit alors les nouveaux mots |
| `tests/vols-page.test.cjs` | La page des vols (v1, évolution 19 e), en Node : chaque format reconnu à ses en-têtes (CSV et classeur), sa phrase, le refus d’un format inconnu ; ce qui est reconnu est bien lu par le lecteur de la page ; les vols du jour triés par heure, la recherche, le tableau et son échappement |
| `tests/vols-page-browser.cjs` | Dans la page (v1, évolution 19 e), sur des vols fictifs : un seul bouton d’import, le menu des modèles (il s’ouvre, donne ses deux modèles, se referme) ; le tableau après import, son tri, sa largeur, sa recherche ; le format reconnu pour le modèle CSV, le CSV daté, l’export de l’ERP (classeur et CSV) et le classeur des vols ; le jour d’un programme daté ; un format inconnu refusé en le disant, rien ne change ; les modèles téléchargés se réimportent |
| `tests/captures-evolution-19-browser.cjs` | Les captures de contrôle du nettoyage de l’interface (v1, évolution 19 e), sur l’unité fictive, à 1 366 × 768 et 1 920 × 1 080, en clair et en sombre (24 captures, hors du dépôt) : la page des vols, une fiche de plonge par vol et au débit, « Temps par vol par service » et « Temps par vol », le panneau des problèmes avec un avis de chaque niveau |
| `tests/parite.test.cjs` | v1 et v2 portent les mêmes fichiers communs (le design system, les vues, le noyau) : une retouche faite d’un seul côté échoue ici. Évolution 25 (a) : chaque feuille de `v2/` qui a une jumelle à la racine est dans la liste et lui est identique (treize feuilles) ; la feuille du nouveau visuel (`visuel.css`) n’est chargée que par la version 1 — `index.html`, juste avant `lisible.css`, et `accueil.html` — et n’a pas de jumelle |
| `tests/contraste.test.cjs` | Le contraste des jetons, lus dans les feuilles, dans les deux thèmes : 4,5:1 pour un texte sur chaque surface où il se pose, 3:1 pour une forme. Pour la version 2, `ds.css` seule (inchangé). Pour la version 1 (évolution 25 a), `visuel.css` par-dessus `ds.css`, dans l’ordre de la cascade : les mêmes vérifications, plus l’étiquette sur chacune des six couleurs de donnée et sur la chaîne, le texte 1 et le texte 3 sur le fond d’un champ saisi, les traits du dessin ; et les valeurs de départ de la maquette, jeton par jeton |
| `tests/visuel-jetons-browser.cjs` | Les jetons du nouveau visuel, tels que la page les reçoit (v1, évolution 25 a), dans les deux thèmes : le fond, l’encre, l’accent, le menu, les rayons ; les classes aux cinq couleurs de donnée et les retours en violet ; en sombre, la navigation sur les surfaces du thème ; les 13 px de `lisible.css` ; `accueil.html` comme l’application ; la version 2 garde ses jetons |
| `tests/visuel-coquille-browser.cjs` | La coquille et les composants du nouveau visuel (v1, évolution 25 b), sur l’unité fictive, à 1 366 × 768, dans les deux thèmes : le menu uni, l’entrée ouverte, les titres de bloc en minuscules, le compteur et la marque au repère ; le titre de la page (22 px) sans bandeau ni ombre ; l’ombre de la barre du haut seulement quand un contenu défile dessous (l’accueil), pas quand une zone sous le titre défile ; une carte à 14 px sur chaque page du menu, élevée au survol seulement si elle se clique ; les boutons (8 px, 28 et 32 px de haut, le principal à l’accent, le geste qui détruit à sa couleur) ; les pastilles de choix (onglets de « Détails », jours et zooms du planning, « Par vol / Sur la journée ») ; les en-têtes de tableau en minuscules, la ligne fine, le survol, les chiffres à droite |
| `tests/visuel.test.cjs` | `visuel.js` sans navigateur (v1, évolution 25 b) : un contenu défile sous la barre du haut quand une zone qui a défilé commence à son bord bas, pas quand une zone plus bas dans la page défile ; le module ne lit ni n’écrit aucune donnée |
| `tests/visuel-champs-browser.cjs` | Saisi, repris, calculé (v1, évolution 25 c), sur l’unité fictive et un programme daté fictif, à 1 366 × 768, dans les deux thèmes : sur une fiche de service, un champ rempli a le fond et le trait du saisi (graisse 600) ; vidé, il reprend le fond de carte dès la frappe et son texte d’attente est en italique, au troisième gris, à 4,5:1 au moins ; un champ sans texte d’attente aussi ; une liste sur son option vide garde le fond de carte, sur un autre choix elle prend l’allure du saisi ; un nombre calculé est du texte ; un champ désactivé est en retrait ; une case à cocher est à l’accent ; dans le tableau de tous les temps, la valeur propre et la valeur reprise suivent ce code, la légende et l’aide le disent, la recherche reste neutre ; le jour affiché et le filtre des vols restent neutres ; en lecture seule, aucun champ n’a le fond du saisi sur les pages restées ouvertes |
| `tests/pastilles.test.cjs` | `pastilles.js` sans navigateur (v1, évolution 25 d), sur des compagnies fictives : les compagnies de l’unité (programme et réglages, par ordre alphabétique) ; sans choix, les douze couleurs dans l’ordre, puis elles recommencent ; un choix porte un rang de 1 à 12 ; « Garder ces couleurs » arrête le décalage quand une compagnie s’ajoute ; un nom de quatre caractères au plus tient dans la pastille, un nom plus long y laisse ses deux premières lettres ; un texte n’est découpé que s’il nomme à lui seul une compagnie ou une commande, sans perdre un caractère ; l’entrée des choix, validée ; une sauvegarde qui la porte rend le même résultat ; aucune teinte dans le module ; chargé par la version 1 seule |
| `tests/pastilles-browser.cjs` | La pastille et l’étiquette dans la page (v1, évolution 25 d), sur l’unité fictive et un programme daté fictif, à 1 366 × 768 : le `textContent` de chaque page du menu, d’une fiche de service, d’une fiche d’équipe et du tableau de tous les temps est celui de la page d’avant (sans `pastilles.js`) ; la pastille (6 px, 22 px, graisse 700 ; deux lettres en pseudo-élément pour un nom long) et l’étiquette (22 px, le point de la classe) ; une compagnie a la même pastille sur toutes les pages ; sans choix, « Tout sauvegarder » rend la sauvegarde d’avant, octet pour octet ; la carte « Couleurs des compagnies » (un choix, « Annuler », « Garder ces couleurs », « Revenir aux couleurs automatiques ») ; le même résultat et les mêmes réponses avec et sans choix ; un choix survit à sauvegarder puis restaurer, une entrée abîmée refuse la sauvegarde, la version 2 l’ignore ; douze couleurs à 4,5:1 dans les deux thèmes ; rien ne s’écrit en lecture seule |
| `tests/visuel-dessins-browser.cjs` | Les dessins prennent leurs couleurs dans les jetons (v1, évolution 25 e), sur l’unité fictive et un programme daté fictif, à 1 366 × 768, dans les deux thèmes : sur chaque page du menu, sur un chemin ouvert et sur « En direct » en relief, aucune couleur calculée d’un élément visible (texte, fond, bordure, contour, remplissage, trait, ombre, dégradé ; pseudo-éléments compris) n’est l’un des anciens bleus (`#0B1A2E`, `#0D2036`, `#0B6E99`, `#38BDF8`) ; chaque remplissage et chaque trait d’un dessin est la valeur d’un jeton ou un mélange de la feuille, sauf les zones libres du plan (leur couleur est une donnée du plan, `plan-editor.js`) ; un texte dans un dessin tient 4,5:1 sur le fond réellement dessous ; les classes ont leurs cinq couleurs de donnée ; les teintes de la scène en relief (`--dv-…`) sont définies, et aucune n’est un ancien bleu |
| `tests/captures-evolution-26-browser.cjs` | Les captures de contrôle des compagnies d’abord (v1, évolution 26 g), sur l’unité fictive, à 1 366 × 768 et 1 920 × 1 080, en clair et en sombre : l’accueil d’une unité vide, sans vols et complète ; le menu ; « Commandes » (la liste, l’ajout « comme une autre », le panneau d’une compagnie et ses couleurs, celui d’une commande fixe) ; « Contrôles » (« il ne manque que les vols » ; une compagnie non rattachée et une classe à compléter). Chaque capture : sa taille, le thème, la fenêtre et le menu qui ne défilent pas, aucun texte sous 13 px ; gardées hors du dépôt |
| `tests/accueil-guide-browser.cjs` | Le menu et l’accueil dans l’ordre du travail (v1, évolution 26 f) : l’accueil en tête du menu, « Régler » sans sous-groupes ; « Aller à… » trouve « Commandes » et l’accueil ; le guide d’une unité vide (« Ajouter une première compagnie » ouvre le panneau d’ajout), d’une unité sans vols (« il ne manque que les vols », son bouton vers « Programme des vols », tu par un point à corriger) et d’une unité complète |
| `tests/compagnies.test.cjs` / `tests/compagnies-liste-browser.cjs` | La liste des compagnies (v1, évolution 26 b) : sans liste, le même résultat et la même sauvegarde ; « En faire ma liste » ; avec une liste, les commandes de la liste, ni plus ni moins ; la feuille « Classes » ; les outils |
| `tests/commandes-page-browser.cjs` / `tests/compagnies-gestes.test.cjs` | « Commandes » (v1, évolution 26 c, d) : la liste, l’ajout « comme une autre », la classe « à compléter » et son point, le renommage, les couleurs, les commandes fixes ; chaque geste s’annule |
| `tests/compagnies-sans-vol.test.cjs` / `tests/compagnies-sans-vol-browser.cjs` | Une classe « avec des vols » sans vol ne se calcule pas (v1, retouche 40.1 a), sur l’unité fictive : une classe ajoutée par son panneau, qu’aucun vol ne porte, laisse la période rejouée par `outils/simuler-periode.cjs` la même, octet pour octet, et reste proposée ; une compagnie « Avec des vols » ajoutée avant tout import ne donne aucun lot ; une classe ajoutée à la main avant la liste se calcule comme avant ; une commande fixe se calcule comme à 211aa12 ; le classeur des équipes garde la classe dans la liste |
| `tests/compagnies-programme-browser.cjs` | « En faire ma liste » (v1, retouche 40.1 b, puis retouche 42.1 g) : une sauvegarde sans liste restaurée sur le programme d’exemple propose le geste (« 5 compagnies trouvées dans vos réglages ») ; sur un programme importé, le même point ; une compagnie des vols sans commande y est comptée, et la liste la garde |
| `tests/compagnies-services.test.cjs` / `tests/compagnies-services-browser.cjs` | Les services par compagnie, tous (v1, retouche 40.1 c), sur l’unité fictive à deux services par compagnie : « comme une autre » reprend l’équipe, les heures et les minutes de chaque case du modèle ; une compagnie hors de la liste n’a de lot dans aucun service, ses réglages restent ; « En faire ma liste » garde une compagnie qui n’a qu’une case « @ » |
| `tests/compagnies-defaire-browser.cjs` | Défaire défait tout (v1, retouche 40.1 d) : pour chacun des douze gestes sur les compagnies, le geste puis ↶ (ou le « Annuler » de sa notification) rend la sauvegarde d’avant, ↷ celle d’après, Ctrl Z de nouveau celle d’avant |
| `tests/commande-fixe-demo-browser.cjs` | Une commande fixe sur le programme d’exemple (v1, évolution 26 d, corrigée en g) : une compagnie « Fixe, sans vol » ne reçoit pas de vols d’essai, sa quantité est la sienne ; « Avec des vols », elle les reçoit |
| `tests/compagnies-fixes.test.cjs` | Les commandes fixes (v1, évolution 26 d), sans navigateur : sans commande fixe, le même résultat ; à l’heure et à la quantité de la ligne qu’elle remplace, le même résultat ; son heure ne change que ses lots ; un jour décoché |
| `tests/compagnies-import.test.cjs` / `tests/import-rattache-browser.cjs` | L’import qui rattache (v1, évolution 26 e) : une compagnie inconnue ne crée aucune commande et donne son point ; « L’ajouter », « La rattacher à… », « L’ignorer », et « Annuler » ; sans liste, l’import d’avant |
| `tests/services-par-compagnie-depart.test.cjs` | Un service par compagnie ne travaille que pour une compagnie qui part (v1, évolution 27 a), sur l’unité fictive de `tests/depart-par-compagnie-fictif.cjs` : une compagnie sans départ dans la journée n’a ni lot ni travail dans aucun service par compagnie ; un départ fixe compte ; un jour avec des départs, la case est la même ; la page propose toujours la case ; « Contrôles » le dit en information |
| `tests/commande-fixe-camion-plonge.test.cjs` / `tests/commande-fixe-depart-browser.cjs` | « Part en camion » et « Revient à la plonge » (v1, évolution 27 b) : les deux cochées, le résultat d’avant ; décochées, ni handling ni camion, rien à la plonge ; la préparation ne change pas ; dans la page, le panneau et son clavier, la sauvegarde, « Annuler », « Avec des vols » |
| `tests/vols-fixes.test.cjs` / `tests/vols-fixes-browser.cjs` | Le nombre de vols ne compte pas les départs fixes (v1, évolution 27 c) : la Synthèse et sa courbe, « Programme des vols » (le mot « fixe »), « Vols », l’accueil, « Contrôles », la Période, « Comparer » ; sans commande fixe, le texte lu de ces pages est celui d’avant |
| `tests/vols-enregistres.test.cjs` | Les vols restent (v1, évolution 30 a), en Node : l’entrée d’un programme (une ligne par vol) et d’un export de l’ERP fictif (une fiche par livraison, moins de 400 Ko pour vingt mille lignes, aucun champ de prix), relues à l’identique de l’import ; la validation, qui dit quoi corriger ; `lire`, `ecrire`, `retirer` sous le nom d’entrée donné ; l’écriture refusée ; la marque des prix sur les 1 000 millisecondes de l’heure de l’import (évolution 48 a) |
| `tests/vols-restent-browser.cjs` | Dans la page (v1, évolution 30 a), sur l’unité fictive : un programme daté importé puis une actualisation (mêmes vols, même jour, même résultat) ; un second import et ↶ ; « Retirer les vols » et ↶ ; une règle d’import changée après l’import ; deux onglets ; l’écriture refusée faute de place ; un export fictif de vingt mille lignes, relu après une actualisation puis après la fermeture du navigateur |
| `tests/zero-vol-browser.cjs` | Dans la page (v1, évolution 30 b) : ouverture sans programme, 0 vol sur chaque page du menu, le message des pages « Lire » et son bouton, aucune erreur de page ; une commande fixe à 0 vol, ses lots et eux seuls, que la Synthèse montre (retouche 44.1) ; « Charger des vols d’exemple » (visible à 0 vol seulement), dits « vols d’exemple », gardés après une actualisation, hors de la liste des compagnies |
| `tests/vols-sauvegarde.test.cjs` | La sauvegarde porte les vols (v1, évolution 30 c), en Node : le texte du fichier (sans vols : celui d’avant, à l’octet près ; avec : l’entrée, la dernière, une ligne par vol) ; les vols d’une sauvegarde, relus à ses règles d’import ; une entrée fausse refusée ; les outils avec la seule sauvegarde rendent ce qu’ils rendent avec la sauvegarde et le fichier des mêmes vols ; sans l’un ni l’autre, ils le disent et s’arrêtent |
| `tests/vols-sauvegarde-browser.cjs` | Dans la page (v1, évolution 30 c), sur l’unité fictive : une sauvegarde d’avant restaurée dans un navigateur vide puis exportée, rendue à l’octet près hors la date ; « Tout sauvegarder » (le site et ses vols) et « Exporter sans les vols » (le site seul) ; vidé puis restauré : mêmes vols, même jour, même résultat, même fichier ; un fichier sans vols garde les vols chargés, la notification le dit ; un fichier avec vols les remplace ; une entrée fausse refuse le fichier ; la page de secours ; `simuler-periode` avec le seul fichier exporté |
| `tests/classeur-apprentissage.test.cjs` | Le classeur des mois passés (v1, évolution 32 b ; son nom depuis l’évolution 45 d : le Lisez-moi, un classeur à l’ancien titre et à l’ancien nom relu de même) : le modèle relu vide ; heures standard = réalisées − supp ; la cellule vide ; chaque refus ; les formats mêlés ; le format d’avant, octet pour octet ; l’export de l’ERP par mois |
| `tests/mois-appris.test.cjs` | Les mois appris (v1, évolution 32 c et f) : chaque geste et ce qu’il rend ; l’entrée abîmée ; le refus faute de place ; les vols relus aux règles du moment ; la place (douze mois et un programme sous 4,5 Mo) ; l’entrée dans le fichier de sauvegarde |
| `tests/apprentissage-fictif.cjs` | Des mois passés fictifs : la feuille « Heures » (quarante rôles inventés), l’export fictif d’un mois, et les heures d’un réel fabriqué d’après le travail simulé de l’unité de l’évolution 17, à un facteur connu près ou sans lien avec lui |
| `tests/apprendre-calage.test.cjs` | Apprendre un calage (v1, évolution 32 d) : un facteur connu retrouvé, le verdict qui tient ; des heures sans lien, qui ne tient pas ; des mois non consécutifs ; le déterminisme ; l’outil rend ce que rend la chaîne `simuler-periode` puis `caler-periode` |
| `tests/calages-gardes.test.cjs` | Les calages gardés (v1, évolution 32 e) : chaque geste ; le vingt et unième refusé ; la signature (ce qui la change, ce qui ne la change pas) ; la reprise ; une entrée abîmée ; le navigateur sans place |
| `tests/calage-sauvegarde-browser.cjs` | Dans la page (v1, évolution 32 f) : les deux exports avec et sans les nouvelles entrées ; la restauration ailleurs ; une sauvegarde d’avant ; les restaurations sans mois appris et sans calages gardés ; une entrée fausse refusée |
| `tests/regroupement-livraisons.test.cjs` | Un seul regroupement des livraisons (v1, évolution 32 g) : les mêmes entrées enregistrées et les mêmes vols relus qu’avant, sur l’export fictif réaliste et les exports des tests, et la même période jouée |
| `tests/vols-origine-browser.cjs` | Dans la page (v1, évolution 30 d), sur l’unité fictive : la barre du haut dit « aucun vol », « vols d’exemple » ou « vols importés le JJ/MM », à côté de l’état de sauvegarde ; un clic mène à « Programme des vols », depuis l’accueil comme depuis une page de « Lire » ; le mot reste après une actualisation ; un import ou un retrait rendent « Non sauvegardé », l’export complet « Sauvegardé », pas l’export du site seul ; changer de jour ne compte pas ; 13 px, 24 px de haut, 4,5:1 dans les deux thèmes ; à 1 100 et 1 024 px seule la date se retire |
| `tests/commandes-fixes-seules-browser.cjs` | À 0 vol, une commande fixe se lit (v1, retouche 44.1), sur l’unité fictive et une compagnie « Fixe, sans vol » : chaque page de « Lire » montre son contenu, sans le message, sans erreur ni défilement, avec les chiffres de la journée calculée ; la barre du haut dit « commandes fixes seules », avec son infobulle, de la couleur de « aucun vol » ; 0 vol, « Charger des vols d’exemple », l’accueil et « Contrôles » comme avant ; l’unité garde sa sauvegarde, réexportée identique à la date près ; retirée ou sans jour, le message revient, ↶ la remet ; un import, puis « Retirer les vols » ; le mot à 1 100 et 1 024 px |
| `tests/charte-fixes-seules-browser.cjs` | La charte sur les pages de « Lire » à 0 vol avec une commande fixe (v1, retouche 44.1), dans les deux thèmes : les mesures des tests de la charte (pages-menu, caramel-action, finition, focus, defilement, charte-budget), lues dans leurs fichiers ; chaque budget dans sa dette. Deux écarts d’avant la retouche, nommés, se vérifient aussi avec des vols tous à l’heure |
| `tests/captures-retouche-44-1-browser.cjs` | Les captures de contrôle de la retouche 44.1 (v1), sur l’unité fictive, aux deux tailles et dans les deux thèmes : la Synthèse et le Planning à 0 vol avec une commande fixe, la barre du haut qui dit « commandes fixes seules » ; chaque capture vérifiée ; gardées hors du dépôt (`$ORY_CAPTURES`) |
| `tests/captures-evolution-30-browser.cjs` | Les captures de contrôle de l’évolution 30 (v1), sur l’unité fictive, aux deux tailles et dans les deux thèmes : chaque page de « Lire » à 0 vol (le message et son bouton), « Programme des vols » à 0 vol, avec des vols d’exemple, avec des vols importés, la barre du haut dans ses trois états ; chaque capture vérifiée (taille, thème, ce qu’elle montre, rien ne déborde) ; gardées hors du dépôt (`$ORY_CAPTURES`) |
| `tests/vols-exemple.cjs` / `tests/export-fictif.cjs` | Utilitaires de test (v1, évolution 30) : le premier charge les vols d’exemple pour un test qui comptait sur eux à l’ouverture (l’entrée « vols d’exemple », posée avant chaque ouverture de la page tant qu’aucun programme n’est enregistré) ; le second fabrique un export de l’ERP fictif de taille réaliste (vingt mille lignes par mois, avec des colonnes de prix que rien ne doit garder), et sa marque des prix, ancrée depuis l’évolution 48 (a) : « .77 » ou « .33 » au bout d’un nombre, jamais des millisecondes |
| `tests/commandes-attente.test.cjs` / `tests/commandes-attente-browser.cjs` | Deux retouches de « Commandes » (v1, évolution 27 d) : sur une unité sans liste et le programme d’exemple, « + Ajouter une compagnie » et les gestes du panneau d’une compagnie, sans message qui attend l’import (depuis la retouche 42.1 g ; avant, le message de « Contrôles » à leur place) ; « Comme une autre compagnie » propose la compagnie qui a le plus de commandes |
| `tests/liste-reglages.test.cjs` / `tests/liste-reglages-browser.cjs` | La liste se fait sur les réglages (v1, retouche 42.1 g), sur l’unité fictive et des compagnies fictives que seuls les réglages nomment : les équipes, les chemins et les temps par vol propres, les classes ajoutées, les services par compagnie ; jamais une classe retirée ni une compagnie du seul programme d’exemple ; le point de « Contrôles » (« N compagnies trouvées dans vos réglages »), « En faire ma liste » et « + Ajouter une compagnie » dès la restauration ; sur le programme d’exemple, « Commandes » ne montre que les commandes de la liste à venir ; ↶ défait le geste en un pas ; avec un programme daté importé, la période rejouée par `outils/simuler-periode.cjs` est la même, octet pour octet, et la liste ne diffère que par ce que seul le programme porte ; une unité à liste la garde telle quelle (restauration, import) |
| `tests/commandes-fiche-liste-browser.cjs` / `tests/commandes-grande-liste-fictive.cjs` | La liste lisible à côté de la fiche (v1, retouche 42.1 h), sur une grande liste fictive (treize compagnies, plus de trente commandes), à 1 366 × 768 : fiche ouverte, trois colonnes, aucun texte coupé, la liste ne défile pas de côté, le budget de la charte tenu ; fiche fermée, cinq colonnes |
| `tests/planning-commande-browser.cjs` | « Ouvrir la commande » (v1, retouche 42.2), sur l’unité fictive et trois jours de vols datés fictifs : dans le panneau d’une barre du Planning, sous « Ouvrir l’équipe », un bouton par commande de la liste que porte la barre (« Ouvrir la commande », ou la commande nommée quand il y en a plusieurs), aucun pour une barre sans commande ; chacun ouvre « Commandes » sur la bonne fiche, depuis le récap des temps aussi |
| `tests/captures-evolution-27-browser.cjs` | Les captures de contrôle de l’évolution 27 (v1, e), sur l’unité fictive, à 1 366 × 768 et 1 920 × 1 080, en clair et en sombre : le panneau d’une compagnie fixe et ses deux cases, « Commandes » sur une unité sans liste et le programme d’exemple, la Synthèse d’un jour avec une commande fixe. Les captures restent hors du dépôt (`$ORY_CAPTURES`, ou un dossier temporaire) |
| `tests/commandes-liste.test.cjs` / `tests/commandes-liste-browser.cjs` | « Commandes » montre la liste (v1, évolution 28 a), sur l’unité fictive et trois jours de vols fictifs : une rangée par classe de la liste ; un jour où une compagnie ne vole pas, ses rangées restent, « aucun vol ce jour » ; le compte et l’état de chaque commande ne changent pas d’un jour à l’autre |
| `tests/compagnies-fixes-programme.test.cjs` / `tests/fixes-programme-browser.cjs` | Une compagnie fixe ne regarde plus le programme (v1, évolution 28 b) : ses lignes de départ ne comptent ni pour la quantité, ni pour l’heure, ni pour les jours ; rattachées, comptées à part à l’import ; repassée « Avec des vols », elles comptent de nouveau ; sans compagnie fixe, le même résultat |
| `tests/camion-sans-chargement.test.cjs` / `tests/camion-sans-chargement-browser.cjs` | « Part en camion », un seul réglage (v1, évolution 28 c) : la case et la ligne « Compagnies sans chargement » se suivent, chacune un seul pas ; une sauvegarde d’avant (`camion: false`) se lit sur la ligne |
| `tests/commande-fiche.test.cjs` / `tests/commande-fiche-browser.cjs` | La fiche d’une commande (v1, évolution 28 d), sur l’unité fictive : une rangée par étape ; le temps par vol se lit dans la fiche, dans le récap et dans la fiche du service ; une étape « à compléter » ; changer de chemin ; copier, retirer, comparer ; chaque geste se défait en un pas ; sans geste, la même sauvegarde |
| `tests/commandes-recap.test.cjs` / `tests/commandes-recap-browser.cjs` | Le récap des temps (v1, évolution 28 e), sur l’unité fictive : les deux vues ; une rangée par commande de la liste, dans son ordre ; les valeurs sont celles des fiches ; une valeur changée dans le récap se lit dans la fiche de la commande et dans celle du service ; l’entrée de « Services et équipes » et « Aller à… » y mènent ; un jour sans vol, « aucun vol » |
| `tests/captures-evolution-28-browser.cjs` | Les captures de contrôle de l’évolution 28 (v1, f), sur l’unité fictive, à 1 366 × 768 et 1 920 × 1 080, en clair et en sombre : la fiche d’une commande complète, une fiche avec une étape « à compléter », la fiche d’une commande fixe, « Commandes » un jour où une compagnie ne part pas, le récap des temps ; depuis la retouche 42.1, « Contrôles » et « Commandes » sur une unité sans liste, et la fiche ouverte sur la grande liste fictive. Les captures restent hors du dépôt (`$ORY_CAPTURES`, ou un dossier temporaire) |
| `tests/charte-budget-browser.cjs` / `tests/charte-couleurs.test.cjs` / `tests/charte-dette.json` | La charte tenue par des tests (v1, évolution 26 a) : le budget d’une page (règle 8) et aucune couleur écrite en dur (règle 12) ; l’écart d’avant relevé dans `charte-dette.json`, qui ne peut que baisser ; depuis l’évolution 35, la règle 8 réécrite (les listes, les gestes d’une rangée), et `charte-dette.json` ne porte plus aucune page |
| `tests/captures-evolution-25-browser.cjs` | Les captures de contrôle du nouveau visuel (v1, évolution 25 g), sur l’unité fictive et un programme daté fictif, à 1 366 × 768 et 1 920 × 1 080, en clair et en sombre : chaque page du menu (« En direct » en relief), « En direct » à plat, l’accueil de l’application (son bandeau au fond du menu), la fiche d’un service par compagnie avec des champs saisis et des champs vides, le tableau de tous les temps par vol (une compagnie dépliée), un chemin ouvert, la carte « Couleurs des compagnies » dépliée, une notification avec « Annuler », une question, la palette « Aller à… », la page d’entrée. Chaque capture est vérifiée : sa taille, le fond de la page et celui du menu pour le thème, ce qu’elle doit montrer, la fenêtre qui ne défile pas, aucun texte sous 13 px (12 px à l’écran dans un dessin). Les captures restent hors du dépôt (`$ORY_CAPTURES`, ou un dossier temporaire) |
| `tests/ouvrir-sans-changer-browser.cjs` | Ouvrir une page ne change jamais le résultat (v1, correction 24 a), sur l’unité fictive et un programme daté fictif, à 1 366 × 768 : après le chargement, puis une fois la période simulée, puis après un réglage, toutes les pages du menu une à une (sections dépliées, survol), chaque onglet de « Détails » et du Planning (jours de travail, échelles, rangées), dans l’ordre puis dans l’ordre inverse — le résultat champ par champ, les réponses de la Synthèse, chaque entrée de la sauvegarde et la révision des données sont les mêmes avant et après ; un recalcul rend le même résultat sans rien écrire ; un réglage, lui, les change |
| `tests/etat-sauvegarde.test.cjs` | `etat-sauvegarde.js` sans navigateur (v1, correction 24 b) : la mémoire relue (absente, abîmée), celle d’un navigateur d’avant, les trois états et leurs mots (l’heure, la date un autre jour), ce qui compte comme un changement (un réglage oui ; l’effectif calculé reporté et les commandes d’une équipe « par compagnie » non) ; `stockage.js` signale chaque donnée vraiment écrite ; la page de secours a les neuf entrées de « Tout sauvegarder », dans l’ordre, et reste autonome |
| `tests/etat-sauvegarde-browser.cjs` | L’état de sauvegarde dans la page (v1, correction 24 b), sur l’unité fictive et un programme daté fictif, à 1 366 × 768 : première visite « Jamais sauvegardé » sans question ; restaurée « Sauvegardé à HH:MM », et le reste après un import de vols, un autre jour, des pages ouvertes, un thème, une section ; un réglage → « Non sauvegardé depuis HH:MM », l’écouteur de fermeture posé une seule fois, la question du navigateur au rechargement et en quittant le site, pas en lecture seule ; « Tout sauvegarder » par la barre du haut (sans changer de page) et par « Fichiers » → « Sauvegardé », le même fichier octet pour octet à la date près ; sous un navigateur piloté, jamais d’écouteur ; la page de secours rend les neuf entrées ; le bouton à 13 px, 24 px de haut, 4,5:1 et 3:1 dans les deux thèmes, son mot gardé à 1 100 px |
| `tests/travail-couleur-browser.cjs` | Un état, une couleur (v1, correction 24 c), sur l’unité et les vols fictifs, à 1 366 × 768, dans les deux thèmes : `--ds-travail` vaut `--ds-d1` et n’est pas l’accent, son texte s’y lit à 4,5:1 ; « En direct » à plat (la légende, les zones au travail, en attente, finies ; le nom du service à 4,5:1 sur chaque zone colorée ; les pastilles du panneau) ; en relief (la légende, le jeton des personnages, la courbe du temps, la courbe de charge d’un service et sa clé) ; le Planning (la courbe, les barres, leurs clés, le trait d’un lot, l’étiquette d’une barre) ; la Synthèse ; la même couleur calculée dans le Planning et dans « En direct » ; aucun élément qui dit « au travail » n’a la couleur de l’accent |
| `tests/caramel-action-browser.cjs` | Le caramel pour l’action seule (v1, correction 24 d), sur l’unité fictive et un programme daté fictif, à 1 366 × 768, dans les deux thèmes : sur chaque page du menu, « En direct » à plat, la fiche d’un service et celle d’une équipe, au plus un bouton au fond de l’accent (« Contrôles » à part) ; « Simuler la période » plein dans « Période » seulement, une fois, et bouton de carte dans la barre ; « Importer des vols », « Rejouer », « + Ajouter une équipe » pleins ; « + Ajouter un service » et « + Ajouter un chemin » en boutons de carte (fond de carte, trait, 13 px, 24 px de haut) ; « Contrôles » : plein pour le premier bouton d’un point bloquant, boutons de carte pour les autres points ; aucun lien n’a la couleur de l’accent au repos — l’encre du texte, souligné du trait fin — et passe à l’accent, texte et trait, au survol et au focus |
| `tests/barre-une-ligne.test.cjs` | L’étiquette d’état de la barre « Journée de vols » sans navigateur (v1, correction 24 e) : « période non simulée », « période simulée », « période à relancer », « simulation en cours, 12 sur 30 » ; la barre n’a plus de bouton pour simuler ni annuler, la page « Période » a le seul |
| `tests/barre-une-ligne-browser.cjs` | La barre « Journée de vols » sur une ligne (v1, correction 24 e), sur l’unité fictive et un programme daté fictif, à 1 366 × 768 : sur chaque page qui la porte et dans ses trois états, une ligne, 44 px au plus, le libellé, ‹, la liste, ›, l’étiquette, « La période → », sans bouton « Simuler la période » ; la phrase entière en infobulle et en texte lu, et écrite dans « Période » ; 13 px au moins, la fenêtre ne défile pas, la barre d’un bord à l’autre ; « En direct » en relief (panneau ouvert, fermé) et à plat : rien de coupé dans l’en-tête, la liste de la journée entière, rien ne se recouvre ; la bande des chiffres cumulés passe sur deux lignes ; le tableau de la Synthèse montre au moins quatre services |
| `tests/listes-plates-browser.cjs` | Des listes plates, moins de cadres (v1, correction 24 f), sur l’unité et les vols fictifs, à 1 366 × 768 : au plus 6 cadres ombrés sur « Services et équipes », « Chemins » et « Réglages » ; leur liste de gauche plate (un cadre par suite de rangées, des rangées qui se touchent, un trait fin, aucune ombre, la hauteur d’avant, l’icône et la pastille d’état) ; la rangée choisie au fond pâle de l’accent avec un trait d’accent de 3 px à gauche, et celle qu’on choisit ensuite ; « Stocks et retours » sur le fond de la page, son tableau dans une carte ; le Planning au fond de la carte, un trait fin entre deux équipes, plus de beige ; le menu (deux titres de bloc en 600, trois sous-titres en 400, leurs entrées en retrait, la version au bas du menu, lisible et copiable, le texte lu inchangé hors sa place) ; le fil du haut sans mot répété |
| `tests/rien-de-coupe-browser.cjs` | Rien de coupé (v1, évolution 46 c), sur les deux unités fictives, dans les deux thèmes, à 1 366 × 768 : chaque page qui porte la barre « Journée de vols », panneau fermé puis ouvert (le « ? », le panneau d’un point de « Contrôles », « En ce moment ») : ses éléments dans la barre, aucun texte plus large que sa boîte, « La période → » dessous et à droite quand la place manque ; la liste de « Services et équipes », « ? » fermé et ouvert : la mention « Prépa + Montage, d’un bloc » entière, son infobulle |
| `tests/couleurs-panneau-browser.cjs` | Les couleurs des compagnies : douze teintes refaites, un petit panneau pour choisir (v1, correction 24 g), sur l’unité fictive, à 1 366 × 768 : dans le panneau, les vingt-quatre teintes de la demande, dans l’ordre, et le texte d’une pastille à 4,5:1 sur chacune, en clair et en sombre ; la carte dépliée — une rangée par compagnie, sa pastille (un bouton) et « automatique » ou « gardée », au plus 30 boutons visibles avec 12 compagnies, panneau ouvert ; le panneau — ancré à la pastille, dans la fenêtre, douze boutons radio dans un groupe, la teinte du moment cochée et le focus sur elle ; les flèches, Début et Fin ne choisissent rien ; Échap ferme et rend le focus à la pastille ; Entrée ou un clic choisit, ferme, rend le focus ; un clic ailleurs, un second clic sur la pastille ou la carte repliée ferment aussi ; un choix au clavier ou à la souris écrit l’entrée d’avant cette correction pour le même rang, octet pour octet ; un choix gardé prend la nouvelle teinte de son rang ; repliée, avec 3, 12 et 20 compagnies, à 1 366 et à 1 024 px : aucune pastille coupée, rien ne dépasse, « + n » pour celles qui ne tiennent pas ; la pastille sur les compagnies à cocher de la fiche d’une équipe |
| `tests/inhabituel.test.cjs` | `inhabituel.js` sans navigateur (v1, correction 24 h) : les deux seuils de la demande, écrits une seule fois ; un temps par vol inhabituel au-dessus de 24 heures, pas à 24 ni en dessous ; une équipe inhabituelle au-dessus de 200 personnes, pas à 200 ni en dessous ; sans valeur lisible, rien ; la phrase de l’avis ; la notification de la saisie complétée sans rien perdre |
| `tests/finition-browser.cjs` | Finition (v1, correction 24 h), sur l’unité fictive et un programme daté fictif : « Tous les temps par vol » défilé de 500 px (à 1 024 × 768) — « Compagnie · classe », les têtes de rangée et le total restent à gauche, chaque cellule de la deuxième rangée d’en-tête part avec sa colonne, rien ne recouvre le coin ; une valeur inhabituelle — 201 personnes dans une équipe, 24,5 h par vol dans la fiche d’un service, 30 h dans le tableau — est prise, dite (« valeur inhabituelle, à vérifier ») avec « Annuler », qui la défait ; 200 personnes, 24 h et 23,5 h : rien ; une saisie qui a sa notification la garde, complétée ; aucune cible de moins de 24 px sur les pages du menu, deux fiches de service et une fiche d’équipe, hors cases et boutons radio (le lien d’évitement : caché sans focus, 24 px avec) ; « Dans l’ordre », à 1 366 et à 1 024 px : rien ne dépasse, aucune commande coupée, un lot trop long passe à la ligne entre deux commandes |
| `tests/captures-correction-24-browser.cjs` | Les captures de contrôle des retouches du visuel (v1, correction 24 i), sur l’unité fictive et un programme daté fictif, à 1 366 × 768 et 1 920 × 1 080, en clair et en sombre : la barre du haut dans ses trois états de sauvegarde (« Jamais sauvegardé », « Sauvegardé à… » après un clic sur l’état, « Non sauvegardé depuis… » après un réglage), « En direct » en relief et à plat, la Synthèse, « Période » simulée (un seul bouton plein), « Services et équipes », « Chemins », « Réglages », « Stocks et retours », le Planning, « Contrôles » (le bouton d’un point bloquant plein, celui d’un point à corriger en bouton de carte), la carte « Couleurs des compagnies » repliée, dépliée et son panneau ouvert, le tableau de tous les temps défilé à droite (seule la colonne des compagnies figée) ; chaque capture vérifiée : sa taille, le thème, la fenêtre qui ne défile pas, aucun texte sous 13 px (12 px à l’écran dans un dessin) ; 68 captures, gardées hors du dépôt (`$ORY_CAPTURES`, sinon un dossier temporaire) |
| `tests/ds.test.cjs` | La largeur estimée d’une étiquette, l’heure du trait (minutes, la veille négative, rien sinon) ; v1 et v2 portent le même `ds.js` |
| `tests/synthese-browser.cjs` | La synthèse (v1 et v2) : les mêmes nombres qu’avant, recalculés depuis les indicateurs comme l’ancienne synthèse les écrivait ; quatre cartes avec un handling, Vols · Commandes · Équipes, le problème des commandes sans équipe ; chaque carte et chaque ligne mènent à leur page ; la comparaison A/B et son écart signé, fléché, coloré |
| `tests/secours-browser.cjs` | Un démarrage resté en plan ouvre la page de secours ; elle rend les données en sauvegarde, repart sans les cases, puis les remet |
| `tests/recap-cases-browser.cjs` | Récap des cases : une ligne par case, tâche unique / à la suite / ensemble, départ et jour modifiables, chercher, fichier de paramétrage exporté puis réimporté — en version 1, depuis l’évolution 22 (b2) : le tableau « Ses équipes » de chaque service, l’ordre des commandes dans la fiche de l’équipe (à la suite, ensemble), l’heure et le jour réglés dans sa fiche, le classeur « Équipes et horaires » exporté puis réimporté depuis « Fichiers », une commande qui mène à son chemin |
| `tests/robot-browser.cjs` | Le Robot : service créé et rattaché au Montage, remplace le Montage sur TX, CRL et FBU Économie (une fois), une case Robot, plateaux ÷ débit, débit et effectif dans le récap et la fiche |
| `tests/robot-calcule-browser.cjs` | Le robot calculé dans la page (v1, banc d’essai, évolution 9) : sous le Montage, son effectif saisi et son débit au récap ; ses heures par vol saisies dans Barème, il se calcule (au moins son minimum), « calculé » dans sa fiche, ses heures par vol au récap, sa ligne à la même durée ; « Constant (saisi) » rend son effectif ; le barème exporté lui donne ses lignes ; après rechargement, le même calcul ; ses heures par vol retirées, son effectif saisi revient ; chaque étape attend son effet, pas un délai (correction 18 c) |
| `tests/calage-browser.cjs` | Ce qui reste de « Réel et calage » (v1, banc d’essai, évolution 11) : les vacations longues — la présence et la présence au contrat de l’encadrement et d’une équipe, saisies dans la page (depuis l’évolution 49, la sauvegarde fictive leur donne une valeur, qui montre leurs champs ; « changer » montre la présence de l’encadrement) ; une présence illisible refusée sous son champ ; les heures sup d’office dans la période et dans son classeur. Depuis l’évolution 32, le reste de ses parcours est celui de `tests/calage-page-browser.cjs`, `tests/calage-groupe-browser.cjs` et `tests/periode-calage-browser.cjs` |
| `tests/calage-page-browser.cjs` | La page « Calage » (v1, évolution 32, seconde moitié), sur l’unité fictive de `tests/calage-17-fictif.cjs` et un classeur standard fictif de trois mois, à 1 366 × 768 : « Ajouter des mois » et ses deux cases écartées ; « Nouveau calage », « Arrêter », « Garder ce calage », utilisé ; utiliser « Aucun », renommer (un nom vide ou trop long refusé), un groupe ouvert puis le retour ; un temps par vol changé, « à refaire », refait à sa place ; supprimer un calage, retirer un mois ; ↶ et ↷ pour chacun ; le clavier ; la charte (budget sans dette, un bouton plein, la fenêtre qui ne défile pas, 13 px) dans les deux thèmes, sur chaque écran |
| `tests/calage-groupe-browser.cjs` | Le détail d’un groupe de rôles dans la page « Calage » (v1, évolution 32, seconde moitié), sur l’unité fictive de `tests/calage-17-fictif.cjs` : un fichier d’heures d’avant ajouté par « Ajouter des mois » ; le calage appris, celui du module ; la formule, le statut, les mois, le nuage et les formules essayées de chaque groupe, ceux du module ; « Appliquer aux temps par vol » et « Annuler » à l’identique ; « Exporter la comparaison », le classeur du module ; écarter un jour, le remettre ; le rejeu avec un planning fictif (un planning refusé, sa ligne nommée), sa comparaison, celle du module ; « Caler le travail », arrêté puis jusqu’au bout ; le planning ne se garde pas |
| `tests/periode-calage-browser.cjs` | « Période » lit le calage utilisé (v1, évolution 32, seconde moitié) : sans calage, « Aucun calage : le calcul tel quel → » et rien de calé ; un calage utilisé, sa ligne, la courbe du réel et l’effectif prévu (dans « Période », son classeur et la Synthèse) égaux au module ; un temps par vol changé, « à refaire » ; la reprise de la politique d’avant, une fois, et une sauvegarde d’avant restaurée |
| `tests/calage-controles-browser.cjs` | « Fichiers » et « Contrôles » mènent à la page « Calage » (v1, évolution 32, seconde moitié) : la rangée « Classeur des mois passés » (évolution 45 d), son lien « Dans Calage → » vers « Ajouter des mois », son classeur vide (le modèle de la page) ; dans « Contrôles », les cases écartées d’un mois, un rôle sans groupe, un mois sans ses vols, le calage utilisé à refaire (ce qui a changé), chacun avec le bouton qui ouvre son panneau |
| `tests/calage-regles-browser.cjs` | Un calage gardé est « à jour » (v1, retouche 50b.1), sur une unité fictive qui a ses propres règles d’import (`tests/calage-17-fictif.cjs`, `sauvegardeAvecRegles`), à 1 366 × 768 : à jour dans la page « Calage », « Période » et « Contrôles », avant et après une actualisation ; une règle d’import changée dans « Programme des vols » : « à refaire : les règles d’import ont changé », partout ; remise : à jour ; l’outil `outils/apprendre-calage.cjs`, sur « Tout sauvegarder » et le même classeur, rend la signature de la page ; un calage gardé avant la retouche est à jour |
| `tests/fichiers-remise-browser.cjs` | La carte « Sauvegarder tout votre travail » de « Fichiers » (v1, retouche 50b.1), sur l’unité fictive de `tests/calage-17-fictif.cjs` et un classeur standard fictif de trois mois, à 1 366 × 768 : la place prise, un seul nombre, qui grandit quand des mois s’ajoutent ; « Sans les vols : ni les mois passés. » ; « Remettre l’outil à zéro » : la question, ses trois boutons (le seul plein d’abord), le clavier sur « Annuler », « Annuler » et Échap n’effacent rien ; « Remettre à zéro sans sauvegarder » : l’outil repart comme au premier jour, le tiroir de la version 2 et une entrée d’un autre site restent ; en deux temps (évolution 33) : « Tout sauvegarder » télécharge le fichier (avec les mois passés) et la question reste ouverte, dit l’heure, son bouton plein devient « Remettre à zéro », « Annuler » ne vide rien ; le budget de la question aux deux temps ; grisé en « Lecture seule », avec la raison de « Restaurer un fichier » |
| `tests/recap.test.cjs` | Récap des man-minutes : d’où vient chaque valeur, totaux, fichier de paramétrage (aller-retour sans changement, grosses modifications, erreurs), ligne récap par compagnie (armement) |
| `tests/recap-browser.cjs` | Équipes › Minutes de travail : une ligne par commande, modifier / vider une case, sur la journée, chercher, export puis import — en version 1, depuis l’évolution 22 (b2) : la vue d’ensemble a quitté l’écran ; une ligne par commande dans son classeur (« Fichiers »), une valeur propre à une commande posée et retirée dans la fiche du service, « Annuler », le classeur exporté, modifié, réimporté, l’effectif lu dans sa feuille « Personnes » ; depuis la correction 23 (g), « Aller à… › Temps par vol » ouvre le tableau « Tous les temps par vol » (avant : la section d’une fiche) |
| `tests/recap-compagnie-browser.cjs` | Minutes de travail et armement (v1 et v2) : un bloc par compagnie, sa ligne total en tête (somme de ses classes), classes repliables, minutes par vol modifiables (reliées à la fiche de l’armement), retour à la valeur commune, effectif, Annuler, sur la journée, recherche — en version 1, depuis l’évolution 22 (b2) : les minutes par compagnie dans la fiche de l’armement (valeur propre, valeur de toutes les compagnies, retour à la commune en vidant le champ, « Annuler »), sans vols du jour ni heures sur la journée |
| `tests/chemin-choisi.test.cjs` | Choisir le chemin d’une commande (v1 et v2) : liste des chemins, flux choisi, retour au flux de sa classe, chemin à part qui devient partagé |
| `tests/chemin-choisi-browser.cjs` | Le chemin d’une commande dans une liste (v1 et v2) : « Qui suit quel chemin » (Chemins de production) et « Chemin suivi » (Chemin d’une commande) ; un flux créé de toutes pièces se choisit, le calcul le suit ; un chemin à part choisi devient partagé, et c’est dit |
| `tests/vue-ensemble-browser.cjs` | Chemins lisibles avec beaucoup de services (v1 et v2 ; en v1, depuis l’évolution 22 c, la liste des chemins de « Chemins » tient lieu de Vue d’ensemble, et les diagrammes sont les mêmes) : Vue d’ensemble (une colonne par flux, une ligne par service par étape, pastilles, case vide qui fait passer un flux puis Annuler, pastille qui ouvre le flux sur ce service), diagramme en étapes (de haut en bas, bandes, sans défilement de côté), chaîne éclairée au survol, « En ligne » retenu pour tous les diagrammes |
| `tests/defilement-browser.cjs` | La page entière ne défile jamais, seule la vue (v1 et v2) : fiche Plonge avec son équipe, molette sur la fiche puis sur l’en-tête (qui reste en place), jamais bloqué en bas : descendu sur la fiche, on remonte la souris sur la liste de gauche (Services et équipes, Chemin d’une commande), la Liste des services et chaque service de Services et équipes, aucun « piège à molette » (zone qui garde la molette dans une zone qui défile, bloquant sous Firefox et Safari), le tableau des Minutes de travail qui garde sa place quand on valide un temps, toutes les pages du menu, chaque fiche de service |
| `tests/plonge-equipes-browser.cjs` | Une équipe de plonge en plus (v1 et v2) : le bouton reste quand la plonge a son équipe ; « Plonge matin » au premier retour sans équipe, qui lave comme la première ; sa fiche en haut, le curseur dans son heure, la notification avec « Annuler » ; le matin lave les retours du matin, chaque vol une fois, un tunnel un vol à la fois ; la frise aux règles des graphiques (ds-graphique, data-info, d1, attente) ; l’heure au clavier ; le mode de lavage pour toute la plonge ; rien d’autre n’est écrit |
| `tests/equipe-plonge.test.cjs` | L’équipe de plonge en plus : même façon de laver, mêmes tunnels et temps (une copie), sans les arrêts de l’autre ; au premier retour sans équipe, au quart d’heure, sinon juste avant la première ; son nom dit son moment, libre dans le service ; la veille et le lendemain ; au débit ; le calcul à deux équipes |
| `tests/plonge-equipes.test.cjs` | Une plonge par vol à plusieurs équipes : chaque vol lavé une fois ; un tunnel du même nom est la même machine (un vol à la fois quand les postes se chevauchent), un autre nom une autre ; plonge mêlée signalée ; 150 journées au hasard, v1 et v2 |
| `tests/plonge-jour-browser.cjs` | La plonge se règle sur l’arrivée des retours (v1 et v2) : veille / jour / lendemain de l’arrivée, frise des retours face aux équipes, ce qui arrive sans personne, une équipe J+1 qui lave le soir (rien ne reste sale), tableau des horaires, rechargement |
| `tests/saisie-browser.cjs` | Ce qu’on tape n’est jamais perdu (v1 et v2) : un rendu arrive au milieu de la saisie d’une heure, de personnes, de minutes par vol — il attend, rien ne se perd, et tout est retenu à la validation ; un champ validé montre la valeur retenue (bornée) ; rechargement |
| `tests/cf-depart-browser.cjs` | CF départ food n’est pas le handling (v1 et v2) : un service à équipes (les checkeurs, à heures fixes) ; un handling rangé dans sa zone passe dans son service à lui, avec ses réglages et sa place dans les chemins ; « Mettre en place le handling » le vise, jamais CF départ food ; rechargement |
| `tests/effectif-browser.cjs` | L’effectif calculé (v1 et v2) : une équipe de cuisine montre son effectif, homme-minutes ÷ poste arrondi au-dessus, qui suit les commandes cochées ; Minutes de travail le montre sans le faire saisir ; « Effectif constant » rend la saisie (gardée au rechargement), décoché le calcul reprend ; CF départ food, magasin, légumerie, duty free, appros constants par défaut ; une mise à disposition (les appros) a ses personnes sur la journée (2 × 8 h dont 1 h de pause : 16 h de présence, 14 h de travail), jamais calculées ; la plonge a ses équipes hors tunnel, calculées d’après les vols qui reviennent (minutes par vol) ou saisies ; une équipe constante dans un service calculé (« Effectif ») retrouve son effectif saisi, puis revient au service ; superviseurs de CF départ food (sans effet sur la journée, gardés au rechargement) ; un poste constant sans minutes par vol (fiche, temps nul, pas de colonne dans Minutes de travail) ; « Effectif imposé (essai) » : durée = homme-minutes ÷ effectif saisi |
| `tests/seuils-browser.cjs` | Le minimum de personnes pour qu’un tunnel ou le robot tourne (v1 et v2) : « Minimum pour tourner » à la vue, tunnel « à l’arrêt : pas assez de monde » puis « tourne », robot à l’arrêt (badge, rien ne sort) puis qui tourne |
| `tests/sans-flux-browser.cjs` | Une équipe dans un service où aucun flux ne passe (CF départ food, Duty free ; v1 et v2) : grille grisée, le site dit pourquoi ; « Faire passer tous les flux par ici » la débloque ; la commande cochée passe sans minutes (poste constant) |
| `tests/atelier-unique-browser.cjs` | Un service à un seul atelier pour certaines compagnies (le Duty free, v1 et v2) : une équipe constante, ses personnes, ses compagnies cochées (toutes leurs commandes, flux passés par le service), sans minutes ni alerte, Toutes/Aucune, gardé au rechargement, retour à des équipes ordinaires |
| `tests/service-autonome-browser.cjs` | Un service à part entière créé depuis le site (v1 et v2), « Roulés couverts » : rangé comme Prépa ou Dotation, sans minutes ni liens hérités ; flux, équipe, minutes, calcul, tableau des minutes, planning, Excel, rechargement ; rattacher / détacher ; la salle de plus reste un choix |
| `tests/armement-integre-browser.cjs` | « L’intégrer à tous les chemins » seulement s’il y a à faire (v1 et v2) : chemins suivis par les commandes seulement, un lien vers un handling suffit, sinon le chemin à reprendre est nommé avec la raison ; un clic le remet en ordre. En version 1 (correction 23 e), plus de bouton : le test fait le même geste dans l’état |
| `tests/coherence.test.cjs` | Audit des flux (v1 et v2) : une case cochée hors du chemin de sa commande n’y est pas préparée, et c’est dit ; un vol ne part pas avec son seul armement |
| `tests/coherence-browser.cjs` | Audit des flux dans le site (v1 et v2), sur des unités montées comme la vraie (handling, armement, chaîne, ⚡, chemin à elle, veille, robot) : chaque commande suit son chemin, le handling attend repas et armement, cases d’armement justes, compteurs, tableau des minutes = calcul, fiches cohérentes, messages lisibles ; l’audit voit une faute introduite exprès |
| `tests/vagues.test.cjs` | Mise à disposition par vagues : chaque commande prend la vague qui précède son besoin, attente avant la première |
| `tests/partage-browser.cjs` | Légumerie partagée : une case pour toutes les commandes, « Besoin de légumerie ? » sur le chemin, vagues dans le tableau, fusion des cases d’avant |
| `tests/handling.test.cjs` | Le handling par vol : classes d’un même vol réunies, ordre strict des départs, pas avant départ − X h, plusieurs quais, vol bloqué, poste fini, durée par compagnie, stocks devant le handling |
| `tests/handling-phrase.test.cjs` | La phrase du handling (v1, évolution 45 d) : la notification de « Passer au handling par vol » (`handling-convertir`) dit la même phrase que celle de « Mettre en place le handling » (`phraseDuHandling`, dans `ateliers.js`), juste et en moins de 12 mots dans chaque cas |
| `tests/handling-browser.cjs` | Le handling dans l’interface : une case partagée posée depuis un chemin, sa fiche, les départs « chargé à », la synthèse |
| `tests/services-browser.cjs` | Équipes › Liste des services : une ligne par service, « + Une équipe » (depuis la page, les contrôles, le plan — en relief dans le panneau de la scène, à plat dans celui du plan dessiné), renommer, voir et modifier sur le plan, pas d’alerte pour une plonge ; cycle de vie : créer, doublon refusé, changer de rattachement, supprimer, retirer et remettre — en version 1, depuis l’évolution 22 (b2) : la liste de « Services et équipes » et la fiche du service |
| `tests/nav.cjs` | Aide partagée des tests navigateur : aller à une page comme à la main (la partie, puis l’onglet) ; attendre que le site ait démarré, recharger, attendre qu’une donnée soit enregistrée (correction 18 c : un état attendu plutôt qu’un délai) |
| `tests/icones.test.cjs` | Chaque service reconnaît son pictogramme |
| `tests/graphe.test.cjs` | Diagramme : colonnes, nœud au milieu de ses amonts, couloirs des longs liens, boucles, dispositions retenues |
| `tests/graphe-browser.cjs` | Diagrammes dans la page (v1, dans « Chemins » depuis l’évolution 22 c) : le chemin à part d’une commande, son équipe choisie dans le tableau de l’étape et réglée dans sa fiche ; tirer un trait, « Relier à… » au clavier, doublon refusé, disposition retenue ; le tableau des étapes et les équipes qui mènent au chemin ; liens de l’unité |
| `tests/onglets.test.cjs` | Le menu (v1 et v2) : chaque page dans une seule partie, un sujet par partie, les outils fins après « Plus » ; pages de chaque vue, identifiants uniques, règle de masquage, pictogrammes ; la page Période qui ne se montre qu’avec un programme daté ; « En direct » juste après la Synthèse, son ancien nom (« Le plan rejoué ») toujours cherché (évolution 16 g); les cinq pages que « Services et équipes » a reprises : `ANCIENNES`, `resoudre`, leur lieu d’arrivée (évolution 22 b2) |
| `tests/browser-smoke.cjs` | Parcours dans Chromium : relecture, vols, import, export, écran étroit de bureau |
| `tests/import-browser.cjs` | Import CSV : échec de lecture puis réimport, numéros de ligne, export, scénarios A/B |
| `tests/sauvegarde-browser.cjs` | Sauvegarde complète : export, refus atomique, effacement et restauration |
| `tests/plusieurs-onglets-browser.cjs` | Deux onglets du même site (correction 14) : un second onglet et le thème sans bandeau ; une modification en A, le bandeau en B tout de suite, B en retard n’écrit rien (équipes, plan, liens, barème), « Recharger » montre la modification de A ; sans l’événement, B relit la révision et n’écrit rien ; une restauration en A (la question avertit), le bandeau en B sans attendre, B refuse de restaurer, avant la question et après ; la v2 à côté sans bandeau ; la page de secours augmente la révision ; un seul onglet identique champ par champ, avec et sans le garde |
| `tests/restaurer-un-onglet-browser.cjs` | Un seul onglet, après une restauration (v1, évolution 53) : vingt restaurations d’une sauvegarde fictive puis quatre remises à zéro, chacune dans un profil vide, à 1 366 × 768 ; les événements `storage` des écritures du document d’avant sont rejoués dans le document rechargé, avant ses scripts, à son ouverture, à sa fin de chargement ou après (ce qui rend la course visible) ; à chaque essai, pas de bandeau, le délai « Repas prêts… » mis à 50 écrit dans `ory-horaires-vols-v1`, la révision avancée, 50 relu après un rechargement. La base échoue 15 fois sur 20 et 3 fois sur 4 |
| `tests/molette.test.cjs` | La molette ne change pas un nombre (v1, évolution 54 a, `molette.js`) : le champ retenu (numérique, avec le clavier, modifiable), les autres non ; `index.html` charge la règle une fois ; aucun autre script de la version 1 n’a la sienne ; la version 2 n’en a pas |
| `tests/molette-browser.cjs` | Dans la page (v1, évolution 54 a), sur l’unité fictive : un champ de « Réglages », un de la fiche d’une équipe, un d’un tableau ; dix crans de molette dans les deux sens : la valeur, la sauvegarde et le calcul ne bougent pas, la zone défile ; une valeur tapée reste ; les flèches changent la valeur ; tout se défait |
| `tests/calage-jours-manquants-browser.cjs` | Un mois passé dit les jours qui lui manquent (v1, évolution 54 b) : l’état du mois et sa couleur, son panneau et ses dates, le point « À corriger » de « Contrôles », son « ? » et son bouton ; la règle 8 dans les deux thèmes |
| `tests/heures-sup-indicatives.test.cjs` | Les heures sup « indicatives » (v1, évolution 54 d) : le mot et sa place dans la Synthèse, « Période » et « Comparer », les trois en-têtes, les deux phrases du « ? », les seuls fichiers qui le disent |
| `tests/heures-sup-indicatives-browser.cjs` | Dans la page (v1, évolution 54 d) : la Synthèse, « Période » et « Comparer » dans les deux thèmes, le mot dans l’encre secondaire, le « ? » de chaque page, la règle 8 |
| `tests/jamais-finies-fictif.cjs` | L’unité fictive d’une commande jamais finie (évolution 54 c) : le robot présent 30 min, les heures sup plafonnées à 10 min, deux vols EST le premier jour |
| `tests/jamais-finies.test.cjs` | Une commande jamais finie (évolution 54 c) : la donnée (`jamaisFinies`), le dédoublonnage, l’invariant sur les unités fictives, la clé du bilan de la période (seulement s’il y en a), « Période », la Synthèse, « Contrôles », un mot pour une chose |
| `tests/jamais-finies-browser.cjs` | Dans la page (v1, évolution 54 c) : « Période », la Synthèse et « Contrôles » le disent avec les mêmes nombres, la marque à la couleur du retard, dans les deux thèmes ; l’unité fictive d’avant ne montre rien de plus |
| `tests/robot-temps-fictif.cjs` | L’unité fictive d’un service Robot (évolution 54 e) : « Montage bis » tenu par une seule ligne robot à 300 plateaux par heure, de 3 à 5 personnes, NORD · Économie à 240 plateaux par vol, EST · Économie à 180 |
| `tests/robot-temps.test.cjs` | L’onglet « Temps par vol » d’un service Robot (évolution 54 e, `robot-temps.js`) : la maquette (240 à 300 par heure, 48 min), deux titres et cinq colonnes, le calculé en texte, un champ de temps par classe, « Autres compagnies », sans vol « — », plusieurs robots ; le calcul (le débit change la ligne, le temps les personnes) ; les mêmes mots dans le récap des temps et la fiche d’une commande |
| `tests/robot-temps-browser.cjs` | Dans la page (v1, évolution 54 e), dans les deux thèmes : le tableau de la maquette, la règle 8 ; le débit change la durée et la barre du Planning, la fiche du robot le dit ; le temps change les personnes, la fiche de la commande le dit ; Ctrl+Z défait chacun |
| `tests/unite-neuve-browser.cjs` | Une unité neuve ne subit pas les mises à niveau des anciennes (v1, évolution 55 a) : sans armement, « Mettre en place le handling », deux rechargements, une sauvegarde restaurée : le même résultat ; une sauvegarde d’avant est mise à niveau comme avant |
| `tests/ouvrir-sans-ecrire-browser.cjs` | Ouvrir l’outil n’écrit rien (v1, évolution 55 b) : trois rechargements, aucune donnée écrite, la même révision ; un second onglet, le premier enregistre encore ; un vrai changement dans le second, le premier est averti |
| `tests/heures-sup-neuve-browser.cjs` | Les heures sup permises dans une unité neuve (v1, évolution 55 c et d) : cochées, 3 h, dans « Réglages » ; un lot qui dépasse d’un quart d’heure est fini et compté en heures sup ; au-delà de 3 h, « Bloquant », la Synthèse dit les commandes jamais finies |
| `tests/compagnie-espace.test.cjs` / `tests/compagnie-espace-browser.cjs` | Un nom de compagnie avec un espace (v1, évolution 55 e) : « EST JET » sans vol, jour seul et période, comme « EST » ; une commande mal écrite reste refusée ; la Synthèse dit un calcul arrêté et mène à « Contrôles » |
| `tests/classes-non-cochees.test.cjs` / `tests/classes-non-cochees-browser.cjs` | Des repas d’une classe non cochée (v1, évolution 55 f) : le point de « Contrôles », ses nombres, son bouton, « C’est voulu » ; aucun point pour des repas comptés ailleurs ; sans liste, rien |
| `tests/effectif-constant-browser.cjs` | « Constant (saisi) » (v1, évolution 55 g) : « aucun temps compté » dans la fiche d’une équipe et celle d’un service, l’aide nomme l’effectif imposé ; la Synthèse dit « — » |
| `tests/handling-24h-horaire.test.cjs` / `tests/handling-24h-horaire-browser.cjs` | Un handling 24 h/24 sans créneaux n’a pas de fin d’horaire (v1, évolution 55 h) : ni dépassement ni « horaire » ; il coince encore s’il met un vol en retard ; avec des créneaux, la fin d’avant |
| `tests/nombres.test.cjs` / `tests/nombres-browser.cjs` | Un nombre tapé est le nombre enregistré (v1, évolution 55 i, `nombres.js`) : Chrome en anglais et en français, « 0,2 », « 0.2 », « 1 000,5 », « abc », tapés et collés, sur un champ de « Réglages », de fiche et de tableau ; une flèche, une heure juste sur 71,5 min |
| `tests/refus.test.cjs` / `tests/refus-browser.cjs` | Un refus reste affiché (v1, évolution 55 j, `refus.js`) : au-delà de dix secondes et sous trois autres notifications ; une saisie acceptée au même endroit l’efface, ailleurs non ; × et Échap le ferment ; une confirmation part seule |
| `tests/saisies-rapides-browser.cjs` | Deux saisies rapides d’un même champ ne se perdent pas (v1, PROMPT 64, `ateliers.js`) : « Personnes » de « Montage matin », 9 puis 10 dans le même instant : l’équipe garde 10, le champ le montre ; Ctrl+Z défait l’une puis l’autre |
| `tests/stockage-tot-browser.cjs` | Le premier accès au stockage, et l’enregistrement avant de quitter la page (v1, correction 22 b) : dans `index.html`, `accueil.html` et `secours.html`, le premier accès à `localStorage` vient juste après la lecture de `document.cookie`, du même script — `theme-tot.js` pour les deux premières — (relevé sans toucher le stockage) ; le thème sombre posé avant que le corps de la page existe ; un réglage changé juste avant de recharger, de fermer ou de quitter la page est enregistré (équipes, plan, liens, barème), avec le garde et sans lui ; les cases mises de côté par la page de secours reviennent, sans attendre |
| `tests/v2-copie-browser.cjs` | La version 2 dit d’où viennent ses données (correction 14 b) : le bandeau discret et la date de la copie (JJ/MM/AAAA, celle enregistrée à la première ouverture), « Reprendre les données de la version 1 » refusé puis fait (la page rechargée, la date à jour, le budget de la v2 gardé), la v1 intacte octet pour octet et son onglet ouvert à côté sans bandeau, la révision de la v1 hors de la v2 |
| `tests/ateliers-browser.cjs` | Onglet Ateliers de bout en bout : saisie, calcul, planning, persistance |
| `tests/etat-plan-browser.cjs` | État de paramétrage sur le plan, quatre états de la relecture, bascule des légendes |
| `tests/zoom-browser.cjs` | Bornes du zoom, cadrage d'un service, raccourcis clavier, bridage du déplacement ; « Tout voir » fait tenir le plan entier (évolution 14 a) |
| `tests/plan-rejoue.test.cjs` | Le plan rejoué sans navigateur (évolution 14 a, `plan-rejoue.js`) : le cadrage à 24 px des bords où que soit le plan, les tailles des textes à tout zoom, les chiffres cumulés de la bande (jamais « — »), l’heure d’ouverture au pic de travail sur l’unité fictive, les repères du curseur |
| `tests/captures-browser.cjs` | Les captures de contrôle (évolution 14 e), sur l’unité et les vols fictifs, en thème clair et sombre, à 1 280 et 1 920 px : le plan rejoué à l’ouverture, au pic sur le service le plus chargé, en lecture (points et camions) ; le planning dans ses trois zooms. Gardées hors du dépôt : `ORY_CAPTURES=dossier node tests/captures-browser.cjs`, sinon un dossier temporaire, dit à la fin |
| `tests/resultats-vue.test.cjs` | Les autres pages des résultats sans navigateur (évolution 14 d, `resultats-vue.js`) : la couleur de la Synthèse selon l’état (un retard nul jamais critique), ses libellés et sa phrase de résumé ; la marge, son écriture, sa barre et son tri ; les couloirs des points de la frise ; l’ordre des stocks, leur échelle, plus de 24 h |
| `tests/resultats-browser.cjs` | Les autres pages des résultats (évolution 14 d), sur l’unité et les vols fictifs : la phrase de résumé et les libellés de la Synthèse, un retard nul jamais en rouge ; la marge de chaque commande, sa barre et son tri, « Retirer » dans le menu « … » ; les en-têtes et la première colonne des étapes à la vue après défilement ; les points de 10 px de la frise, le numéro d’un vol en retard toujours écrit ; les stocks triés, leur échelle dite une fois |
| `tests/planning-ensemble.test.cjs` | Le planning, d’abord toute l’unité, sans navigateur (correction 18 b, `planning-ensemble.js`), sur des journées fictives calculées à la main puis sur l’unité fictive de 15 services : les jours qui ont des lots et celui qu’on ouvre, le cadre d’un jour et l’échelle (une heure ≥ 40 px), les lignes d’un jour et les équipes sans lot, le résumé d’un service en entier, le temps sans travail avant le premier lot et ce que l’équipe attendait, la colonne des noms (160 à 260 px), la courbe en escalier |
| `tests/planning-ensemble-browser.cjs` | Le planning des équipes, d’abord toute l’unité sur un écran (correction 18 b), sur l’unité fictive de 15 services et 50 équipes, à 1 366 × 768 et 1 920 × 1 080 : les 15 lignes de service repliées et « Sans lot ce jour (n) » visibles sans défilement, au moins 60 % de la hauteur de la fenêtre, ni introduction ni bande, les boutons et la légende sur une ligne ; aucun service sans lot dans les premières lignes ; « Un jour » cadré 30 min avant le premier lot, dans la largeur ; les onglets des seuls jours qui ont des lots ; déplier (le résumé entier, les équipes et leurs personnes, la bande hachurée), le choix retenu, le clic depuis la Synthèse ; des barres de 3 px au moins ; la flèche d’une limite hors fenêtre ; « Plein écran » puis Échap ; aucun nom coupé sans infobulle |
| `tests/unite-15-services.cjs` | L’unité fictive des tests du planning (correction 18 b) : 15 services qui ont des lots le jour des vols (dont huit services « à part entière » ajoutés après le montage), 3 mises à disposition sans lot, 50 équipes, un nom d’équipe long, une commande finie la veille |
| `tests/planning-vue.test.cjs` | Le planning des équipes sans navigateur (évolution 14 c, correction 18 b, `planning-vue.js`) : l’échelle des trois zooms (« Un jour » remplit la largeur), les bornes de la chaîne, le jour qu’on ouvre, l’ordre des services le long du chemin et les lignes (les équipes sans lot à part), une pause prise qui troue la barre, la limite de chaque commande sur son dernier lot, le retard et la marge, l’infobulle, la période visible, l’axe à deux niveaux, la commande mise en évidence |
| `tests/planning-vue-browser.cjs` | Le planning des équipes (évolution 14 c, correction 18 b), sur l’unité et les vols fictifs, à 1 280 et 1 920 px, les services dépliés : « Un jour » sur le jour qui a le plus de lots, cadré sur ses lots, dans la largeur (40 px par heure au moins), la période dite, lignes de 28 px (services : 32 px) et textes de 12 à 13 px, la légende sur la ligne des boutons ; les trois zooms (boutons, Ctrl + molette) et le glissé ; l’axe et les noms à la vue après un défilement ; une ligne par service qui a des lots dans l’ordre du chemin, sa courbe, les équipes sans lot à part, replier ; la limite d’une commande en retard à gauche de la fin de sa barre ; le clic qui met une commande en évidence, Échap, l’infobulle au focus clavier ; le trait de l’heure rejouée |
| `tests/planning-tableau-browser.cjs` | La grille du Planning est un tableau (v1, évolution 46 d), sur la grande unité fictive, noms d’équipe d’origine puis allongés de trois mots (dans le test seulement) : les rôles (`table`, `rowgroup`, `row`, `rowheader`, `cell`), le budget de mots du Planning tenu ; dans l’arbre d’accessibilité, chaque équipe avant ses barres, dans l’ordre de la page ; Entrée puis ↓ vont de barre en barre |
| `tests/planning-jour-garde-browser.cjs` | Le jour de travail choisi se garde (v1, correction 23 a), sur l’unité fictive et un programme daté fictif de trois jours dont le deuxième n’a aucun lot à J−2 : sans choix, chaque journée ouvre son jour le plus chargé ; « J−2 » choisi, l’onglet reste « J−2 » d’une journée à l’autre ; la journée sans lot à J−2 ouvre le jour le plus chargé, la suivante revient à « J−2 » ; un réglage changé ne le fait pas quitter ; un autre programme importé repart de zéro. « En direct » garde de même l’heure rejouée choisie |
| `tests/heures-sup-renforts-page-browser.cjs` | « Détails › Heures sup et renforts » mise en forme comme les autres (v1, correction 23 b), sur une petite unité fictive où une équipe du montage déborde et où une autre l’aide, à 1 366 × 768 et 1 920 × 1 080 : le titre de la page et sa phrase au-dessus des onglets (sur les quatre onglets de « Détails ») ; dans les deux cartes, aucun texte à moins de 12 px du bord, une bordure fine, un rayon d’une carte : 8 px alors, 14 px depuis l’évolution 25 ; un tableau de trois colonnes ne s’étire pas (chaque colonne a la largeur de son contenu), les nombres à droite ; aucun texte sous 13 px, la fenêtre ne défile pas ; sans heures sup ni renforts permis, la phrase d’avant |
| `tests/plan-flux.test.cjs` | Ce qui se passe à l’heure rejouée, sans navigateur (évolution 14 b, `plan-flux.js`) : les paires de services qui ont des repas en stock entre eux, l’épaisseur en racine de la quantité, au plus 8 traits et les trois étiquettes, les points d’une tranche qui avancent avec l’heure, le tracé de bord à bord qui contourne une zone, « au travail / présents » d’un créneau, les véhicules du handling |
| `tests/plan-flux-browser.cjs` | Le plan rejoué : ce qui se passe à l’heure rejouée (évolution 14 b), sur un plan et des vols fictifs, en thème clair et sombre : les quatre états en remplissage franc et leurs contrastes (3:1 sur la toile, 4,5:1 pour le texte), « au travail / présents » et « en file » égaux aux indicateurs de charge, « Ce qui circule » par défaut (un trait par paire, l’épaisseur qui suit la quantité, trois étiquettes, aucun trait quand rien n’attend, jamais plus de 8), les points pendant la lecture seulement et jamais en reduced-motion, les choix d’avant qui dessinent comme avant, les véhicules du handling |
| `tests/plan-rejoue-browser.cjs` | Le plan rejoué : le cadrage et les commandes (évolution 14 a), sur un plan et des vols fictifs (`tests/plan-rejoue-fictif.cjs`), à 1 280 et 1 920 px, sans fond et avec une tuile fictive : l’ouverture au pic de travail, le plan entier qui tient, « Tout voir » et « Cadrer », aucun texte sous 11 px, les noms entre 12 et 16 px, la bande des chiffres au-dessus du plan sans recouvrir de zone, une seule barre de commandes dans l’ordre, les repères du curseur, l’heure gardée tant que la journée ne change pas, « Fond de plan » seulement avec un fond |
| `tests/annexe-browser.cjs` | Zone de production annexe (« Armement 2 ») : création, rattachement, aménagement, effectif ; elle survit au rechargement — chaque étape attend son effet, pas un délai (correction 18 c) |
| `tests/enchainement.test.cjs` | Une équipe enchaîne les commandes d’une même compagnie (v1, évolution 31), sur des journées fictives calculées à la main : trois commandes de deux compagnies, des échéances larges (elle enchaîne) ou serrée (l’ordre de la liste, aucun retard) ; un lot de deux compagnies ; une équipe de deux personnes ; les pauses, la fin du poste, les heures sup, un renfort présent ; l’ordre strict et l’ordre souple ; un robot et le relais sur sa ligne ; une commande déjà en retard (retouche 49.1 : qui finirait plus tard, l’équipe n’enchaîne pas ; que son poste ne finirait plus, non plus ; qui finirait à la même heure ou plus tôt, elle enchaîne ; que son poste ne finit dans aucun des deux ordres, elle enchaîne) ; la limite (une commande pas encore prête) ; le handling, ses tournées et la plonge comme avant ; l’interrupteur ; `--sans-enchainer` des outils ; la règle coupée rend le résultat de la base, octet pour octet, sur l’unité fictive, la grande et l’unité non saturée, et leur programme de trois jours ; en marche, elle n’enchaîne plus rien sur les deux premières, saturées |
| `tests/enchainement-preuve.test.cjs` | La preuve de l’évolution 31 (c ; retouche 49.1, g) : quatre unités fictives sur trois jours, règle coupée puis en marche — sur chacune, les mesures, aucune commande ne finit plus tard après son échéance, le plus grand retard ne monte pas, les effectifs calculés, les heures de travail et les heures sup ne changent pas ; sur l’unité fictive et la grande, saturées, la règle n’enchaîne plus rien ; sur celle dont le Montage tient une ligne par commande, saturée, une seule commande s’enchaîne ; sur l’unité non saturée, les changements de compagnie et les allers-retours entre compagnies baissent, aucune commande en retard |
| `tests/enchainement-browser.cjs` | Dans la page (v1, évolution 31) : sans réglage, la page joue la règle — sa journée de l’unité non saturée est celle du moteur, champ par champ, et le Montage fait à la suite les commandes de chaque compagnie ; l’interrupteur du moteur, posé par un test (`couperDansLaPage`), lui fait jouer la journée d’avant la règle, champ par champ |
| `tests/enchainement-fictif.cjs` | Les unités fictives de l’évolution 31, leur programme de trois jours joué par les outils, dont l’unité non saturée (retouche 49.1), la mesure (les changements de compagnie de chaque équipe, ses allers-retours entre compagnies, les retards, les effectifs, les heures, les attentes) et les empreintes de la règle coupée ; `couperDansLaPage`, pour un test navigateur qui tient une référence relevée avant la règle : la page la joue coupée ; `node tests/enchainement-fictif.cjs` imprime les mesures, `--empreintes [arbre]` les empreintes |
| `BUGS.md` | Registre des bugs connus — à lire avant de coder, à compléter après chaque revue |

Tests purs, avec Node : `node --test tests/*test.cjs`.

Tests navigateur, avec Playwright installé dans l’environnement de développement
et Chromium disponible : `node tests/browser-smoke.cjs`. La variable optionnelle
`CHROMIUM_EXECUTABLE_PATH` permet de choisir un exécutable Chromium existant.
Les captures de contrôle sont écrites dans le dossier temporaire du système.
Ces outils sont nécessaires uniquement aux tests, pas à l’application.

Parcours spécifiques : `node tests/editor-browser.cjs`, `node tests/storage-browser.cjs`,
`node tests/import-browser.cjs`, `node tests/flows-browser.cjs`,
`node tests/ateliers-browser.cjs`, `node tests/usability-browser.cjs`,
`node tests/sauvegarde-browser.cjs`, `node tests/etat-plan-browser.cjs`,
`node tests/zoom-browser.cjs`,
`node tests/annexe-browser.cjs` (Playwright / Chromium). Ils se rejouent **tous** : un parcours laissé de côté
est une régression qui passe.

**La batterie complète, dans un clone propre** (correction 15) :
`node outils/batterie.cjs --commit HEAD --a-la-fois auto`
joue les tests Node puis chaque test navigateur dans une copie du dépôt sans les
fichiers que `.gitignore` refuse (le plan privé, les sauvegardes, le réel), hors du
dépôt ; `--commit HEAD` joue un commit dans un worktree Git (sans lui : la copie de
travail). Un test qui dépendrait d'un fichier ignoré y échoue, comme dans tout clone
du dépôt public. `--a-la-fois auto` (PROMPT 48) joue plusieurs tests navigateur à la
fois, chacun dans son processus : une fois et demie le nombre de cœurs, arrondi,
entre 1 et 8 ; un test qui échoue à plusieurs est rejoué seul à la fin, et la ligne
finale compte les tests rejoués seuls. Le test de la vitesse de la vue en relief
(`direct-ips-browser.cjs`, la liste `SEULS`) se joue seul, après les autres, sans
compter comme rejoué (retouche 52.3 e). `--tranche K/N` partage la batterie entre
plusieurs fils, `--lister` montre ce qu'une tranche jouerait. Sans option, la
batterie se joue un test à la fois, comme avant. Elle se joue une fois par
livraison, sur la tête de la branche, quand la catégorie de la livraison la demande
(`.claude/rules/simms.md`, section « Les tests » ; skill `verification-loop`,
phase 4b) ; jamais à chaque partie ni avant chaque commit. Code de sortie : 1 si un
test échoue, 2 si elle ne peut pas se jouer ; Playwright vient de l'environnement.
