'use strict';
/* ==========================================================================
 *  LES RÈGLES DU VOCABULAIRE DE LA VERSION 1 (évolution 19 a)
 *  Un seul mot par chose, dans tout ce qui s'affiche :
 *    — « équipe », jamais « case » ni « atelier » (une case d'un tableau est
 *      une « cellule », une case à cocher une « option ») ;
 *    — « chemin », jamais « flux » pour le chemin d'une commande ;
 *    — « temps par vol », jamais « barème », « heures de travail » ni « temps
 *      de travail » pour cette notion ;
 *    — « mise à disposition », jamais « boutique » ni « sert tout le monde ».
 *  outils/vocabulaire.cjs les applique au texte des chaînes des modules communs
 *  avec la version 2 (`communs`), pour écrire leur copie dans mots/ : d'abord
 *  les règles du fichier (`parFichier` : un extrait exact, remplacé tel quel),
 *  puis les règles générales (`generales` : des expressions régulières, qui ne
 *  touchent ni un identifiant, ni un nom de classe, ni un attribut).
 * ==========================================================================*/

// Un mot du texte, pas un morceau de code : ni lettre, ni tiret, ni point, ni guillemet droit collés à lui.
const AVANT = '(?<![\\wÀ-ÿ\\-_.#=/"\'\\[])', APRES = '(?![\\wÀ-ÿ\\-_=("\'\\]])';
const mot = (source, drapeaux = 'g') => new RegExp(AVANT + source + APRES, drapeaux);
// Un groupe de mots (un déterminant, puis le mot) : un guillemet droit peut le précéder — le début d'un `title="…"`.
const groupe = (source, drapeaux = 'g') => new RegExp('(?<![\\wÀ-ÿ\\-_])' + source + APRES, drapeaux);

