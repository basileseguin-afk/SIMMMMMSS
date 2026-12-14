# Décisions en vigueur

Une ligne par décision encore valable, avec sa date (AAAA-MM-JJ), rangée par thème. Une décision remplacée disparaît de ce fichier : seule la décision en vigueur reste. **[À CONFIRMER]** marque ce que le chef de projet n'a pas encore tranché.

Comme tout le dépôt (voir `.claude/rules/simms.md`), ce fichier ne contient aucune donnée de l'unité réelle, ni nom de compagnie, ni effectif, ni débit, ni durée, ni volume. Ces valeurs sont des réglages de la sauvegarde de l'utilisateur. Les règles de l'unité sont écrites ici sous forme générale.

Le chef de projet décide. Une évolution qui contredirait une ligne de ce fichier s'arrête et le signale. Une décision change ici d'abord, sur accord du chef de projet. Pour l'interface, le texte de référence est `docs/CHARTE_INTERFACE.md`.

Dernière mise à jour : 2026-12-14.

## 1. Conduite du projet

- 2026-11-02 — Le chef de projet décide ; le maître d'œuvre conçoit, écrit les demandes et vérifie chaque livraison. Tout changement important et toute proposition lui sont soumis.
- 2026-11-02 — La version 2 (`v2/`) est gelée : on n'y touche plus, elle reste dans le dépôt.
- 2026-11-17 — Les corrections de la version 1 ne sont pas reportées dans la version 2 tant qu'elle n'est pas utilisée. [À CONFIRMER]
- 2026-11-05 — Les données de l'unité (vols, heures réelles, exports de l'ERP, sauvegardes) ne vont jamais dans le dépôt ni dans une demande à Claude Code.
- 2026-11-16 — Ce qui décrit l'unité (compagnies, disposition, listes d'import, couleurs) est un réglage de l'utilisateur, gardé dans sa sauvegarde, jamais une valeur du code.
- 2026-11-03 — Chaque livraison est vérifiée hors dépôt sur les vraies données : même résultat quand rien ne doit changer, sauvegarde restaurée puis exportée rendue à l'identique, pages contrôlées à l'écran.
- 2026-11-27 — Tests proportionnés au risque, selon la catégorie de la livraison : documents seuls, aucun test ; interface, suite Node, tests navigateur des pages touchées et tests de la charte, et batterie complète une fois en fin de série (pour la série en cours : avec le PROMPT 44) ; calcul et données, batterie complète à chaque livraison.
- 2026-11-27 — Catégorie « calcul et données » : le diff touche `moteur/`, un fichier appelé par le calcul ou par l'import des vols, le stockage ou la sauvegarde, ou un fichier identique à son jumeau de `v2/`. La catégorie se lit dans le diff, pas dans l'intention du prompt ; la plus lourde l'emporte.
- 2026-11-27 — Quand la catégorie la demande, la batterie complète tourne une seule fois par livraison, dans le thread, sur la tête de la branche ; le maître d'œuvre ne la relance que si le rapport montre un échec ou un test instable.
- 2026-11-27 — Quand une livraison touche le stockage ou la sauvegarde, le maître d'œuvre rejoue plusieurs fois, de son côté, les tests d'enregistrement. [À CONFIRMER]
- 2026-11-03 — Un résultat défavorable est rapporté tel quel.
- 2026-11-27 — Un prompt du maître d'œuvre = un thread = une branche = une pull request vers la branche par défaut ; le chef de projet ne fusionne la PR qu'après la vérification du maître d'œuvre ; un seul prompt à la fois, sauf mention contraire en tête du prompt.
- 2026-11-27 — `docs/decisions.md` et `docs/CHARTE_INTERFACE.md` ne se modifient que sur demande explicite d'un prompt du maître d'œuvre.
- 2026-11-26 — Jusqu'à la fin de la série d'évolutions de l'interface en cours, le maître d'œuvre tranche les choix de détail selon la charte et les note « à valider » ; le chef de projet fait son retour à la fin de la série.

## 2. Validation et calage

- 2026-11-02 — Le projet est terminé quand : une sauvegarde de référence existe ; la prévision est validée sur un mois jamais vu ; la prévision d'effectif tourne en routine ; les vols sont lus directement dans l'export de l'ERP, sans retraitement ; deux ou trois utilisateurs de l'unité s'en servent.
- 2026-11-02 — Seuils du terme : chaque service fait mieux que la constante et que le standard ; total de l'unité à 5 % du réel par jour au plus, biais de 2 % au plus ; la bande P10–P90 contient le réel 70 à 90 % des jours. Les seuils d'erreur par service, en ETP, sont tenus hors dépôt.
- 2026-11-03 — Une prévision est figée, avec son empreinte, avant de voir le réel du mois testé. Un mois vu ne sert plus de test.
- 2026-11-03 — Une correction du calage se valide hors échantillon, en laissant un mois de côté.
- 2026-11-03 — Les mois atypiques restent dans l'apprentissage : ils reviennent chaque année.
- 2026-10-29 — Une case vide ou absente du réel n'est pas un zéro.
- 2026-11-11 — Le prochain test hors échantillon porte sur novembre : les vols d'abord, les heures réelles ensuite. Sa prévision de base est figée sur le commit `8dd0941` ; toute autre sauvegarde ou règle donne une prévision « candidate », à part.
- 2026-12-01 — Le calage a ses propres entrées : des mois passés, chacun avec ses vols et ses heures réelles, gardés dans l'outil et retirables mois par mois. « Programme des vols » ne sert qu'à la période à simuler.
- 2026-12-01 — Les heures réelles s'importent dans un classeur standard d'apprentissage (le « classeur des mois passés » depuis le 2026-12-11) : une ligne par jour et par rôle, les heures réalisées (heures supp comprises) et les heures supp à part, titulaires et intérim ; aucun nom de personne.
- 2026-12-03 — Les calages se gardent : chacun a un nom, sa date, ses mois appris et son verdict contre les seuils ; un seul est utilisé à la fois ; un calage se supprime.
- 2026-12-03 — « Exporter sans les vols » laisse aussi de côté les mois appris ; les calages gardés restent, car ils ne contiennent que des paramètres.
- 2026-12-04 — Le verdict d'un calage juge le total de l'unité sur les trois seuils : l'écart moyen par jour, le biais, la fourchette. Chaque groupe de rôles dit son état : calé, le calcul tel quel, comme les mois passés, ou non simulé. Le seuil par service se juge au test à l'aveugle.
- 2026-12-04 — Une case incohérente du relevé d'heures (des heures supp plus grandes que les heures réalisées, une heure négative, des heures supp sans heures réalisées) est écartée avec sa raison, sans refuser le fichier ; « Contrôles » le dit.
- 2026-12-04 — « Remettre l'outil à zéro », sur « Fichiers », efface tout ce que le navigateur garde de l'outil, après une question qui propose de tout sauvegarder d'abord.
- 2026-12-10 — Les outils en ligne de commande jouent les horaires des vols de la sauvegarde : pour chaque valeur (le décalage, le délai de chargement), celle d'`options.json`, sinon celle de la sauvegarde, sinon le défaut ; une entrée invalide est refusée avec le message de la page ; chaque outil dit les deux valeurs jouées et d'où vient chacune.