const generales = [
  // ---- le menu de la version 1 (évolution 22) : deux blocs, « Lire » et « Régler » ; les espaces ont changé de nom ----
  [/Équipes › Services et équipes/g, 'L’unité › Services et équipes'],
  [/Simulation › Réglages de la simulation/g, 'Simulation › Réglages'],
  // ---- « flux » → « chemin » (le chemin que suivent les commandes) ----
  [groupe('(les|des|ces|aux|leurs|ses|vos|tous les|plusieurs|quels|deux|trois|en) flux'), '$1 chemins'],
  [groupe('(Les|Des|Ces|Aux|Leurs|Ses|Vos|Tous les|Plusieurs|Quels|Deux|Trois) flux'), '$1 chemins'],
  [groupe('Flux qui passent'), 'Chemins qui passent'],
  [groupe('flux différents'), 'chemins différents'],
  [groupe('(Aucun|aucun|Un|un|Le|le|Ce|ce|Du|du|Son|son|Nouveau|nouveau) flux'), '$1 chemin'],
  [mot('flux (créés|importés|exportés|partagés)'), 'chemins $1'],
  [mot('Flux (créés|importés|exportés|partagés)'), 'Chemins $1'],
  [mot('flux'), 'chemin'],
  [mot('Flux'), 'Chemin'],
  // ---- « atelier » → « équipe » ----
  [mot('(un|Un) seul atelier'), '$1e seule équipe'],
  [mot('(un|Un) nouvel atelier'), '$1e nouvelle équipe'],
  [mot('(un|Un) atelier'), '$1e équipe'],
  [mot('(aucun|Aucun) atelier'), '$1e équipe'],
  [mot('(cet|Cet) atelier'), '$1te équipe'],
  [mot('(son|Son) atelier'), '$1 équipe'],
  [mot('(l’|L’|d’|D’)ateliers?'), (x, a) => a + (x.endsWith('s') ? 'équipes' : 'équipe')],
  [mot('(le|du|au) même atelier'), (x, a) => ({ le: 'la', du: 'de la', au: 'à la' }[a]) + ' même équipe'],
  [mot('ateliers'), 'équipes'],
  [mot('Ateliers'), 'Équipes'],
  [mot('atelier'), 'équipe'],
  [mot('Atelier'), 'Équipe'],
  // ---- « barème » → « temps par vol » ----
  [groupe('(Heures|heures) de travail par vol'), (x, a) => (a === 'Heures' ? 'Temps' : 'temps') + ' par vol'],
  [mot('(le|Le) barème'), (x, a) => (a === 'Le' ? 'Les' : 'les') + ' temps par vol'],
  [mot('du barème'), 'des temps par vol'],
  [mot('au barème'), 'aux temps par vol'],
  [mot('(un|aucun) barème'), (x, a) => (a === 'un' ? 'des' : 'aucun') + ' temps par vol'],
  [mot('barème'), 'temps par vol'],
  [mot('Barème'), 'Temps par vol'],
  // ---- « heures de travail », « temps de travail » → « temps par vol » ----
  [groupe('(Heures|heures) de travail pour un vol'), (x, a) => (a === 'Heures' ? 'Temps' : 'temps') + ' par vol'],
  [groupe('(les|Les|ses|Ses|leurs|des|Toutes les|toutes les) heures de travail'), (x, a) => ({ 'Toutes les': 'Tous les', 'toutes les': 'tous les' }[a] || a) + ' temps par vol'],
  [groupe('heures de travail'), 'temps par vol'],
  [groupe('Heures de travail'), 'Temps par vol'],
  [groupe('temps de travail'), 'temps par vol'],
  [groupe('Temps de travail'), 'Temps par vol'],
  // ---- « boutique », « sert tout le monde » → « mise à disposition » ----
  [mot('boutiques'), 'mises à disposition'],
  [mot('boutique'), 'mise à disposition'],
  [mot('Boutique'), 'Mise à disposition'],
  [groupe('servent tout le monde'), 'sont des mises à disposition'],
  [groupe('sert tout le monde'), 'mise à disposition'],
  // ---- « case » → « équipe » (la case d'un tableau, devenue « cellule », et la case à cocher, devenue « option »,
  //      sont réglées avant, fichier par fichier) ----
  [groupe('(la|La) case'), (x, a) => (a === 'La' ? 'L’' : 'l’') + 'équipe'],
  [groupe('(sa|Sa) case'), (x, a) => (a === 'Sa' ? 'Son' : 'son') + ' équipe'],
  [groupe('de case'), 'd’équipe'],
  [mot('cases'), 'équipes'],
  [mot('Cases'), 'Équipes'],
  [mot('case'), 'équipe'],
  [mot('Case'), 'Équipe'],
  // ---- « à la chaîne » → « d’un bloc » (évolution 45 c) : deux étapes faites par une même équipe. « Chaîne » ne garde que
  //      le sens de la chaîne manuelle. Après un nom (« + Prépa à la chaîne »), une virgule : règles du fichier. ----
  [groupe('à la chaîne'), 'd’un bloc'],
  [groupe('À la chaîne'), 'D’un bloc']
];

/* Les règles propres à un module : [extrait exact du texte d'une chaîne, son remplacement]. Elles passent avant les règles
 * générales ; chacune doit servir. « =Mot » : une chaîne qui est ce mot, en entier (un en-tête, un nom de feuille). */