## 3. Moteur

- 2026-11-13 — Pas de nouveau seuil ni de nouveau réglage dans la simulation, sauf s'il est indispensable : la complexité la dénature.
- 2026-11-13 — Les temps par vol saisis restent des entrées, inchangées ; une formule par service peut s'ajouter derrière, apprise sur le réel et choisie hors échantillon.
- 2026-11-13 — Structure d'un temps : temps par vol × remplissage × nombre de vols, divisé par le nombre de personnes du poste pour obtenir la durée. Le remplissage ne concerne que la prépa-montage et la dotation.
- 2026-11-13 — Le remplissage viendra plus tard, par une colonne du fichier des vols.
- 2026-11-14 — Calage par service : l'armement prend une forme proportionnelle à la journée ; les autres services gardent le calcul du moteur. Un service en sur-effectif a un besoin « au plus n ».
- 2026-11-04 — Disponibilité d'une équipe : personnes × (présence + heures sup − pauses vraiment prises). L'occupation ne dépasse jamais 100 %.
- 2026-11-13 — L'attente se compte par arrivage (les lots livrés ensemble), pas par lot.
- 2026-11-13 — « Où ça coince » se juge sur les conséquences : un dépassement d'horaire d'au moins un quart d'heure (règle fixe, sans réglage), ou un retard.
- 2026-11-13 — Le besoin des postes non mesurés n'entre pas dans « Il faut n personnes ».
- 2026-11-25 — L'effectif calculé d'une équipe est écrit dans l'équipe ; le nombre saisi est gardé à part.
- 2026-11-25 — Ouvrir une page, changer d'onglet, déplier ou survoler ne change jamais le résultat ni les données enregistrées.
- 2026-11-13 — Relais à la plonge, automatique et sans réglage : l'équipe qui part laisse le vol en cours à l'équipe présente sur le même tunnel ; sans équipe suivante, le reste se lave le lendemain, sans heures sup.
- 2026-11-14 — Le lavage arrêté reprend à l'arrivée de l'équipe suivante ; la plonge ne « coince » que si le matin du lendemain n'absorbe pas le reste.
- 2026-11-13 — Le vidage des trolleys sales reste hors simulation.
- 2026-11-17 — Robot, relais automatique : le matin, une fois sa propre commande finie, il avance au maximum la commande de l'après-midi au plus petit temps par vol ; l'avance ne crée pas d'heure sup ; à la pause, il finit le vol en cours ; l'équipe suivante reprend où il s'est arrêté.
- 2026-11-17 — Robot : durée de la ligne = plateaux ÷ débit (réglage) ; un plateau par passager Économie, repas enfants compris ; effectif calculé sur les propres commandes de l'équipe, borné entre un minimum et le nombre de postes de travail (réglages).
- 2026-11-17 — Une commande est faite par une seule équipe, sauf relais ; une commande avancée est livrée à l'aval à la fin de sa dernière part (limite acceptée).
- 2026-11-17 — On ne change pas le moteur sur un souvenir : l'heure de retour du sale ne changera qu'avec une observation réelle.
- 2026-11-24 — Les fournisseurs d'une commande viennent de son chemin ; une exception par commande (compagnie × classe) sera permise ; sans exception saisie, le résultat reste identique.
- 2026-11-23 — Aide pendant l'attente : une personne qui attend peut aider une autre équipe, pas seulement quand elle a fini ; dès que son propre travail arrive, elle revient.
- 2026-11-23 — Chaîne humaine en prépa-montage, la « chaîne manuelle » : un tapis, des personnes placées le long, qui posent chacune leurs articles. Ses trois règles, du 2026-12-10 : 1) elle avance au temps par vol, comme une équipe qui prépare : chaque personne en plus la fait aller plus vite ; aucun débit à saisir, aucun coefficient ; 2) un minimum pour tourner, obligatoire, saisi par l'utilisateur : sous ce nombre de personnes, elle ne démarre pas ; dès qu'elle a du travail, son effectif calculé est au moins ce minimum ; 3) des postes de travail au plus, le nombre optimal : son effectif calculé et les renforts s'y arrêtent. Les règles 2 et 3 sont celles du robot.
- 2026-12-10 — Chaîne manuelle : ses renforts présents comptent dans son minimum, comme pour le robot. Elle tourne dès que son effectif et ses renforts l'atteignent, s'arrête quand un renfort repart et qu'elle repasse dessous ; sous son minimum, elle appelle des renforts selon « Qui peut aider qui », sans passer ses postes de travail. Le point « la chaîne ne tourne pas » ne se dit que pour une chaîne qui n'a jamais atteint son minimum de la journée ; ses arrêts se lisent dans le Planning, comme ceux d'un robot.
- 2026-12-11 — Chaîne manuelle : son minimum vaut 1 au moins ; le champ refuse 0 et un nombre négatif. Un 0 venu d'une sauvegarde laisse la chaîne « à compléter », comme sans minimum ; le calcul se fait, et rien n'est écrit à la place de l'utilisateur.
- 2026-11-23 — Période en flux continu : les jours s'enchaînent (des vols partent chaque jour, les retours atterrissent), avec des résultats sur la période et par jour. [À CONFIRMER : la conception, à écrire avant le code]
- 2026-11-26 — Une commande fixe donne au calcul un départ chaque jour où elle existe, à son heure, avec sa quantité.