const parFichier = {
  'unite.js': [
    ['Il sert tout le monde : légumerie, magasin, réception…', 'Une mise à disposition : légumerie, magasin, réception…'],
    ['(case « Effectif constant »)', '(option « Effectif constant »)'],
    ['une case vide prend la valeur de « Toutes les compagnies »', 'une cellule vide prend la valeur de « Toutes les compagnies »'],
    ['Ses équipes : une case par compagnie', 'Ses équipes : une par compagnie'],
    ['une case vide (+) l’y fait passer', 'une cellule vide (+) l’y fait passer'],
    ['ex. Atelier APM', 'ex. Découpe'],
    // Évolution 45 (c) : « Prépa + Montage, d’un bloc ».
    ['title="Fait d’un bloc, à la chaîne, par une même équipe"', 'title="Deux étapes faites d’un bloc, par une même équipe"'],
    [' à la chaîne</i>', ', d’un bloc</i>'],
    [' à la chaîne</span>', ', d’un bloc</span>'],
    [' à la chaîne · ', ', d’un bloc · '],
    ['Chemins › Flux de production', 'L’unité › Chemins'],
    ['Ouvrir les flux de production', 'Ouvrir les chemins de production'],
    // Évolution 46 (a) : une notification fait moins de 12 mots ; elle dit ce qui vient de se passer, et l'effet qu'on ne
    // voit pas sur la page ; ce qu'il reste à faire, la page le montre (la fiche ouverte, un champ « à saisir »).
    ['= (ses ', ', la première de ses '],
    ['= équipes n’en font plus qu’une, la première)', ' équipes'],
    ['. Donnez ses personnes et son heure, puis cochez ses compagnies.', '.'],
    [' relié au handling dans ses chemins : donnez ses heures par vol, puis cochez les compagnies dans ses équipes.', ' relié au handling dans ses chemins.'],
    [' Ce que ses équipes préparaient est effacé : leur grille change de colonnes.', ' Ce que préparaient ses équipes est effacé.'],
    ['Équipe ajoutée : donnez son heure et ses personnes, puis cochez ce qu’elle prépare.', 'Équipe ajoutée.'],
    ['= : elle lave comme « ', ' : comme « '],
    ['= » (mêmes tunnels, ', ' », '],
    ['=mêmes temps par vol', 'mêmes tunnels'],
    ['=mêmes débits', 'mêmes tunnels'],
    ['=). Réglez son heure et son effectif.', '.'],
    [' », à sa place (d’après les autres chemins) ; ouvrez-le pour ajuster les flèches.', ' », à sa place.'],
    ['. Chaque classe a son flux ; « Annuler » revient en arrière.', '. Chaque classe a son flux.'],
    [' reprennent le flux de leur classe.', ' reprennent celui de leur classe.'],
    [' sort du flux : ceux qui le livraient livrent ceux qu’il livrait.', ' sort du flux : ses voisins se livrent directement.'],
    [' ne suivent plus aucun flux : ouvrez celui qu’elles doivent suivre (à gauche) et cochez « ', ' ne suivent plus aucun flux : cochez « '],
    [' suit de nouveau le flux de sa classe.', ' reprend le flux de sa classe.'],
    ['= C’était le chemin à part de ', ' Chemin partagé avec '],
    [' : c’est maintenant un flux partagé, le modifier change pour les deux.', '.'],
    [' », à sa place ; ajustez les flèches si besoin.', ' », à sa place.'],
    [', à sa place : ses commandes se cochent maintenant ici.', ', à sa place.'],
    ['Équipe hors tunnel ajoutée : donnez son heure, puis ses personnes ou ses heures par vol.', 'Équipe hors tunnel ajoutée.'],
    ['rangé à côté de lui dans ', 'à côté dans '],
    ['les chemins qui ont les deux l’ont déjà à côté', 'déjà à côté'],
    [' ; l’étape d’après attend les deux. « Annuler » revient en arrière.', '.']
  ],
  'parcours.js': [
    ['une <b>case</b> : l’équipe qui y fait ce travail', 'une <b>équipe</b> : celle qui y fait ce travail'],
    ['(celles du barème, modifiables pour cette case)', '(modifiables pour cette équipe)'],
    ['et dans chaque case le nom de la case qui la prépare', 'et dans chaque cellule le nom de l’équipe qui la prépare'],
    ['Cliquez une case pour ouvrir le chemin', 'Cliquez une cellule pour ouvrir le chemin'],
    ['Une case hachurée : la commande', 'Une cellule hachurée : la commande'],
    ['une seule case par poste, qui sert toutes les commandes à la fois, comme une boutique', 'une mise à disposition : une seule équipe par poste, pour toutes les commandes à la fois'],
    ['aria-label="Case de ', 'aria-label="Équipe de '],
    [' : sa case">', ' : son équipe">'],
    ['aria-label="Fermer la case"', 'aria-label="Fermer"'],
    // Évolution 45 (c) : « + Prépa, d’un bloc » ; le champ de la fiche d'une équipe est « Fait aussi l’étape d’avant ? ».
    ['= à la chaîne', ', d’un bloc'],
    ['décochez « à la chaîne » dans cette case.', 'choisissez « Non » à « Fait aussi l’étape d’avant ? » dans cette équipe.'],
    // Évolution 46 (a) : une notification fait moins de 12 mots (voir unite.js).
    ['=C’est le flux « ', '« '],
    [' », partagé : « Modifier ce flux » (pour toutes ses commandes) ou « lui faire sa variante ».', ' » est partagé : « Modifier ce flux » ou « lui faire sa variante ».'],
    [' » : modifiez-la ici, elle ne touche qu’elle.', ' », pour elle seule.'],
    ['Modèle créé : ajoutez ses services, puis reliez-les. Il sert aux commandes sans chemin des classes qui le choisissent.', 'Modèle créé : il sert aux commandes sans chemin de ses classes.'],
    [' créé : chaque service a sa case. Cliquez un service pour régler la sienne (personnes, heure, heures de travail).', ' créé : chaque service a sa case.'],
    [' créé, dans les mêmes cases que ', ' créé, dans les cases de '],
    [', à la suite). Réglez-les en cliquant les services.', ').'],
    [', dans les mêmes cases, à la suite de ', ', dans les cases de '],
    [' supprimé : les cases qui ne préparaient qu’elle partent avec lui ; elle suit de nouveau le modèle de sa classe.', ' et ses cases propres supprimés ; retour au modèle.'],
    [' » supprimé : les commandes sans chemin qui le suivaient retombent sur les liens de l’unité.', ' » supprimé : ses commandes retombent sur les liens de l’unité.'],
    [' : sa case est partagée par toutes les commandes.', ' : sa case sert toutes les commandes.'],
    [' quitte ce chemin, avec ses liens', ' quitte ce chemin'],
    ['= et la case de ', ', avec la case de '],
    ['=. Vous pouvez annuler.', '.'],
    [' suit de nouveau le flux de sa classe.', ' reprend le flux de sa classe.'],
    ['= C’était le chemin à part de ', ' Chemin partagé avec '],
    [' : c’est maintenant un flux partagé, le modifier change pour les deux.', '.'],
    [' ajouté au chemin, avec sa case : tirez un trait depuis ou vers lui, cliquez-le pour régler sa case.', ' ajouté au chemin, avec sa case.'],
    [' », à la suite de ses commandes. Changez l’ordre dans la case si besoin.', ' », à la suite de ses commandes.']
  ],
  'reglages.js': [
    ['Changer une case donne à cette compagnie × classe sa valeur propre', 'Changer une cellule donne à cette compagnie × classe sa valeur propre'],
    ['Une valeur fixée dans une case d’équipe prime', 'Une valeur fixée dans la fiche d’une équipe prime'],
    ['elle se change dans la case.</p>', 'elle se change dans sa fiche.</p>'],
    ['fixée dans une case</span>', 'fixée dans une équipe</span>'],
    ['Une case vide prend la valeur « autres compagnies »', 'Une cellule vide prend la valeur « autres compagnies »'],
    ['). Elle se change dans la case.', '). Elle se change dans sa fiche.'],
    ['dans les cases d’une équipe', 'dans la fiche d’une équipe'],
    ['Changer une case la rend propre', 'Changer une cellule la rend propre'],
    ['effectifs de case', 'effectifs d’équipe'],
    ['effectif de case', 'effectif d’équipe'],
    ['c’est le barème, modifiable ici', 'modifiable ici'],
    ['Enregistrement impossible : exportez le barème.', 'Enregistrement impossible : exportez les temps par vol.'],
    // Évolution 22 (b) : le bouton quitte « Temps par vol par service » pour « Réglages de la simulation » — il dit ce qu'il remet.
    ['>Remettre les chiffres d’exemple</button>', '>Remettre les temps par vol d’exemple</button>'],
    // Évolution 37 (PROMPT 45e) : sa notification dit ce qui a changé en moins de douze mots (charte, règle 19).
    ['Barème de démonstration rétabli, à la place de vos valeurs.', 'Temps par vol d’exemple remis, à la place des vôtres.'],
    ['Barème converti en temps par vol.', 'Valeurs converties en temps par vol.'],
    ['importez des vols et le barème', 'importez des vols et les temps par vol'],
    ['Barème exporté : remplissez', 'Temps par vol exportés : remplissez'],
    ['Fichier de barème attendu', 'Fichier de temps par vol attendu'],
    ['Barème importé :', 'Temps par vol importés :'],
    [', à la place du barème en place.', ', à la place des précédents.'],
    ['Le barème en place est conservé.', 'Les temps par vol en place sont conservés.'],
    ['Heures de travail exportées', 'Temps par vol exportés'],
    ['Heures de travail lues', 'Temps par vol lus'],
    ['Heures de travail importées', 'Temps par vol importés'],
    ['Les heures de travail en place sont conservées.', 'Les temps par vol en place sont conservés.'],
    ['Toutes les heures de travail, d’un coup d’œil', 'Tous les temps par vol, d’un coup d’œil'],
    ['Robot : des plateaux à un débit, pas des heures de travail', 'Robot : des plateaux à un débit, pas des temps par vol'],
    // Évolution 46 (a) : une notification fait moins de 12 mots ; la page montre la grille qui vient de changer.
    ['Saisie par compagnie × classe : une ligne par compagnie, une colonne par classe.', 'Saisie par compagnie × classe.'],
    [' la colonne « Heures par vol », puis « Importer ».', ' « Heures par vol », puis « Importer ».']
  ],
  'temps.js': [
    ['« Les cases › + Case hors chemin »', '« Équipes une par une › + Équipe hors chemin »'],
    ['Ce qu’un atelier a fini et que le suivant ne prend que plus tard', 'Ce qu’une équipe a fini et que la suivante ne prend que plus tard']
  ],
  'plan-editor.js': [
    ['doit indiquer l’atelier dont elle dépend.', 'doit indiquer le service dont elle dépend.'],
    ['Les ateliers du moteur ne peuvent pas', 'Les services du calcul ne peuvent pas'],
    ['dépend d’un atelier inconnu', 'dépend d’un service inconnu'],
    ['rattachée à un atelier.', 'rattachée à un service.'],
    ['Atelier dont elle dépend', 'Service dont elle dépend'],
    ['Atelier de rattachement enregistré.', 'Service de rattachement enregistré.'],
    ['une seconde salle d’atelier', 'une seconde salle d’un service'],
    ['dans l’onglet « Ateliers »', 'dans « Équipes »'],
    ['Elle apparaît dans les chemins, les cases et Équipes', 'Elle apparaît dans les chemins et dans Équipes'],
    ['ni dans les chemins ni dans les cases', 'ni dans les chemins ni dans Équipes'],
    // Évolution 46 (a) : une notification fait moins de 12 mots.
    ['Choisissez une zone, ou dessinez-en une nouvelle : un local, ou une zone de production rattachée à un service.', 'Choisissez une zone, ou dessinez-en une nouvelle.'],
    ['Glissez la zone ou une poignée. Double-cliquez son nom dans la liste pour zoomer.', 'Zone choisie : glissez-la, ou une poignée.'],
    ['Un service du plan d’origine ne se supprime pas : retirez-le de l’unité depuis Équipes › Services et équipes (on peut l’y remettre).', 'Service du plan d’origine : retirez-le dans « Services et équipes ».']
  ],
  'flow-center.js': [
    ['Créez des ateliers de travail', 'Créez des équipes'],
    ['le graphe ne porte donc aucun parcours', 'le graphe ne porte donc aucun chemin'],
    // Évolution 45 (c) : « d’un bloc » (ce module ne prend pas les règles générales).
    ['à la chaîne → ', 'd’un bloc → '],
    [' à la chaîne · ', ', d’un bloc · '],
    // Évolution 46 (a) : une notification fait moins de 12 mots ; la liste montre les emplacements absents.
    ['Flux et règles humaines exportés. Les emplacements sont référencés par leurs identifiants du plan.', 'Flux et règles humaines exportés.'],
    ['Flux importés, à la place des précédents. Les emplacements absents sont signalés dans la liste.', 'Flux importés, à la place des précédents.']
  ],
  // Évolution 46 (a) : notifications.js, commun avec la version 2, prend une copie pour sa phrase de plus de 12 mots ; seule
  // cette règle s'y applique (pas les règles générales).
  'notifications.js': [
    ['Plus rien à annuler ici : d’autres modifications ont suivi. Annuler, en haut, les reprend une à une.', 'Plus rien à annuler ici : d’autres modifications ont suivi.']
  ],
  // « Comparer deux essais » : le total des heures travaillées dans la journée n'est pas un temps par vol.
  'comparaison.js': [
    ['=Heures de travail', 'Heures travaillées']
  ],
  'simulation.js': [
    ['=heures de travail', 'heures travaillées'],
    // Une commande que personne ne prépare : un avis « bloquant » (évolution 19 d).
    ['un problème à compléter', 'un problème bloquant'],
    // Évolution 54 (c) : un mot pour une chose, « jamais finie ».
    ['=Commandes pas finies', 'Commandes jamais finies']
  ],
  // Les classeurs : leurs feuilles, leurs en-têtes et leurs « Lisez-moi » disent les nouveaux mots. Les classeurs d'avant
  // se relisent : classeurs-anciens.js ramène leurs anciens noms de feuilles et leurs anciens en-têtes à ceux-ci.
  'echanges.js': [
    ['=Case', 'Équipe'],
    ['=Atelier', 'Équipe'],
    ['=Cases', 'Récap des équipes'],
    ['=Ateliers', 'Équipes'],
    ['=Heures de travail', 'Heures pour la journée'],
    ['Feuille « Cases » introuvable : exportez le fichier depuis le récap des cases.', 'Feuille « Récap des équipes » introuvable : exportez le fichier depuis le récap des équipes.'],
    ['Barème — heures de travail par vol', 'Temps par vol'],
    ['et les heures de travail que coûte UN VOL', 'et le temps que coûte UN VOL'],
    ['Temps de travail d’une classe dans la journée = heures par vol × nombre de ses vols.', 'Travail d’une commande dans la journée = temps par vol × nombre de ses vols.'],
    ['Durée d’un lot = heures de travail ÷ personnes ÷ rendement.', 'Durée d’un lot = travail ÷ personnes ÷ rendement.'],
    ['L’import REMPLACE le barème entier.', 'L’import REMPLACE tous les temps par vol.'],
    ['Chaque case : les heures de travail d’UN vol', 'Chaque cellule : le temps d’UN vol'],
    ['Une case égale à la valeur', 'Une cellule égale à la valeur'],
    ['Une case vidée revient à la valeur « Toutes compagnies ». Une case vide d’un service', 'Une cellule vidée revient à la valeur « Toutes compagnies ». Une cellule vide d’un service'],
    ['l’effectif de chaque case (équipe) qui prépare', 'l’effectif de chaque équipe qui prépare'],
    ['Les heures fixées dans une case d’équipe ne sont pas ici : elles se règlent dans la case (ou dans le classeur des cases).', 'Les heures fixées dans une équipe ne sont pas ici : elles se règlent dans sa fiche (ou dans le classeur des équipes).'],
    ['un handling servent tout le monde.', 'un handling n’en ont pas.'],
    ['(ouverte chaque jour, comme une boutique)', '(ouverte chaque jour à ces heures)'],
    ['Une ligne par atelier (une case).', 'Une ligne par équipe.'],
    ['atelier inconnu « ', 'équipe inconnue « '],
    ['Ateliers de travail — à modifier', 'Équipes — à modifier'],
    ['les heures de travail qu’un atelier fixe pour une compagnie × classe', 'les heures qu’une équipe fixe pour une compagnie × classe'],
    ['à la place du barème. Absente = le barème.', 'à la place de ses temps par vol. Absente = ses temps par vol.'],
    ['Ouverte comme une boutique : Permanent = oui', 'Ouverte de … à … : Permanent = oui'],
    ['PROTOTYPE — barème non calibré', 'PROTOTYPE — temps par vol non calibrés'],
    // Évolution 45 (d) : le calage gardé de l'export de « Période » est « calculé du … au … » (les mots de « Calage »).
    [', appris du ', ', calculé du '],
    // Évolution 54 (c) : un mot pour une chose, « jamais finie ».
    ['=Commandes pas finies', 'Commandes jamais finies']
  ]
};