## 4. Règles métier de l'unité (forme générale)

- 2026-11-03 — La durée de vacation dépend du statut (titulaire, intérimaire, régulation, autres postes) ; les valeurs sont des réglages.
- 2026-11-02 — Une compagnie est long-courrier ou court-courrier (réglage).
- 2026-11-02 — Dépendent du nombre de vols : prépa, montage, armement, handling, et la cuisine à effectif fixe. Les autres services sont une charge constante.
- 2026-11-02 — La cuisine produit à J-2, la prépa à J-1 ; la plonge reçoit le lendemain du départ.
- 2026-11-30 — Un service par compagnie (armement, dotation, roulés couverts) ne travaille pour une compagnie que si elle a au moins un départ dans la journée ; sinon, la veille, il ne produit rien pour elle. Un départ d'une commande fixe compte.
- 2026-12-01 — Une équipe enchaîne les commandes d'une même compagnie tant que cela ne met aucune autre commande en retard ; sinon la commande la plus urgente passe devant. La règle vaut pour toutes les équipes qui préparent des commandes ; entre compagnies, l'ordre reste celui de l'échéance la plus proche.
- 2026-12-02 — Une commande déjà en retard est protégée aussi : une équipe n'enchaîne pas quand cela ferait finir une commande prête après son échéance, plus tard que dans l'ordre de sa liste.
- 2026-11-13 — Les fournisseurs (magasin, réception / appros) mettent à disposition à l'avance : dans la simulation ils sont « toujours ouverts » et ne mettent pas les services en retard.
- 2026-11-19 — Un fournisseur est une mise à disposition où rien n'arrive ; ses clients se règlent une fois pour toute l'unité, pas par chemin. (remplacée le 2026-12-07)
- 2026-11-24 — Un client d'un fournisseur peut avoir des exceptions, qui dépendent de la compagnie et de la classe.
- 2026-12-07 — Les fournisseurs se règlent dans la fiche d'une commande, étape par étape : deux commandes d'une même compagnie ou d'un même service peuvent se fournir différemment. Un geste fait pareil pour toutes les commandes d'un service, et dit combien il en a changé. Cette ligne remplace celles du 2026-11-19 qui réglaient les clients d'un fournisseur une fois pour toute l'unité.
- 2026-11-13 — Le contrôle des vols travaille à J-1, sans tri par heure de départ ; il rassemble tout ce qui est produit pour les vols ; il n'y a pas de zone de stockage à part.
- 2026-11-13 — Plonge : deux équipes qui se relaient ; leur chevauchement ajoute peu, les tunnels étant déjà pleins ; l'équipe de nuit est une équipe sous condition.
- 2026-11-23 — Une compagnie a un armement dès qu'un de ses chemins passe par l'armement ; une compagnie peut avoir l'armement sans dotation ni roulés couverts.
- 2026-11-24 — Deux classes d'une même compagnie peuvent suivre des chemins différents.
- 2026-11-17 — Certaines commandes n'ont pas de handling (par exemple une commande fixe) : c'est voulu et se déclare comme tel.
- 2026-11-26 — Une commande fixe (une cantine, par exemple) existe sans vol : une quantité par jour, les jours où elle existe (tous par défaut, au choix pour une autre unité), l'heure où elle doit être prête.
- 2026-11-30 — Une fois une compagnie déclarée « Fixe, sans vol », le programme importé n'est plus regardé pour elle : ses lignes ne comptent ni pour la quantité, ni pour l'heure, ni pour les jours. Remplace la règle du 2026-11-26 (« l'export gagne pour la quantité »).
- 2026-11-05 — Export de l'ERP : une livraison = un vol ; aucun prix n'est gardé.
- 2026-11-09 — Les lignes de l'export qui ne sont pas des productions (lignes techniques, besoins internes, lignes payantes) sont exclues par les règles d'import ; les vols passés sous un autre compte restent comptés.
- 2026-11-11 — Le planificateur automatique de la prépa-montage sert de comparaison, jamais de source de règles.
- 2026-11-23 — Handling, pour sa refonte : une équipe de camion = un chauffeur et un aide ; plusieurs vols par vacation ; temps d'aller et de retour à l'avion, et temps à l'avion selon le type de vol (réglages) ; l'effectif du jour suit le nombre de vols ; les encadrants ont leurs propres vacations.
- 2026-11-23 — Handling : un long-courrier se décharge et se recharge dans le même passage ; une équipe peut servir deux compagnies dans une même vague ; un moyen-courrier ne se fait pas en un seul passage. [À CONFIRMER : les durées, et le cas des compagnies non décrites]
- 2026-11-23 — Handling : ses personnes comptent dans la Période ; le nombre de camions différents utilisés est montré ; l'effectif réel se lit dans le fichier des heures.

## 5. Compagnies et commandes

- 2026-11-26 — Les compagnies d'abord, les vols à la fin : l'utilisateur saisit ses compagnies et leurs classes, règle ses services, équipes et chemins, puis importe les vols pour simuler.
- 2026-11-26 — La liste des compagnies appartient à l'utilisateur et fait foi ; une compagnie existe même sans vol.
- 2026-11-26 — L'import ne crée jamais de compagnie : les règles de tri rattachent chaque ligne de l'export à une compagnie de la liste.
- 2026-11-26 — Une ligne non rattachée est signalée dans « Contrôles » (créer la compagnie, la rattacher, l'ignorer) et n'est pas comptée tant que l'utilisateur n'a pas choisi.
- 2026-11-26 — Une compagnie peut se créer « comme une autre » : elle reprend chemins, équipes, temps et fournisseurs, classe par classe.
- 2026-11-26 — Une classe absente de la compagnie modèle prend le chemin habituel de sa classe, est marquée « à compléter » et devient un point de « Contrôles ».
- 2026-11-26 — Une unité sans liste de compagnies garde le comportement d'avant jusqu'au geste « En faire ma liste », qui ne change pas le résultat. [À CONFIRMER]
- 2026-11-30 — Une commande fixe passe au handling et au camion si « Part en camion » est coché, et revient à la plonge si « Revient à la plonge » est coché ; les deux sont cochés au départ. Une cantine sur place ne part pas en camion ; une commande que le camion d'un autre site vient chercher non plus.
- 2026-11-30 — « Part en camion » et la liste des compagnies que le handling ne charge pas sont un seul réglage, rangé à un seul endroit.
- 2026-11-30 — Le nombre de vols affiché ne compte pas les départs des commandes fixes.
- 2026-11-30 — Les vols importés restent, après une actualisation comme après la fermeture du navigateur, jusqu'à ce qu'un nouvel import les remplace ; ils entrent dans le fichier de sauvegarde.
- 2026-11-30 — L'outil ne charge jamais de vols d'exemple de lui-même : sans vols importés, il affiche 0 vol. Les vols d'exemple ne se chargent que sur demande, et se disent.
- 2026-12-03 — À 0 vol, une commande fixe se lit : les pages de « Lire » montrent la journée de ses départs, et la barre du haut dit « commandes fixes seules ». Sans départ fixe ce jour-là, elles disent « Aucun vol ».
- 2026-11-30 — Avec une liste, une classe d'une compagnie « Avec des vols » qu'aucun vol du programme ne porte ne se calcule pas ; les classes ajoutées à la main avant la liste se calculent comme avant.
- 2026-11-30 — La liste des compagnies se fait sur les réglages de l'unité (ce que ses équipes préparent, ses chemins, ses temps par vol), sans attendre aucun vol ; le programme d'exemple n'y entre jamais. Remplace la règle du même jour (« attendent l'import »).
- 2026-11-25 — Une fiche par commande, avec un récap des temps toujours accessible.
- 2026-11-30 — « Commandes » montre toutes les classes de la liste, avec ou sans vol le jour affiché ; la fiche d'une commande réunit son chemin, l'équipe et le temps par vol de chaque étape ; le récap des temps n'existe que dans « Commandes ».
- 2026-12-07 — Une commande se retire du programme depuis sa fiche, sur toute unité, avec ou sans liste des compagnies : « Retirer du programme », plus aucune équipe ne la prépare ; « Annuler » et ↶ le défont ; elle se remet depuis « Chemins ». Avec une liste, la fiche porte aussi « Ôter de la liste » : sa classe quitte la liste de sa compagnie, ses équipes gardent sa préparation. Deux gestes, nommés à part, chacun dit ce qu'il fait.
- 2026-12-10 — « Retirer du programme » exclut une commande que le programme de vols porte, même déclarée à la main : sa déclaration reste, elle se lit dans « Retirées du programme » et « La remettre au programme » la ramène avec sa déclaration. Seule une commande que sa déclaration fait exister (aucun vol ne la porte) perd sa déclaration.
- 2026-11-24 — Le tableau de tous les temps et la fiche d'équipe montrent le même champ : une valeur changée ici se lit là-bas.
- 2026-11-24 — Un temps par vol qui ne sert plus (la commande a quitté le chemin) est retiré.
- 2026-11-24 — Ce retrait épargne les commandes absentes du programme chargé et les valeurs « toutes compagnies ». [À CONFIRMER]
- 2026-11-24 — La charge fixe journalière d'une équipe passe dans ses réglages avancés. [À CONFIRMER]

## 6. Interface : organisation

- 2026-11-17 — Deux publics : ceux qui lisent les résultats, ceux qui paramètrent ; un interrupteur « Lecture seule » replie et verrouille le paramétrage.
- 2026-11-11 — Les résultats répondent à cinq questions, dans cet ordre : combien de personnes par service ; où et quand ça coince ; à quelle heure chaque service finit, avec combien d'heures sup ; ce qui part en retard (les seules exceptions, avec leur cause) ; ce que change un scénario.
- 2026-11-26 — Menu : « Lire » (Synthèse, En direct, Planning, Période, Détails, Comparer), puis « Régler » dans l'ordre du travail (Commandes, Services et équipes, Chemins, Programme des vols, Planche retour, Réglages, Contrôles), puis « Fichiers ».
- 2026-12-04 — Le calage a sa page, « Calage », dans « Régler », entre « Réglages » et « Contrôles » ; « Période » ne fait que lire l'effectif prévu du calage utilisé.
- 2026-11-26 — L'accueil devient une entrée du menu, au-dessus de « Lire », et guide dans l'ordre du travail. [À CONFIRMER]
- 2026-11-14 — Une chose, un endroit ; une seconde vue (un tableau) est permise si elle reste liée dans les deux sens.
- 2026-11-14 — Les réglages sans effet sont masqués ; seuls les vraiment inutiles sont supprimés.
- 2026-11-19 — La page du plan quitte le menu ; ses données restent, elle s'ouvre par « Aller à… ».
- 2026-11-19 — « En direct » s'ouvre en relief ; la vue à plat ne s'ouvre que par « Aller à… ».
- 2026-11-25 — La vue en relief d'« En direct » est gardée ; seules ses couleurs suivent le visuel. (remplacée le 2026-12-02)
- 2026-12-02 — Règle 18 de la charte : la vue en relief d'« En direct » reste ; dans sa scène, les formes, les ombres, les personnages et le mouvement peuvent changer ; le reste de la charte s'y applique ; ce qui s'y montre sans venir du calcul est dit dans la légende. Cette ligne remplace celle du 2026-11-25.
- 2026-12-10 — Évolution 40 (PROMPT 52, retouches 52.1 et 52.2) : la vue en relief prend des neutres chauds, le décor en retrait et l'activité devant — le sol d'une zone crème, le couloir au fond de la page, des murs et des meubles taupe, des machines ardoise, un trait fin sur le dessus de chaque boîte ; les teintes « attend » et « coince » s'écartent du sol au moins autant que dans la base ; contre le sol d'une zone, le corps d'une personne dans chaque état, le trait d'une bulle et le corps d'un retour sale tiennent 3 pour 1 au moins, et les meubles pèsent moins que les personnes. Un chariot a un corps d'inox, le même pour tous, et porte la couleur de sa compagnie, celle de sa pastille dans tout l'outil, choix de l'utilisateur compris : de près, une pastille carrée sur une face vue, ou son dessus dans une file serrée, où le voisin cache ses faces ; de loin, quand elle ferait moins de 3 pixels à l'écran, son dessus ; un chariot d'équipement garde de près son bandeau ; un chariot sans compagnie prend le ton neutre ; un retour sale garde le corps entier à sa couleur. La couleur par sorte est écartée : le bleu des repas est celui des personnes au travail. Une personne se dessine 1,2 fois plus grande que le décor, à la même place. Sous 10 pixels par mètre, les détails ne se dessinent pas. L'état des personnes se dit aussi par des bulles, « … » par équipe et « II » sur l'aire de pause, jamais une par personne ; quand plus de trois bulles « … » se poseraient dans une zone, une par service, avec leur total ; quand plus de trois services d'une zone auraient la leur, une seule pour la zone, avec le total. Le socle, les ombres, les tables sur pieds, les cartons, les coiffes et le voyant du bras d'une ligne (à la couleur du travail, plus l'accent) restent.
- 2026-11-13 — Vue en direct : générée par des règles à partir des réglages, schématique ; exactement les équipes et les personnes réglées ; tables, trolleys ou rayonnages selon le service ; une ligne robot dès qu'il y a un robot ; autant de tunnels de plonge que réglés ; caméra libre, sans bibliothèque.
- 2026-11-16 — Vue en direct : la disposition des zones et leur part de surface sont des réglages de l'utilisateur.
- 2026-11-17 — Vue en direct : à l'ouverture, une vue légèrement tournée, colonnes de gauche à droite.
- 2026-11-26 — Vue en direct : le panneau « En ce moment » est fermé à l'ouverture, un bouton l'ouvre ; la ligne des chiffres cumulés reste visible.
- 2026-11-26 — Synthèse : huit colonnes (Service, Besoin, Présents, Écart, Matin, Après-midi, Occupation, Fin et heures sup) ; « Pic au travail », « Attente d'un arrivage » et « Personnes sans travail » en sortent.
- 2026-11-26 — Ces trois colonnes restent lisibles dans le détail d'un service et dans les exports. [À CONFIRMER]
- 2026-11-03 — La vue « Charge » est dans le Planning, au-dessus du planning des équipes.
- 2026-11-24 — Le Planning et « En direct » gardent le jour et l'heure choisis quand la journée change.
- 2026-11-23 — Un point de « Contrôles » mène droit à l'endroit qui le règle.
- 2026-11-19 — Chemins : les fournisseurs sortent du schéma ; « Chemins › Fournisseurs » (« Qui se fournit où ») est le seul endroit où leurs clients se règlent. (remplacée le 2026-12-07)
- 2026-12-07 — Le tableau « Qui se fournit où » est retiré de « Chemins » : la fiche d'une commande est le seul endroit où ses fournisseurs se règlent.
- 2026-12-07 — Le rapport d'import de l'export de l'ERP s'ouvre dans un panneau à côté de « Programme des vols », par « Voir le rapport » ; la page n'en garde qu'une ligne (« Rapport d'import : 30 vols gardés, 15 livraisons écartées. ») ; dans le panneau, rien ne se replie ; un seul panneau à la fois.
- 2026-11-24 — Chemins : « Qui le suit » se lit comme la liste nommée des commandes du chemin ; le chemin par défaut d'une classe sort de l'écran.
- 2026-12-08 — « Services et équipes » : la liste des services est une liste plate ; « + Ajouter un service » ouvre ses champs à la place de la fiche ; la fiche d'un service a trois onglets, « Équipes », « Temps par vol », « Réglages avancés », à la manière de « Liste · Étapes », et plus rien ne s'y replie ; l'onglet vaut pour la visite, un lien venu d'ailleurs ouvre le bon.
- 2026-12-08 — La fiche d'une équipe : les têtes de compagnie et de classe de « Ce qu'elle prépare » sont des étiquettes ; on coche commande par commande (les chemins se font à la main, cela sert de contrôle). « Dans l'ordre : » est une ligne de texte.
- 2026-12-08 — « Chemins » : la liste des chemins est une liste plate ; « + Ajouter un chemin » ouvre ses champs à la place de la fiche ; la fiche d'un chemin a trois vues, « Schéma », « Qui le suit » (un tableau : Commande, Son chemin, Pourquoi), « Commandes retirées ». « Points à regarder ici » devient une ligne qui compte les points et mène à « Contrôles », où chacun a son bouton.
- 2026-12-08 — « Contrôles » : tous les points se lisent, sans repli, et chaque objet se lit, sur la page ou dans le panneau de son point (précisé le 2026-12-11) ; chaque colonne défile dans sa zone.
- 2026-12-08 — « Fichiers » : deux vues, « Sauvegarde » et « Classeurs Excel », et un seul « ? » pour la page ; un lien venu d'ailleurs ouvre « Classeurs Excel » ; un classeur vide est un lien.
- 2026-12-09 — « Réglages » : une section à la fois, choisie à gauche ; chaque section tient le budget de la charte. Son aide passe derrière le « ? » de la page, sous le nom de la section, avant celle de la page ; aucune section n'a plus son propre « ? ». « Réglages avancés » ne se replie plus : un titre et ses champs, sous un trait. Sous un champ restent son défaut et, s'il est grisé, sa raison en peu de mots ; une phrase trop longue est coupée, en entier derrière le « ? ».
- 2026-12-09 — « Détails › Commandes » : les commandes retirées du programme sont une liste plate, comme dans « Chemins › Commandes retirées » : un titre « Retirées du programme », une rangée par commande, « La remettre au programme » au bout ; longue, la liste défile dans sa zone, au-dessus du tableau.
- 2026-12-09 — « Réglages » : tout réglage se défait (règle 19 de la charte). Chaque geste affiche une notification qui dit ce qui a changé, en moins de douze mots, avec « Annuler » ; Ctrl+Z et ↶ le défont, ↷ le refait, sur la page. Une saisie refusée n'entre pas dans l'historique ; plusieurs frappes dans un champ, ou un glissé du curseur, font un seul pas, à la sortie du champ ou à la validation. Les horaires des vols (le décalage, « Repas prêts … avant le départ ») et les seuils d'alerte ont leur historique.
- 2026-12-09 — « Contrôles » : la ligne « Dernier réglage changé à HH:MM : … » tient en moins de douze mots ; un texte plus long se coupe, « … » au bout ; le texte entier se lit derrière le « ? » de la page.
- 2026-12-10 — Les horaires des vols (le décalage de tous les vols, « Repas prêts … avant le départ ») sont des réglages comme les autres : ils restent après une actualisation, entrent dans « Tout sauvegarder » et « Exporter sans les vols », et un changement se dit « Non sauvegardé », défait aussi. Une sauvegarde qui n'en porte pas les remet à leurs défauts ; « Remettre l'outil à zéro » aussi.
- 2026-12-10 — « Contrôles » : un décalage des vols qui n'est pas nul se lit, en information (« Les vols sont décalés de +N min. »), avec un bouton vers « Réglages › Horaires des vols » ; il ne compte pas parmi les points à corriger.
- 2026-12-10 — Les pages « Détails » : un geste qui y écrit un réglage (« La remettre au programme », la carte du handling de « Détails › Vols ») se défait par ↶ et Ctrl+Z et se refait par ↷, comme sur « Réglages » ; ↶ y défait le dernier geste sur les équipes, où qu'il ait été fait.
- 2026-12-10 — « Période » : la phrase de la page dit la période (« Mars 2031 : 31 journées de vols, du 01/03 au 31/03. ») ; à droite, le calage utilisé et ce qu'il vaut, avec les mots et la couleur d'état de la liste des calages de la page « Calage » (« tient les seuils », « ne tient pas les seuils », « à refaire »), « Relancer la période », l'export, « ? » ; quatre vues, à la manière de « Liste · Étapes » : « Vue d'ensemble » (quatre chiffres, la courbe des personnes et les heures sup, le mois, les jours à regarder), « Par service » (une rangée par service, sa petite courbe, la mesure et le mois au choix), « Jour par jour » (un jour par rangée, son détail par équipe et par compagnie à côté), « Avant et après calage » (ce que le calage utilisé change, et son verdict sur les mois passés ; sans calage utilisé, le calcul et le réel des mois passés quand ils couvrent la période). La vue vaut pour la visite ; en changer ne recalcule rien. Plus de tableau à une colonne par service ni de défilement sur le côté. Avec un calage, le calcul reste le premier chiffre : tout ce qui vient du calcul est le même avec ou sans calage ; le prévu calé s'ajoute, « d'après les heures réelles », en seconde ligne du premier chiffre (« calage partiel » quand il ne relie qu'une partie des services), en seconde ligne de la courbe avec sa fourchette, et en une colonne de « Jour par jour » ; le « ? » dit ce que ce second nombre compte et que le premier ne compte pas (RETOUCHE 51.1).
- 2026-12-10 — « Mettre en place le handling » est un seul geste : « Annuler », ↶ et Ctrl+Z le défont en entier, le service qu'il a créé dans le plan compris ; ↷ le refait en entier. Sa notification dit que le service a été créé, quand il l'a été.
- 2026-12-09 — « Contrôles » : un point dit son constat, en une phrase de moins de douze mots, sans conseil ; un même constat ne se répète pas : les objets qu'il touche font un seul point, compté (seul, l'objet est nommé). Son « ? » ouvre un panneau à côté de la page : le conseil (quoi faire, et pourquoi) et la liste de ses objets, chacun avec son lien, ses gestes et « C'est voulu ». Le bouton du point mène au premier objet. La pastille du menu compte les points de « Bloquant » et « À corriger ».
- 2026-12-10 — « Calage » : le calage se calcule, il n'apprend pas. Le bouton de la page est « Calculer un calage » ; la page dit « Calcule sur … », « Calculé sur N jours », « mois passés » ; sa barre de progression prend la couleur de l'état « au travail ».
- 2026-12-11 — « Période » lit toute la période : elle ne porte pas la barre « Journée de vols ». Son en-tête dit l'état de la période ; le jour choisi reste choisi sur les autres pages, et les liens de « Période » vers une journée y mènent, la barre montrant ce jour (évolution 44 a).
- 2026-12-14 — Le fil d'Ariane nomme le groupe du menu (« Lire », « Régler »), jamais une partie que le menu ne montre pas ; son lien mène à la première page du groupe. « Fichiers », seul dans son groupe, se nomme seul. « Aller à… » dit le même groupe (évolution 46 e).

## 7. Interface : règles de page (charte validée le 2026-11-26)

- 2026-11-26 — Sur la page : le titre, l'objet principal, une action ; ce qui sert à chaque visite reste visible.
- 2026-11-25 — Le reste s'ouvre dans un panneau à côté de la page, qui reste visible ; jamais un panneau dans un panneau ; une fenêtre par-dessus la page ne sert qu'à une question.
- 2026-11-26 — Budget d'une page : 150 mots au plus hors tableaux ; une phrase d'explication au plus, le reste derrière un « ? » ; aucune section à déplier ; 12 boutons visibles au plus ; 7 colonnes au plus par tableau. Exceptions : le tableau de tous les temps ; la Synthèse, à huit colonnes. (remplacée le 2026-12-08)
- 2026-11-26 — Le budget est tenu par des tests à cliquet : l'écart d'une page d'aujourd'hui ne peut que baisser ; une page nouvelle n'a droit à aucun écart.
- 2026-11-26 — Un seul bouton plein par écran ; « Contrôles » seul en a un par point bloquant.
- 2026-11-26 — Dans « Contrôles », seul le premier bouton d'un point bloquant est plein. [À CONFIRMER]
- 2026-11-19 — La fenêtre ne défile pas ; aucun texte sous 13 px ; les colonnes prennent la largeur. Écran de référence : 1 366 × 768.
- 2026-11-26 — Des listes plates : un seul cadre, des rangées séparées par un trait, la rangée choisie sur le fond pâle de l'accent avec un trait d'accent à gauche.
- 2026-11-25 — La barre « Journée de vols » tient sur une ligne, avec une étiquette d'état courte ; « Simuler la période » n'est que dans « Période ».
- 2026-11-26 — Tout réglage se défait (« Annuler », Ctrl+Z) ; chaque saisie affiche une notification avec « Annuler » ; une question bloquante est réservée à la perte de données.
- 2026-11-26 — La réponse vient en moins d'une seconde, et l'effet d'un réglage se voit.
- 2026-11-26 — Une valeur fausse est refusée avec un message qui dit quoi faire ; une valeur inhabituelle est signalée, pas refusée.
- 2026-11-25 — Seuils de valeur inhabituelle : plus de 24 heures par vol pour une personne, plus de 200 personnes dans une équipe. [À CONFIRMER]
- 2026-11-26 — Aucun bouton n'écrit un réglage à la place de l'utilisateur sans le lui montrer.
- 2026-11-25 — L'état de sauvegarde se lit en haut de l'écran ; le navigateur prévient à la fermeture s'il reste des changements ; la page de secours exporte tout.
- 2026-11-25 — Un clic sur l'état de sauvegarde télécharge la sauvegarde complète. [À CONFIRMER]
- 2026-11-26 — Un changement non sauvegardé est une écriture dans une entrée de la sauvegarde ; ce que le calcul écrit de lui-même ne compte pas. [À CONFIRMER]
- 2026-11-26 — Tout écran nouveau passe d'abord en maquette, dans le même visuel.
- 2026-12-07 — « Contrôles » : le bouton de chaque point ne compte pas dans le budget de boutons de la règle 8. (remplacée le 2026-12-08)
- 2026-12-07 — Deux exceptions de plus à la règle 8 : la vue « Étapes » de « Détails › Commandes », une colonne par service, où le bouton de chaque étape ne compte pas ; « Planche retour », où le ✕ de chaque ligne ne compte pas. Les mots, les phrases et les sections à déplier de ces deux pages restent au budget. (remplacée le 2026-12-08)
- 2026-12-08 — Règle 8 de la charte : 150 mots au plus hors tableaux et listes ; une phrase d'explication au plus, le reste derrière un « ? » ; aucune section à déplier ; 12 boutons visibles au plus, sans compter les gestes d'une rangée de tableau ou de liste ni les étapes d'un schéma ; 7 colonnes au plus par tableau. Trois exceptions : la grille de tous les temps, dense par rôle ; la Synthèse, à huit colonnes ; la vue « Étapes » de « Détails › Commandes », une colonne par service. Les exceptions de « Contrôles » et de « Planche retour » disparaissent : la règle générale les couvre. Une liste, pour la mesure, est une liste plate au sens de la règle 11 (un seul cadre, des rangées) ; les phrases longues d'une rangée ne comptent pas comme phrases d'explication. Cette ligne remplace celles du 2026-11-26 (budget d'une page) et du 2026-12-07 (« Contrôles », « Étapes », « Planche retour »).
- 2026-12-14 — Une notification dit ce qui a changé en moins de douze mots, sur toute page (évolution 46 a).
- 2026-12-14 — La grille du Planning est un tableau (rôle `table`) : une rangée par équipe, son nom en en-tête de rangée, ses barres dans une cellule ; un groupe de rangées par groupe de services, son nom en en-tête. Ses noms d'équipe et de service ne comptent pas dans le budget de mots de la règle 8 ; la navigation de barre en barre au clavier, le panneau d'une barre et la légende restent (évolution 46 d).

## 8. Visuel

- 2026-11-25 — Direction « Profonde » : menu bordeaux sombre uni (`#2E0F1A`), fond clair chaud (`#FBF8F6`), encre `#2A1F23`, cartes blanches arrondies (rayon 14 px), police Inter, chiffres tabulaires, pas de dégradé.
- 2026-11-25 — Couleur d'action : caramel foncé `#B95B0F` (le texte blanc sur le caramel clair n'est pas assez lisible) ; elle sert à l'action et au choix, rien d'autre ; les liens sont en texte foncé souligné.
- 2026-11-25 — Les jetons du visuel vivent dans une feuille propre à la version 1 ; aucune couleur écrite en dur dans un écran ; la version 2 garde son visuel.
- 2026-11-25 — Deux thèmes, clair et sombre ; contraste de 4,5 pour 1 ; cibles de 24 px ; tout se fait au clavier ; phrases en minuscules, sans capitales espacées.
- 2026-11-25 — Saisi, repris, calculé : une valeur saisie est un champ sur fond pêche, en gras ; une valeur reprise, un champ au fond de carte, en italique gris ; un nombre calculé, du texte sans cadre.
- 2026-11-25 — La compagnie a une pastille de couleur, la classe une étiquette avec un point de couleur, partout les mêmes ; le texte lu ne change pas.
- 2026-11-25 — La couleur d'une compagnie est un réglage de l'utilisateur.
- 2026-11-25 — Douze teintes au choix, pas une couleur libre ; le choix garde le rang de la teinte ; sans choix, couleur automatique par ordre alphabétique ; les choix voyagent avec la sauvegarde. [À CONFIRMER]
- 2026-11-25 — Couleurs des classes : Équipage bleu, Économie vert, Premium violet, Business bordeaux, repas spéciaux ocre. [À CONFIRMER]
- 2026-11-25 — Un état, une couleur, partout : au travail bleu, attend ocre, en retard rouge, a fini gris ; jamais la couleur seule, toujours avec un mot ou une forme.
- 2026-11-25 — Le logo et le nom de la société ne vont pas dans le dépôt : ils seront un réglage de l'utilisateur. [À CONFIRMER]
- 2026-11-25 — Le numéro de version est au bas du menu. [À CONFIRMER]
- 2026-12-10 — « Période » : une couleur pour un sens, la même dans les quatre vues : le calcul (les personnes, le simulé du calage, aux temps par vol) garde le bleu de la page, `--ds-d1` ; le prévu calé et sa fourchette prennent `--ds-d3`, qui ne sert à rien d'autre sur la page, le même dans la vue d'ensemble, « Jour par jour » et « Avant et après calage » (RETOUCHE 51.1) ; le jour le plus chargé, « au-dessus de la moyenne » et ce que le calage ajoute en `--ds-d4` ; les heures sup en `--ds-d6` ; les retards, la couleur du retard ; « sans souci », « à l'heure » et « tient », celle de « à l'heure » ; « en dessous de la moyenne » et ce que le calage retire, un gris de texte ; le réel des mois passés, la couleur du texte. Les jours du calendrier ont trois teintes pâles, des jetons des deux thèmes (`--ds-jour-sans-souci`, `--ds-jour-heures-sup`, `--ds-jour-retards`) ; jamais un dégradé de rouge pour une quantité ; les nombres restent en couleur de texte, la couleur va à une marque à côté.
- 2026-12-11 — « Période » : les verdicts prennent les couleurs d'état de la page « Calage » (`.ca-etat` : « tient », « ne tient pas », « à refaire »), avec leurs mots, dans l'en-tête comme dans les critères d'« Avant et après calage », dans les deux thèmes ; la marque (✓, ✗) reste : jamais la couleur seule (évolution 44 c).
- 2026-12-14 — Toute barre de progression prend `--ds-travail`, la couleur de l'état « au travail » (« Calage », « Période »), dans les deux thèmes.

## 9. Vocabulaire

- 2026-11-14 — « équipe » (pas « atelier »), « chemin » (pas « parcours »), « temps par vol » (pas « barème »).
- 2026-11-26 — Un mot pour une chose : compagnie, classe, commande (une compagnie × une classe), commande fixe, service, équipe, chemin, temps par vol, fournisseur, client.
- 2026-11-26 — Les mots du métier, pas ceux de l'outil ; l'unité d'une valeur s'écrit dans son champ.
- 2026-11-13 — « Arrivage » : les lots livrés ensemble. « À la limite » et « en sur-effectif » : les deux statuts d'un service au calage.
- 2026-11-26 — Un seul mot par jour de travail : « J-2 », « J-1 », « J » (plus de « veille »). [À CONFIRMER]
- 2026-11-26 — Renommages : « Détails » → « Journée en détail » ; « Réglages » → « Règles du calcul » ; « Retours » → « Planche retour ». [À CONFIRMER]
- 2026-12-07 — Les classeurs et les fichiers de vols s'écrivent avec les mots du métier (« Vol », « Avion », « Départ ou retour » : « départ », « retour », « Heure de départ », « Business »…, « Repas spéciaux ») ; les anciens en-têtes et les anciennes valeurs se lisent toujours, sans avertissement. Le nom d'une colonne du fichier de l'utilisateur reste le sien, entre guillemets.
- 2026-12-11 — « Période » : tout nombre tiré du calage (le simulé de ses groupes, le prévu calé, leur écart, la fourchette, le réel des mois passés) s'écrit en ETP ; ceux du calcul, en personnes. Le simulé des groupes du calage se dit « aux temps par vol », le mot de la page « Calage » (il se disait « le calcul tel quel du calage », dans la décision du 2026-12-10 sur les couleurs) ; « le calcul tel quel » ne dit plus que le calcul sans calage, dans l'en-tête, et dans les mots de « Calage » que reprend la colonne « Ce que fait le calage » (évolution 44 b).
- 2026-12-11 — « D'un bloc » : une équipe qui fait aussi l'étape d'avant de son chemin (`fusion`) la fait « d'un bloc » : « Fait aussi l'étape d'avant ? », « Prépa + Montage, d'un bloc », « D'un bloc avec » dans le classeur des équipes. « Chaîne » et « chaîne manuelle » ne nomment plus que la chaîne manuelle.
- 2026-12-11 — « Classeur des mois passés » : le classeur qui donne au calage les vols et les heures de mois passés (avant, « classeur standard d'apprentissage ») ; son modèle s'appelle `classeur-mois-passes.xlsx` ; un classeur à l'ancien nom se lit toujours.

## 10. Questions ouvertes

- 2026-11-17 — Dans la simulation, l'équipe de nuit de la plonge vient souvent alors qu'il n'y en a pas aujourd'hui : cause non établie. [À CONFIRMER]
- 2026-11-17 — Heure réelle de retour du sale : à observer sur quelques jours avant tout changement. [À CONFIRMER]
- 2026-11-25 — Mesure de la prise en main : cinq collègues, cinq tâches chronométrées, un questionnaire, avant et après les évolutions de l'interface. [À CONFIRMER : le moment]