/* Les modules communs dont la version 1 charge la copie (mots/). « Liens entre services » (flow-center.js) garde « flux » :
 * c'est ce qui circule entre les services ; seules ses règles propres s'y appliquent. */
/* Les règles « brutes » : [extrait exact de la source, son remplacement], présent une seule fois dans le module. Pour une
 * chaîne d'un seul mot (« flux », « Case ») qui s'affiche à cet endroit et sert d'identifiant ailleurs. */
const brutes = {
  'unite.js': [
    ["f.elements.nom.value.trim() || 'Flux'", "f.elements.nom.value.trim() || 'Chemin'"],
    ["pl(principaux.length, 'flux', 'flux')", "pl(principaux.length, 'chemin', 'chemins')"],
    ["pl(nbPropres, 'flux', 'flux')", "pl(nbPropres, 'chemin', 'chemins')"],
    ["pl(nb('flux'), 'flux', 'flux')", "pl(nb('flux'), 'chemin', 'chemins')"],
    ['dans le sens du flux">Réorganiser', 'dans le sens du chemin">Réorganiser']
  ],
  'parcours.js': [
    ["texte(nom, 76) || 'Flux')", "texte(nom, 76) || 'Chemin')"],
    ["groupe('flux', 'Flux')", "groupe('flux', 'Chemins')"],
    ['dans le sens du flux">Réorganiser', 'dans le sens du chemin">Réorganiser']
  ],
  // Les alertes des liens (« Contrôles détaillés ») : ce qui n'est pas « à corriger » est une « information », repliée sous le reste (évolution 19 d).
  'flow-center.js': [
    ['`<div class="fc-alerte"><ul>${notes.map(', '`<details class="fc-alerte avis-information"><summary><b>Information</b></summary><ul>${notes.map('],
    ["</li>`).join('')}</ul></div>`:'')", "</li>`).join('')}</ul></details>`:'')"]
  ],
  'reglages.js': [
    ["'Robot' : 'Case'}", "'Robot' : 'Équipe'}"],
    ['aria-label="Exemple : 1 heure de travail pour un vol,', 'aria-label="Exemple : 1 heure par vol,'],
    // L'exemple en tête de la page : « 1 h par vol ÷ 2 personnes = 30 min de préparation » (évolution 19 b, retouche de la partie a).
    ['<b>1 h</b><small>de travail pour un vol</small>', '<b>1 h</b><small>par vol, pour une personne</small>']
  ]
};

// Le registre des problèmes (problemes.js) n'en est plus : la version 1 a le sien, avis.js, en trois niveaux (évolution 19 d).
const communs = ['unite.js', 'parcours.js', 'reglages.js', 'echanges.js', 'flow-center.js', 'plan-editor.js', 'temps.js', 'comparaison.js', 'simulation.js', 'notifications.js'];
const sansGenerales = ['flow-center.js', 'notifications.js'];

module.exports = { communs, sansGenerales, brutes, parFichier, generales, mot, groupe };
