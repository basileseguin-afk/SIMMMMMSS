# Cahier des charges consolidé et écarts — 23 septembre 2026

Ce document rassemble **tout ce qui a été demandé** depuis le début du projet
(17 septembre) : le cahier des charges initial (`prompt-simulation-newrest`),
la feuille de route d'Astra (17/09) et les demandes de Basile au fil des
échanges. Pour chaque exigence : sa **source**, son **état vérifié dans le
code** au 23/09, et l'**écart** restant.

Légende : ✅ fait · 🟡 partiel · ❌ absent · ⏸ reporté · ⛔ abandonné ou remplacé par une décision

Aucune donnée réelle de l'unité ne figure ici : le dépôt est public.

---

## 1. La finalité, telle qu'elle est aujourd'hui

Simuler la production de l'unité de catering aérien d'Orly — une journée aujourd'hui, **plusieurs journées enchaînées** à terme (objectif confirmé le 23/09) — pour :

1. **voir où et quand se forment les bouchons** selon les vagues de vols ;
2. **mesurer la charge** et optimiser le personnel par service ;
3. **tester des scénarios** (effectifs, cadence robot, tunnels, horaires de vols)
   et les comparer A / B.

La simulation est alimentée par les **man-minutes** et le **programme de vols**.
Depuis le 23/09, elle doit aussi être **compréhensible par quelqu'un qui n'est
pas du métier de l'informatique**, et se lire **en images plus qu'en texte**.

Le modèle a changé deux fois de nature. Il est utile de le garder en tête avant
de relire le cahier des charges initial :

| Date | Décision de Basile | Effet |
|---|---|---|
| 18/09 | Plan et vols réels **privés** | Le dépôt public ne porte que des données fictives |
| 21/09 | « Le partie table etc […] on abandonne » | Fin des tables, chaînes et grille 50 × 50 ; place aux **ateliers de travail** sans emplacement |
| 23/09 | Arrêter l'**unité par passager** | Barème et matériel **par vol** |
| 23/09 | **Parcours** en branches parallèles qui se rejoignent | Chaque compagnie × classe suit un chemin (YC sans cuisine ni légumerie) |
| 23/09 | Fusionner parcours et ateliers | Tableau « Qui prépare quoi » |

---

## 2. Cadre, contraintes, méthode de travail

| # | Exigence | Source | État | Écart / commentaire |
|---|---|---|---|---|
| C1 | Application navigateur en HTML/CSS/JS sans dépendance, hors ligne | CdC initial §9 | ✅ | Plus un fichier unique : un site en plusieurs fichiers, servi par GitHub Pages (demande du 18/09 « lancer directement dans GitHub ») |
| C2 | Un **seul fichier HTML** ouvrable en double-clic | CdC initial §9 | ⛔ | Remplacé par le site multi-fichiers ; il s'ouvre aussi en local (`index.html`) |
| C3 | Plan de l'unité et vols réels **jamais publiés** | 18/09 | 🟡 | `.gitignore`, `plan-prive/`, `prive/` en place. **Reste : purger `refs/pull/1..3/head` via GitHub Support** (action de Basile, jamais envoyée) |
| C4 | Un fichier qui dit, à chaque commit, ce qui a changé et où | 17/09 | ✅ | `CHANGELOG.md` |
| C5 | Un fichier de bugs à relire et remplir après chaque revue | 18/09 | ✅ | `BUGS.md` — à tenir à jour après chaque revue |
| C6 | Travail à deux assistants (Claude, Astra) sur le même dépôt | 17-19/09 | ✅ | Pas de conflit en cours ; Astra n'a pas poussé depuis la refonte du 21/09 |
| C7 | Contraste lisible en thème sombre | 17/09 | ✅ | Abandonné le 23/09, revenu en option le 08/10 avec la refonte (voir §11) : thème clair par défaut ; le contraste AA des deux thèmes est vérifié par `contraste.test` |
| C8 | S'inspirer des meilleurs simulateurs industriels open source | 18/09 | ✅ | `docs/ETUDE_OPEN_SOURCE.md` ; noyau à événements discrets inspiré de SimPy |

## 3. Le plan de l'unité

| # | Exigence | Source | État | Écart |
|---|---|---|---|---|
| P1 | Plan 2D de l'unité, orienté Sud → Nord, toutes les zones étiquetées | CdC §2, §6 | ✅ | Fond réel chargé depuis `plan-prive/` (absent du dépôt public) |
| P2 | Zones à la bonne taille et au bon endroit, **corrigeables** | 17/09 | ✅ | Éditeur de plan (« Modifier le plan ») ; 8 zones restent marquées « à confirmer » |
| P3 | Formes libres (polygones), pas seulement des rectangles | 17/09 | ✅ | |
| P4 | Couleurs choisies à l'édition visibles dans la simulation | 21/09 | ✅ | |
| P5 | Ajouter une zone de production (ex. **Armement 2**) | 21/09 | ✅ | Annexes ; elles apparaissent dans les services et les liens |
| P6 | Zoom nettement amélioré ; cliquer un service zoome dessus | 19/09, 21/09 | ✅ | |
| P7 | Stockages dessinés (congélateurs, frigos, frigo handling, zones de mise à dispo) | CdC §2, §6 | 🟡 | Stockages par service décrits et dessinés ; **ils ne limitent pas le flux** (voir M12) |

## 4. Données d'entrée

| # | Exigence | Source | État | Écart |
|---|---|---|---|---|
| D1 | Import du programme de vols (départs et retours) | CdC §4, 23/09 | ✅ | Excel `.xlsx` et CSV ; export aller-retour |
| D2 | Colonnes BC, PC, YC, **CREW**, **SPML** | CdC §4, 22/09 | ✅ | |
| D3 | Import des **man-minutes** et format défini | CdC §4, 23/09 | ✅ | Classeur « Barème » ; `docs/FORMATS_EXCEL.md`. **L'étude réelle n'est pas encore importée**. Version 1 : un calage « × a » peut corriger les minutes d'un service (« Appliquer au barème », M22), et s'annuler à l'identique |
| D4 | Man-minutes **par vol**, plus par passager | 23/09 | ✅ | |
| D5 | Man-minutes **par compagnie × classe** pour certains services | 23/09 | ✅ | Grille compagnie × classe, service par service |
| D6 | Import des effectifs (staffing) | CdC §4 | ✅ | Classeur « Ateliers » (équipes, horaires, personnes) |
| D7 | Piloter les ateliers depuis Excel : modifier, **ajouter** des compagnies × classes | 23/09 | ✅ | |
| D8 | Passagers, nombre de vols et échéance **lus dans l'import**, jamais ressaisis | 22/09 | ✅ | |
| D9 | Lire l'**export Winrest** réel (lignes de prestations, dossiers, `Qty` / `Final Qty`) | Feuille de route §2, étape 1 | ✅ | Version 1 (banc d'essai, évolution 13) : l'onglet « Flights » tel quel, dans la page et par `outils/importer-flights.cjs` ; une livraison = un vol, `Guest qty` une fois par type, équipages, réserves, vols fictifs, statuts annulés, par des règles réglables et sauvegardées (`FORMATS_EXCEL.md` § 7). L'export ne donne que des départs : pas de retours |
| D10 | Jeu d'exemple embarqué (plusieurs compagnies, vague matin et soir) | CdC §9 | ✅ | Fictif : 12 départs, 6 retours. Version 1 (évolution 30) : il ne se charge que sur demande (« Charger des vols d'exemple »), et se dit |
| D11 | Traçabilité des sources et rapport d'import (acceptées, ambiguës, rejetées) | Feuille de route étape 1 | ✅ | Pour l'export Winrest (évolution 13) : acceptées = les vols gardés, par jour et par compagnie ; ambiguës = les points à vérifier (une valeur qui change dans une livraison), avec les types ignorés, les réserves fondues, les vol_id suffixés ; rejetées = les livraisons écartées et leur motif ; dans la page et en classeur. Reste : les autres imports (vols Excel ou CSV, réel, planning, classeurs) refusent toujours en bloc, sans rapport « ambigu » ; le programme ne garde pas son rapport d'origine après un rechargement (l'outil l'écrit, `--rapport`). Version 1 (évolution 30) : le programme importé, lui, reste après un rechargement, avec le nom de son fichier et la date de l'import |

## 5. Le modèle de production

| # | Exigence | Source | État | Écart |
|---|---|---|---|---|
| M1 | Moteur à **événements discrets** | CdC §5 | ✅ | `moteur/noyau.js` (JavaScript) |
| M2 | Moteur de référence en **Python / SimPy** | Feuille de route §3 | ⛔ | **Décidé le 23/09 : un seul moteur, en JavaScript** (voir §14). Il tourne à l'identique dans le navigateur et en ligne de commande (Node) pour les calculs en série |
| M3 | **Atelier de travail** = une équipe dans un service : heure de départ, nombre de personnes, ce qu'elle fait ; **heure de fin calculée** | 21/09 | ✅ | |
| M4 | Un atelier fabrique **plusieurs compagnies × classes**, reliées d'un service à l'autre | 21/09 | ✅ | Via les parcours |
| M5 | Atelier **robot** : débit, classes, personnes (avec minimum), heure d'allumage, pauses machine | 21/09 | ✅ | |
| M6 | **Pauses** : 8 h de présence dont 1 h de pause — 3 h de travail, 15 min, 3 h, 45 min, puis 1 h ; avant le 06/10 : 15 min après 3 h, 30 min après 6 h, 8 h 15 | 22/09 | ✅ | Réglable ; l'arrêt programmé (machine, local) est séparé |
| M7 | **Plonge** : débit par tunnel **et** plafond de l'ensemble | 22/09 | ✅ | |
| M8 | **Mise à disposition** (magasin, appros…) : ni man-minutes ni durée | 22/09 | ✅ | |
| M9 | **Boucle du matériel** : départs → retours → plonge → propre ; stock = retours − départs | 22/09 | 🟡 | Un seul compte pour tout le matériel ; pas de distinction trolley / porcelaine / compagnie. Sur une période (version 1, évolution 10 — `BANC_ESSAI.md` § 9), **le report d'un jour sur l'autre** : le sale non lavé et le stock propre passent au lendemain, et en « J+1 » le sale du jour vient des départs de la veille ; dans la page, la journée choisie part du sale que la veille lui laisse dans la période calculée |
| M10 | **Parcours** en branches parallèles qui se rejoignent ; YC sans cuisine ni légumerie ; branche magasin → montage | 23/09 | ✅ | Depuis le 23/09 au soir : un graphe de nœuds et de liens (voir E11) |
| M11 | **Simuler plusieurs journées enchaînées** — cuisine J−2, prépa J−1, CRL du soir le matin de J | Feuille de route étape 2 ; **objectif final confirmé le 23/09** | 🟡 | Version 1 (évolution 10 — `BANC_ESSAI.md` § 9) : un programme de vols **daté**, joué jour après jour (`moteur/periode.js`), avec un **bilan par jour de travail** (chaque équipe au jour des vols + son `jour`) et sur la période. Passent d'un jour au suivant : le sale et le propre ; **pas encore** les lots non finis, les retards ni les préparations d'avance. Dans la page : un sélecteur de journée de vols, « Simuler la période » (par étapes, Annuler, « à relancer » après un réglage modifié) et la page Résultats › Période (jour de travail × service, totaux et moyennes par mois, détail par équipe et par compagnie ; la charge et l'arrondi au service, M19) ; l'outil `outils/simuler-periode.cjs` ; le classeur Excel de la période, le même depuis la page et l'outil (`FORMATS_EXCEL.md` § 4) |
| M12 | Stockages à **capacité finie** (frigos, frigo handling) qui bloquent le flux | CdC §4, feuille de route étape 5 | ❌ | Décrits sur le plan, sans effet sur le calcul |
| M13 | **Compétences** et affectation des personnes (vivier partagé entre ateliers) | Feuille de route étape 3 ; 21/09 | ❌ | Le vivier partagé a disparu avec la refonte ; chaque équipe a son effectif propre. Pour comparer au réel (M20), les rôles de l'unité se rangent en lignes de services ; ni compétence ni affectation de personne |
| M14 | Loi de charge : temps fixe, temps par lot, temps par pièce | Feuille de route étape 3 | ❌ | Travail = minutes par vol × nombre de vols ; linéaire |
| M15 | Robot réservé à l'économie de certaines compagnies | Feuille de route §2 | ✅ | C'est l'utilisateur qui confie les classes au robot |
| M16 | Circulation des personnes entre services (runners) | 17-18/09 | 🟡 | Décrite dans « L'unité » ; **le calcul ne déplace personne** |
| M17 | Aléas (pannes, absences, retards de livraison) | Feuille de route étape 8 | ❌ | Calcul déterministe, assumé et écrit ; à ouvrir plus tard. Un calage (M21) chiffre l'écart au réel qui reste : la bande P10–P90 de ses erreurs hors échantillon, sans rien simuler d'aléatoire |
| M18 | **L'équipe d'un robot suit les vols** : le travail autour de la ligne (chargement, montage, runner) se budgète par vol | Banc d'essai, évolution 9 | ✅ | Version 1 (`BANC_ESSAI.md` § 10) : dans un service de robots (une annexe où ne travaillent que des robots, comme le Robot sous le Montage) à effectif calculé, avec des heures par vol à son barème **propre**, comme une équipe à la main, au moins son minimum ; ailleurs, sur demande ; sa ligne va toujours à son débit. Sans ces heures (le barème repris du Montage ne compte pas), ou « Constant (saisi) », l'effectif saisi |
| M19 | **La charge de chaque équipe, et l'arrondi au service** : ne pas compter deux fois l'arrondi d'équipes qui se partagent un service | Banc d'essai, évolution 11 (a) | ✅ | Version 1 (`BANC_ESSAI.md` § 10) : la charge en ETP, non arrondie, de chaque équipe d'une période (besoin exact, homme-minutes ÷ poste d'un robot ou d'une plonge saisis, personnes × présence ÷ présence générale) ; par service et jour, ⌈charge⌉ et le surplus d'arrondi ; l'encadrement à part. Dans la page Période, l'outil et le classeur |
| M20 | **Comparer la période simulée au réel**, rôle par rôle : le réel par jour, une correspondance des rôles avec la simulation, l'écart par ligne | Banc d'essai, évolution 11 (b) | ✅ | Version 1 (`BANC_ESSAI.md` § 10, `FORMATS_EXCEL.md` § 5) : le fichier « Réel par jour » (refusé entier s'il est mal formé ; une anomalie n'écarte que sa cellule ; deux cas signalés) ; la correspondance (services, encadrement, chauffeurs, hors simulation ; bases d'ETP) ; par ligne, réel, simulé et écart par jour, erreur, biais et corrélation par mois et sur la période, le total de l'unité. Page Période (« Réel et calage »), outil `caler-periode`, classeur. Le réel reste en mémoire ; la sauvegarde ne garde que la correspondance et les décisions. Une cellule absente du réel n'est pas un zéro : son jour sort de la ligne et du total de l'unité, avec sa raison (correction 12) |
| M21 | **Caler la simulation sur le réel** sans apprendre par cœur : un modèle par ligne, validé sur des jours qu'il n'a pas vus | Banc d'essai, évolution 11 (c) | ✅ | Version 1 (`BANC_ESSAI.md` § 10) : deux références (moteur, constante), trois candidats (× a, b + a ×, × a × jour ; quatre de plus avec M25) ; validation en laissant de côté une semaine ISO, et un mois quand il y en a deux de 14 jours ; cinq règles (plus juste, stable, bornes, Wilcoxon, placebo) ; σ et la bande P10–P90 ; le total de l'unité avant / après. Dans la page (« Caler »), l'outil et le classeur |
| M22 | **Prévoir l'effectif** d'après le calage, ou corriger le barème | Banc d'essai, évolution 11 (d) | ✅ | Version 1 (`BANC_ESSAI.md` § 10) : « Garder comme politique d'effectif » (modèles, paramètres, σ, date, période ; aucune heure réelle) ; le prévu calé et sa bande P10–P90 par ligne et pour l'unité, dans la page Période, la Synthèse de la journée, l'outil (`prevuCale`, même pour un programme futur) et la feuille Période ; « Appliquer au barème » un × a, « Annuler » à l'identique ; « à refaire » quand le barème, les équipes ou la correspondance changent ; une ligne dégradée de plus de 0,3 ETP signalée |
| M23 | **Les vacations longues** : des heures sup d'office, sans débordement de charge, sur les postes à vacation longue et fixe (régulation, coordination) | Banc d'essai, évolution 11 (e) | ✅ | Version 1 (`BANC_ESSAI.md` § 10, `MODELE_ATELIERS.md`) : une présence au contrat (`presenceContrat`) sur une équipe et sur l'encadrement saisi d'un service ({ personnes, presence, presenceContrat } ; l'ancienne forme, un nombre, se lit toujours) ; au-delà, chaque personne compte l'écart en heures sup d'office, chaque jour (`heuresSupOffice`, `heuresSupOfficeEncadrement`) ; la comparaison au réel les ajoute aux heures sup simulées. Sans ce champ, rien ne change |
| M24 | **Rejouer chaque jour passé avec les personnes réellement présentes**, et caler le travail à part des décisions d'effectif | Banc d'essai, évolution 11 (f) | ✅ | Version 1 (`BANC_ESSAI.md` § 10, `FORMATS_EXCEL.md` § 5) : un planning daté (CSV ou feuille « Planning »), chaque jour rejoué avec ses équipes, leurs horaires et leurs personnes, à effectif imposé, des heures sup jusqu'à 12 h ; la comparaison ajoute les heures supp jour par jour, les nuits de plonge ouvertes, les lots en retard ; le calage du travail, un facteur des homme-minutes par ligne (grille de 0,5 à 2, affinage à ±4 et ±8 %), validé comme M21 (règles 1 à 4), applicable au barème. Dans la page (progression, Annuler), les outils (`--planning`, `--travail`) et le classeur ; le planning reste en mémoire |
| M25 | **Une formule par service, apprise sur le réel**, et dire si elle vaut besoin | Banc d'essai, évolution 17 | ✅ | Version 1 (`BANC_ESSAI.md` § 10, `FORMATS_EXCEL.md` § 4 et 5). Les temps par vol du barème restent des entrées. Par ligne de la correspondance, la forme qui passe le mieux du travail au barème aux heures réelles, parmi un catalogue (« × a », « b + a × », « × a × jour », « puissance », « logarithme », « plancher », « plafond »), ajustée par moindres carrés dans ses bornes et jugée hors échantillon comme M21, avec deux garde-fous de plus (le seuil du test divisé par le nombre de candidats ; une forme plus riche seulement si elle bat la plus simple de plus de 0,1 ETP). La formule retenue s'écrit en clair. Chaque ligne a un statut — « à la limite » (les heures suivent le travail, les heures supp montent avec la charge), « en sur-effectif », « indéterminé » — et, hors « à la limite », la formule n'est que l'effectif mis : le besoin se borne (« au plus » le travail au barème du jour × le rythme des jours chargés). La politique d'effectif garde la forme, le statut et ce rythme, sans heure réelle. Dans la page (rapport, nuage de points, Période, Synthèse), les outils et les classeurs. Limites : une formule ne vaut que pour des jours qui ressemblent à ceux appris ; le statut ne mesure pas l'occupation réelle |
| M26 | **Le relais à la plonge par vol** : deux équipes qui se suivent se passent le vol en cours dans son tunnel ; personne ne reste en heures sup pour le finir ; ce qui n'est pas fini à la fin de la dernière présence se lave le lendemain | Banc d'essai, évolution 18 | ✅ | Version 1 (`BANC_ESSAI.md` § 2, `MODELE_ATELIERS.md`). La règle est automatique, sans réglage, et ne change que la plonge par vol. Une équipe prend un vol tant qu'elle est présente ; à la fin de sa présence, une autre équipe de la même plonge présente à cet instant sur la même machine (un tunnel du même nom) continue le lavage : un seul lot, avec ses parts. Sinon le lavage s'arrête ; **une équipe de la plonge qui arrive ensuite le reprend d'abord, sur n'importe lequel de ses tunnels libres** (celui où la reprise finirait le plus tôt), pour sa seule durée restante, à la vitesse de ce tunnel ; à plusieurs lavages arrêtés, dans l'ordre de leur arrêt — le même lot, une part de plus, avec son trou (correction 19 ; sa retouche : plus besoin du même nom de tunnel, le relais sans interruption restant sur la même machine). Ce n'est que sans équipe pour le reprendre ce jour-là que le vol reste sale et passe au lendemain avec sa durée restante (`saleFinal[].reste`), lavée d'abord. Une plonge par vol n'a plus d'heures sup ; la nuit « sur le retard » se juge sur le lavage que le retard pousse au-delà de la présence du matin. Dans les résultats : le lot sur les deux lignes du planning (une reprise, avec son trou : « arrêté à hh:mm, repris par … à hh:mm »), « reste à laver le lendemain » dans la Synthèse, une conséquence de plus pour « Où ça coince » — seulement quand la première équipe du lendemain ne peut pas absorber ce reste pendant sa présence (correction 19, § 6 bis). |
| M27 | **Le relais sur la ligne du robot** : deux équipes de robot se suivent sur la même ligne ; la première, ses commandes finies, avance le travail de la suivante, vol par vol, sans jamais s'arrêter au milieu d'un vol ni rester en heures sup pour cela | Banc d'essai, évolution 21 (a, c) | ✅ | Version 1 (`BANC_ESSAI.md` § 2). La règle est automatique, sans réglage, et ne change que les équipes de robot qui partagent une ligne (le même service, hors « ligne propre »), le même jour de travail. **La suivante** d'une équipe est celle dont le poste commence juste après le sien sur cette ligne ; une équipe sous condition qui ne vient pas ce jour-là n'en est pas une. **Qui avance** : une équipe qui a fini ses propres commandes, qui a son minimum de personnes et dont la présence n'est pas finie, tant que la suivante n'est pas arrivée. **Dans quel ordre** : d'abord la commande de la suivante dont le temps par vol est le plus petit (le barème du service du robot), puis la suivante dans cet ordre ; à égalité, ou sans temps par vol, la dernière de sa liste ; dans une commande, les vols dans l'ordre des départs. La suivante, elle, garde l'ordre de sa liste. **L'unité est le vol** : ses plateaux ÷ le débit de la suivante pour cette commande ; un vol ne s'avance que si son amont est prêt et si son matériel est là, selon les règles de toujours. **Un vol entamé se finit toujours** : une pause due pendant ce vol se prend à sa fin, pour sa durée entière. **Jamais d'heure sup pour une avance** : un vol qui ne tient pas avant la fin de la présence n'est pas commencé ; dès que la suivante est arrivée, plus aucun vol n'est commencé pour elle, celui en cours se finit, et elle attend la ligne. **La suivante reprend au premier vol non fait** ; une commande avancée en entier ne lui laisse rien. C'est **une seule commande, avec ses parts** (`parts`, comme un lavage en relais) : qui a fait quels vols, de quand à quand, pour combien de plateaux ; chaque équipe est créditée de sa part ; la commande est livrée à l'aval à la fin de sa dernière part. L'effectif calculé de chaque équipe reste calculé sur ses propres commandes. Ne changent pas : une équipe seule sur sa ligne, une « ligne propre », le débit, le minimum de personnes, les arrêts de la ligne, les renforts, les heures sup d'une équipe sur ses propres commandes, les autres équipes ; une journée où rien n'est avancé est celle d'avant, champ par champ. Dans les résultats (§ 6 bis) : la commande sur les deux lignes du planning, avec le repère de relais ; « … avance n vols de … » dans la Synthèse ; « Où ça coince » ne cite plus le robot quand le relais suffit à tenir les deux postes. **Ce qu'il garde depuis l'évolution 47 (M31)** : le relais reste celui de deux équipes de robot non réunies, chacune avec ses commandes, à l'octet près ; une équipe à shifts n'est pas dans un relais (ses shifts se suivent sur sa ligne) ; seul le geste « Réunir en une équipe » de « Contrôles » fait de deux équipes une équipe à shifts, jamais le calcul de lui-même |
| M28 | **L'effectif calculé d'un robot ne dépasse pas ses postes de travail** : autour d'une ligne, il y a toujours entre un minimum et un maximum de personnes, quel que soit le nombre de vols | Banc d'essai, évolution 21 (b) | ✅ | Version 1 (`BANC_ESSAI.md` § 10). Le réglage « Postes de travail » d'une équipe (`personnesMax`), qui ne limitait que ses renforts, plafonne aussi l'effectif **calculé** d'une équipe de robot : de son minimum (« Minimum pour tourner ») à ce maximum. Des personnes en plus n'accélèrent pas la ligne : sa durée ne change pas. Vide : pas de plafond. Dans la fiche d'une équipe de robot, le champ est toujours visible, à côté du minimum (« au plus, renforts compris ») ; un maximum sous le minimum est refusé, sous le champ ; venu d'un fichier d'avant, il ne s'applique pas (le minimum l'emporte, la journée se joue) et un avis « à corriger » le dit. Le besoin du service, les indicateurs de charge et les classeurs lisent l'effectif plafonné. Ne changent pas : un robot dont l'effectif est saisi, les équipes à la main, un calcul qui n'atteint pas le maximum |
| M29 | **Les clients d'un fournisseur valent pour toute l'unité** : un service qui se sert chez un fournisseur s'y sert pour toutes ses commandes | Évolution 24 (a) | ✅ | Version 1. Un **fournisseur** est un service de mise à disposition où rien n'arrive : aucun lien n'y entre, dans aucun chemin (une mise à disposition qui reçoit d'un autre service reste une étape comme les autres). Ses clients se cochent une fois, dans « Chemins › Fournisseurs » ; le lien « fournisseur → client » est écrit dans chaque chemin où le client est une étape. **Le calcul ne change pas** : le moteur lit toujours les liens des chemins (voir §9, « Les fournisseurs ») |
| M30 | **Une équipe enchaîne les commandes d'une même compagnie** tant que cela ne met aucune autre commande en retard ; sinon la commande la plus urgente passe devant | Décisions du 01/12 et du 02/12 ; évolution 31 | ✅ | Version 1 (ci-dessous, « Une équipe enchaîne les commandes d'une même compagnie »). Toutes les équipes qui préparent des commandes (à la main, robot) ; le handling, ses tournées et la plonge gardent leur ordre. La règle joue par défaut, sans réglage dans la page ; un interrupteur du moteur (`enchainer: false`, `--sans-enchainer` dans les outils) la coupe pour les tests et les mesures : la journée est alors celle d'avant, octet pour octet. La condition se juge avec ce que l'équipe sait à cet instant : une commande prête, à l'heure ou déjà en retard, ne finit pas plus tard après son échéance (retouche 49.1) ; sa limite est écrite (une commande pas encore prête) |
| M31 | **Le robot à shifts** : une seule équipe Robot, avec ses shifts ; la ligne prend les commandes à la suite et ne s'arrête pas à la passation ; le temps libre de ses personnes aide les autres services, et le calcul de ces services compte sur cette aide | Décisions du 11/12, maquette validée le 15/12 ; évolution 47 | ✅ | Version 1 (ci-dessous, « Le robot à shifts » ; `BANC_ESSAI.md` § 2, `MODELE_ATELIERS.md`). Les shifts d'une équipe Robot (son heure, son jour, ses personnes) tiennent une seule ligne, qui prend les commandes de l'équipe dans l'ordre de ses lots, vol par vol ; à la passation, le shift qui part prend sa grande pause. Une personne libre d'un shift aide selon « Qui peut aider qui » ; une équipe aidée calculée l'est sur son travail moins l'aide prévue, mesurée par un premier passage de la journée (deux passages, pas de troisième). Les pages disent « 5 (6 sans le robot) ». « Contrôles » réunit deux équipes de robot d'une ligne en une, par un geste qui se défait. Sans robot à shifts, la journée est celle d'avant, à l'octet ; deux équipes non réunies gardent leur relais (M27). **Depuis l'évolution 51** (ci-dessous, « Le robot à shifts, la passation après l'usage ») : avant ses heures sup, un shift ne commence pas un vol qu'il ne finirait pas dans sa présence quand un shift suivant peut le prendre, et la ligne attend ce shift ; un shift calculé compte au moins son minimum, même sans vol |

## 6. Simulation et visualisation

| # | Exigence | Source | État | Écart |
|---|---|---|---|---|
| V1 | Rejouer la journée : horloge, lecture, pause, pas à pas, vitesse | CdC §6 | ✅ | |
| V2 | **Jetons animés** (trolleys, flux) circulant le long des liens | CdC §6 | ✅ | Version 1, évolution 16 (Résultats › En direct, « En relief ») : les lots sont des chariots, un par tranche de repas (la tranche est dans la légende), en file devant le service qui va les prendre ou dans l'îlot de l'atelier qui y travaille ; au changement de service ils roulent en convoi ; les tournées du handling sont des véhicules, les vols des avions, les retours sales rejoignent la plonge. Les nombres, les heures et les états sont lus dans le résultat ; le trajet est une mise en scène. « À plat », des points avancent le long de « Ce qui circule » (évolution 14). La version 2, gelée, ne l'a pas |
| V3 | **Couleur de congestion** par service (vert → orange → rouge selon l'occupation et la file) | CdC §6 | 🟡 | Version 1, évolution 16 (e) : en relief, le sol d'un service prend à l'heure rejouée la couleur d'avertissement (un arrivage y attend au-delà du seuil d'attente, ou des personnes y travaillent après leur horaire) ou la couleur critique (un goulot du jour, pendant qu'il coince), avec le mot sur son étiquette ; la file se voit en chariots. Les raisons sont celles du module des réponses, sans seuil de plus : **pas de gradient continu d'occupation**. « À plat », quatre états (au travail, attend, a fini, pas commencé) |
| V4 | Mettre en évidence le **goulot courant** | CdC §6 | ✅ | La Synthèse nomme le goulot de la journée (le service au plus grand cumul d'attente, au-delà du seuil), son moment, sa file et sa cause (évolution 15, R2) ; en direct (évolution 16 e), la journée s'ouvre au moment où le premier goulot commence à coincer : son sol est critique, son contour pulse, son étiquette reprend la phrase de la Synthèse ; « Point suivant » mène au prochain goulot ou au prochain chargement en retard, et la barre du temps les marque ; à plat, « À regarder » nomme le service qui attend depuis le plus longtemps, seulement au-delà du seuil |
| V5 | **Robot** et **tunnels de plonge** visibles sur le plan avec leur cadence en direct | CdC §6 | ✅ | Version 1, évolution 16 (a, d) : en relief, une ligne robotisée dans la zone de production dès qu'un atelier robot existe (une par service robot, depuis l'évolution 20 a : les équipes d'un même robot se partagent sa ligne) ; elle s'anime quand son équipe travaille, sa cadence écrite au-dessus (« 300 plateaux par heure ») ; la plonge montre le nombre de tunnels des réglages, et chaque tunnel s'anime quand il lave, lui seul — un lavage arrêté est marqué « arrêté ». Un tunnel dit s'il lave, pas son débit. Le plan dessiné (« À plat ») ne les montre pas |
| V6 | Plan et tableau de bord visibles en même temps | CdC §9 | ✅ | « En direct » : la scène (ou le plan dessiné) + le panneau « En ce moment », qui répond aux cinq questions à l'heure rejouée (évolution 16 f) |
| V7 | Suivre un repas dans le temps et **expliquer son retard** | Feuille de route étape 6 | ✅ | Frise étape par étape et phrase (« le montage a attendu 25 min la dotation ») |
| V8 | **Temporalité** : le temps entre la fin d'un atelier et le début du suivant est un **stock** ; les retours plus rapides que la plonge forment un **bouchon** | 24/09 | ✅ | Stocks par séjour, par lien et devant chaque service (et avant le chargement) ; file de sale, attente, heures en dépassement ; affichés sur le chemin, la frise, l'onglet « Stocks et retours » et le plan rejoué |

### Les règles du site de la vue en direct (version 1, évolutions 16 et 20)

La vue en direct (« En relief ») ne recopie pas le plan dessiné : elle génère
un site schématique à partir des réglages (`moteur/site.js`). Les mêmes
réglages donnent toujours le même site. **La disposition d'une unité est un
réglage de l'utilisateur, jamais une valeur du code.** Ce tableau dit, pour
chaque chose montrée, ce qui vient d'un réglage et ce qui est automatique.

| Ce que le site montre | Automatique | Ce que l'utilisateur règle, et où |
|---|---|---|
| **Les zones** | Une par service qui a une équipe ; la préparation et le montage réunis dans la zone « FOOD » ; une annexe rattachée à un service (dans le plan) est dans la zone de son parent | « Dans la vue en direct, partage la zone de » (fiche du service, « Avancé », évolution 20 a) : deux services, une seule zone, au nom du service choisi. Une boucle est refusée en la nommant |
| **La taille d'une zone** | Par défaut : le magasin, la production et l'armement un cinquième chacun, les autres services le reste, au prorata de leurs personnes. Jamais moins que la place de ses équipes et de ses machines ; les parts se ramènent à 100 % ; dans une zone partagée, elles s'additionnent | « Part de surface, dans la vue en direct », en % (fiche du service, « Avancé », évolution 16 a) |
| **La place des zones** | Deux bandes de part et d'autre d'un couloir, dans l'ordre du chemin : le magasin d'abord, le quai au bout, côté avions, la plonge au bout de l'autre bande | « Disposer les zones » (dans « En direct », évolution 20 b) : des colonnes, de gauche à droite, chacune avec ses zones de haut en bas ; des rangées du bas, chacune avec les colonnes qu'elle longe. Les tailles viennent toujours des parts : quand elles ne tombent pas juste, ce sont les largeurs des colonnes qui s'ajustent |
| **Les allées, l'entrée, l'aire de pause, les avions** | Toujours : le couloir central, ou — dans un site disposé — une allée en haut, une à gauche de chaque colonne, une au-dessus de chaque rangée du bas ; l'entrée et l'aire de pause au bord ; les avions à droite, ou le long du bord extérieur de la zone du quai | — |
| **Les lignes robotisées, les tunnels** | D'après les équipes : une ligne par service robot ; pour une plonge, le plus grand nombre de tunnels tenus en même temps | Les équipes, leurs tunnels (page « Équipes ») |
| **Les rayonnages** | Le magasin en a toujours : seul, c'est un entrepôt | « Des rayonnages dans sa zone » (fiche du service, « Avancé », évolution 20 d) : au fond de la zone, les postes des équipes devant, la place des deux |
| **Le poste de travail d'une équipe** | Par défaut : une machine pour un robot ou une plonge ; des trolleys pour l'armement et la dotation ; des rayonnages pour le magasin ; des tables pour les autres | « Poste de travail, dans la vue en direct » (fiche de l'équipe, évolution 16 c) ; pour toutes les équipes d'un service qui n'ont pas leur propre réglage : « Poste de travail de ses équipes, dans la vue en direct » (fiche du service, « Avancé », correction 21 c) |
| **Où attend ce qui est prêt** | Un lot attend dans la zone du service qui va le prendre ; ce qui attend le chargement, au quai. Aucune autre aire de stockage | « Ce qui attend le chargement se range dans la zone de : » (fiche de l'équipe de handling, évolution 20 c) |
| **Les personnes, les chariots, les véhicules, les avions** | Leurs nombres, leurs heures et leurs états sont lus dans le résultat de la journée ; leurs trajets sont une mise en scène | — (ce sont des résultats) |
| **Ce que la page signale** | Une zone absente de la disposition (rangée à la fin de la dernière colonne), citée deux fois ou disparue (ignorée), une rangée réduite, une boucle de zones partagées : dites en phrases dans « Disposer les zones » | — |

Ces réglages sont des réglages d'affichage : **aucun ne change un calcul**
(tests/non-regression-20.test.cjs : les résultats, les indicateurs, les
réponses et les classeurs, feuille par feuille, sont les mêmes avec et
sans). Ils se gardent avec les équipes (« Tout sauvegarder », « Restaurer »)
et s'annulent. **Une sauvegarde d'avant se relit et donne le site
automatique**, champ par champ (tests/site-avant-20.attendu.json). La
version 2, gelée, n'a pas cette vue.

## 6 bis. Contrat des résultats

Les résultats d'une journée répondent à **cinq questions, dans cet ordre**. Tout
le reste — le tableau des commandes, les vols un par un, les stocks, les
créneaux — est du **détail**, qui sert à vérifier une réponse, pas à la donner.
Lecteurs : le chef de projet et les responsables de service (version 1,
évolution 15).

| # | Question | Indicateur | Unité | Comparé à | Seuil d'alerte (défaut) |
|---|---|---|---|---|---|
| R1 | **Combien de personnes faut-il, par service ?** | Par service et jour de travail : le **besoin** (la charge du jour en homme-minutes ÷ les minutes utiles d'un poste, arrondie au service comme dans l'évolution 11 a), les **présents** (ETP présents, K8 ; un handling à chauffeurs : ses chauffeurs), l'**écart** (présents − besoin ; seul un manque se signale) ; un **poste fixe** (une mise à disposition, une équipe d'appui saisie, un handling : pas de besoin calculé depuis une charge) n'a ni besoin ni écart et ne compte pas dans « Il faut » ; le matin (avant 13:00 du jour de travail) et l'après-midi : présents et pic au travail ; le pic de la journée et son heure ; l'occupation (K3) | personnes (ETP) | les présents, au besoin | un manque de **3 personnes** |
| R2 | **Où et quand ça coince ?** | Par service et jour de travail : ses **arrivages** (les lots livrés ensemble), la file la plus longue en arrivages qui n'ont pas commencé et son heure, l'attente la plus longue d'un arrivage, le cumul, la **cause** de cette attente (personnel, amont, matériel — K9) ; les **personnes sans travail** (heures, part de la présence, avant le premier lot, entre deux lots, après le dernier, et ce que l'équipe attendait). **Où ça coince**, sur les conséquences : un service qui finit après son horaire d'au moins **un quart d'heure** (une règle fixe, pas un réglage), ou dont un lot fait partir une commande ou un vol en retard ; rangés par heures sup, puis par cumul d'attente — le premier est le goulot | arrivages ; minutes ; arrivages × minutes ; personnes × heures | l'attente d'un arrivage, au seuil ; la fin, à l'horaire + un quart d'heure | une attente de **6 h** ; une occupation de **95 %** |
| R3 | **À quelle heure chaque service finit-il, et avec combien d'heures sup ?** | Par service et jour de travail : la fin de son dernier lot, la fin de son horaire, ce qui dépasse ; ses heures sup (équipes, renforts prêtés, chauffeurs) | heure ; personnes × heures | la fin, à la fin de l'horaire | tout dépassement (une heure sup se dit dès la première minute) |
| R4 | **Qu'est-ce qui part en retard ?** | Les **seules exceptions** : les vols chargés après leur limite, les commandes prêtes après leur limite, les vols pas prêts ou sans équipe ; pour chacune, le retard et sa cause (la phrase de V7). Sans exception : une liste vide | minutes | la limite (le départ, ou départ − marge au handling 24 h/24 ; l'échéance de la commande) | un retard d'**1 min** |
| R5 | **Que change mon scénario ?** | Entre les deux essais de « Comparer deux essais » : B − A sur chacune des quatre réponses (besoin, présents, écart ; goulot, attentes ; fins, heures sup ; exceptions nouvelles et réglées) | celles des réponses | l'essai A | — |

**Les règles de calcul.** Le module `moteur/reponses.js`, sans navigateur, **lit**
le résultat de la journée et les indicateurs de charge (`moteur/indicateurs.js`) ;
il ne recalcule rien de ce qui existe et ne change rien. La page, les outils
(`simuler-journee --reponses`) et les exports l'appellent : un seul chemin. Le
classeur de la journée porte ses réponses dans une feuille « Réponses », à la
fin, depuis la page et depuis `simuler-journee --xlsx` (`echanges-reponses.js`,
`FORMATS_EXCEL.md` § 8) ; les autres feuilles ne changent pas.

**La présentation**, la même partout dans les résultats : une durée s'écrit
« 45 min » sous une heure, « 2 h 05 » au-delà, jamais en heures décimales ; un
total d'heures de travail, en heures entières (« 525 h ») ; une quantité porte
son unité ; un compteur dit son périmètre (les vols que le handling charge ;
les commandes de repas, et à part celles d'équipement) et donne les mêmes
nombres, avec les mêmes mots, sur la Synthèse et dans « Détails » ; une
alerte ne s'affiche que si un seuil est dépassé. Pour une période, des
personnes de jours différents ne s'additionnent pas : seule leur moyenne par
jour s'affiche.

- **Une ligne par service et par jour de travail** (correction 17 a), dans les
  réponses 1, 2 et 3 : un service qui travaille la veille et le jour des vols a
  deux lignes, chacune avec ses personnes, sa file, son attente, sa fin et ses
  heures sup — celles des équipes de ce jour-là. Chaque ligne dit son jour
  (« J−2 », « veille », « jour des vols », « J+1 ») ; le goulot aussi.
- **L'ordre des services**, de l'amont vers l'aval (correction 17 b,
  `moteur/ordre-services.js`) : tiré de tous les chemins à la fois — un service
  vient après tous ceux qui l'alimentent, dans n'importe quel chemin ; à
  égalité, l'ordre du premier chemin où il apparaît ; les services hors chemin
  (permanents, appui) à la fin ; une boucle ne bloque pas. Le même ordre sert
  au tableau de la Synthèse, aux groupes du planning des équipes et aux
  colonnes de la page Période.
- **Le besoin d'une équipe**, en personnes sur son poste : à effectif calculé, son
  besoin exact (homme-minutes ÷ poste ÷ rendement) — pour un robot, au plus
  ses postes de travail, s'il en a (évolution 21 b) ; un robot, une plonge saisis :
  ce que ses lots occupent ÷ son poste (11 a) ; à la main, saisie : les
  homme-minutes de ses lots ÷ poste ÷ rendement. Il est rapporté à la présence
  générale, comme les présents (K8). Le besoin d'un service : ⌈ somme ⌉.
- **Le besoin non mesuré** (correction 18 a) : une équipe d'un service mesuré
  dont le besoin ne se mesure pas (aucun travail au barème ce jour-là) ne compte
  plus dans le besoin ; elle se range avec les postes fixes. Si toutes les
  équipes d'une ligne sont dans ce cas, la ligne dit « non mesuré », sans écart.
  La phrase de tête dit « dont n en postes fixes ou non mesurés ».
- **Les postes fixes** (correction 17 c) : une mise à disposition (un service
  permanent), une équipe d'appui saisie, un handling n'ont pas de besoin calculé
  depuis une charge. Leur ligne dit « fixe », n'a pas d'écart, et ne compte pas
  dans « Il faut n personnes ». L'unité : il faut n personnes (hors postes
  fixes), p sont présentes, dont f en postes fixes ; son écart compare les
  présents hors postes fixes au besoin (p − f − n). Un service qui a une équipe
  mesurée et un poste fixe garde son besoin et son écart, hors poste fixe.
- **Les présents d'un handling à chauffeurs** (son plan, ou ses créneaux
  saisis) : ses chauffeurs — leurs minutes de vacation ÷ la présence générale —,
  les mêmes personnes que les colonnes Matin et Après-midi. Les personnes
  saisies à l'équipe ne sont pas comptées à leur place : une note le dit. Les
  indicateurs de charge (K8) ne changent pas.
- **L'écart signalé** : seulement s'il **manque** des personnes (présents sous
  le besoin), d'au moins le seuil. Un surplus s'affiche, sans couleur d'alerte.
- **L'arrivage et son attente** (correction 18 a) : les lots d'une équipe qui
  deviennent prêts au même instant forment un **arrivage** — ceux prêts avant
  l'arrivée de l'équipe forment celui de son arrivée ; à une plonge par vol,
  chaque vol revenu est un arrivage. L'attente d'un arrivage va de son instant
  au début de son premier lot. Les lots suivants du même arrivage n'attendent
  pas : ils sont « à faire », dans l'ordre de travail. La file, la file la plus
  longue, l'attente la plus longue et le cumul (arrivages × minutes) se comptent
  en arrivages qui n'ont pas commencé. Un service qui reçoit sa journée en une
  fois n'a donc aucune attente ; seul celui où le travail arrive au fil de la
  journée peut en avoir. Les indicateurs de charge (K4) gardent leur file lot
  par lot : ils ne changent pas. Le seuil d'attente, sa clé et son défaut
  inchangés, s'applique à l'attente d'un arrivage.
- **La cause de l'attente des arrivages** : « matériel » s'ils attendent surtout
  leur matériel propre ; sinon « personnel » si les équipes qui les tiennent sont
  occupées au-delà du seuil pendant qu'ils attendent ; sinon « amont » si leurs
  personnes attendent le service d'avant (une équipe tenue à l'ordre de sa
  liste) ; sinon « matériel » s'il en a manqué ; sinon aucune.
- **Les personnes sans travail** (correction 18 a), par service et jour de
  travail : les heures (personnes × heures) et leur part de la présence, lues
  dans les créneaux « sans travail » des indicateurs ; réparties en trois
  moments — avant le premier lot du poste, entre deux lots, après le dernier lot
  —, dont la somme est le total des indicateurs. Quand une équipe attend, avant
  son premier lot, l'ouverture d'une mise à disposition réglée « comme une
  boutique », la ligne la nomme, avec son heure (« attend l'ouverture de …, à
  07:00 ») ; quand elle attend son amont, elle nomme le service.
- **Où ça coince** (correction 18 a) se juge sur les conséquences, **sans seuil
  réglable**. Un service coince, un jour de travail donné, (i) s'il finit après
  son horaire d'au moins **un quart d'heure** — une règle fixe, pas un réglage :
  en dessous, le dépassement s'affiche mais ne compte pas — ou (ii) si un de ses
  lots fait partir une commande ou un vol en retard : une commande prête après
  sa limite, ou pas finie, que portent ses lots ; au handling, un vol chargé
  après sa limite ou pas chargé (un retard au moins égal au seuil de retard).
  Ils se rangent par heures sup du dépassement (personnes × heures : un
  dépassement sous le quart d'heure n'y compte pas), puis par cumul d'attente ;
  à égalité, le service dont un lot finit lui-même après la limite d'abord,
  puis l'ordre des lignes. Le premier est le **goulot**, la carte en montre
  trois au plus. Chacun dit son jour, son dépassement et sa cause. Une attente
  n'est nommée que si elle explique : « attend l'ouverture de … » ou
  « attend … » (l'amont) quand le temps perdu avant le premier lot couvre le
  dépassement (l'équipe aurait fini dans son horaire en commençant à son
  arrivée) ou, sans dépassement, le plus grand retard des commandes que ses
  lots font partir en retard (une commande pas finie ne s'explique par aucun
  temps perdu) ; le matériel ; sinon « la charge du jour ne tient pas dans
  l'horaire ». Un service qui finit dans son horaire mais dont un lot finit
  après la limite le dit ainsi ; celui dont les lots finissent avant la limite,
  sur le chemin d'une commande en retard, dit que la commande ou le vol prend
  son retard en aval. Sinon : « rien ne coince ».
  Une troisième conséquence (évolution 18, correction 19) : (iii) **une
  plonge par vol qui laisse à laver le lendemain plus que la première équipe
  du lendemain ne peut en absorber pendant sa présence** coince. Le reste :
  les vols qui ne sont pas propres à la fin de la journée (`saleFinal`),
  comptés avec leur temps de lavage — la durée restante d'un vol dont le
  lavage s'est arrêté à une fin de présence, la durée entière d'un vol pas
  commencé. Le jugement est celui de la mesure `absorbable` de la nuit sous
  condition, calculé qu'il y ait ou non une telle équipe, sans seuil ni
  réglage : seule, la première équipe du lendemain lave-t-elle pendant sa
  présence ce reste et ses propres retours ? Un vol revenu en fin de soirée
  se lave normalement le lendemain matin : **un reste absorbé est le
  fonctionnement ordinaire**, il s'affiche sur la ligne de la plonge, sous sa
  fin — « reste à laver le lendemain : n vols (h de lavage) » —, sans couleur
  d'alerte, et « Où ça coince » ne cite pas la plonge. Quand elle coince,
  elle est rangée après les services qui dépassent leur horaire ou font
  partir en retard, dont le rang ne change pas, si c'est sa seule
  conséquence ; elle dit pourquoi — « laisse n vols à laver le lendemain,
  plus que l'équipe du matin ne peut en laver pendant sa présence » —, et sa
  cause : ses équipes partent à la fin de leur présence, personne ne reste
  pour finir. Tout lavé dans les présences, la plonge n'est pas citée : une
  équipe qui passe le relais ne dépasse pas son horaire.
- **La fin d'une équipe de plonge par vol** (évolution 18) : la fin de sa
  dernière part — un vol qu'elle passe en relais finit pour elle à la fin de
  sa présence ; elle n'a pas d'heures sup. Les réponses, les indicateurs de
  charge et le planning lisent les parts : une équipe est au travail pendant
  la sienne, pas au-delà.
- **La fin d'une équipe de robot dont une commande est en relais**
  (évolution 21) : la fin de sa dernière part. L'équipe qui avance des vols
  de la suivante finit à la fin du dernier vol avancé, dans sa présence :
  une avance ne fait jamais d'heures sup. La suivante finit plus tôt, de la
  durée avancée ; si elle dépasse encore son horaire, c'est sur ses propres
  vols, et « Où ça coince » cite toujours sa ligne. Les indicateurs de
  charge comptent les plateaux de chaque part pour l'équipe qui les a faits,
  à la fin de sa part ; la commande attend, dans la file, l'équipe qui l'a
  dans sa liste. La Synthèse dit qui avance (« … avance n vols de … »).
- **La fin d'horaire** : le début du poste + la présence ; au handling, la fin de
  ses vacations de chauffeurs. Celle d'un service est celle de ses équipes
  **qui travaillent ce jour-là** (correction 18, retouches) : une équipe sans
  lot ce jour-là — sa commande n'a pas de vol — ne prête pas son horaire à son
  service ; une équipe d'appui, sans lot à elle, compte quand elle est là. Ce
  qui dépasse se compte équipe par équipe : le plus grand dépassement d'une
  équipe du service (une équipe qui finit tard dans son horaire n'en cache pas
  une autre qui déborde du sien) ; l'équipe qui dépasse est nommée, avec sa
  propre fin et son propre horaire (« l'équipe … finit à 21:30 pour 21:00 »),
  dans la ligne de la Synthèse, la carte « Où ça coince » et la feuille
  « Réponses ».
- **Une exception** : un retard au moins égal au seuil. La cause d'un vol chargé
  en retard : celle du moteur (commande pas prête, faute de chauffeur, faute de
  véhicule, fenêtre trop courte) ; celle d'une commande : l'étape de son chemin
  qui a le plus attendu, et ce qu'elle attendait (« Le plus long à attendre :
  Montage a attendu 25 min que Cuisine finisse. ») ; sans attente, l'étape qui
  la finit.

**Les seuils d'alerte**, réglables et sauvegardés (la clé `ory-seuils-v1`,
comprise dans « Tout sauvegarder » et « Restaurer » ; sans elle, les défauts).
Une valeur invalide est refusée, en la nommant. Les défauts (correction 17 c)
ne valent que tant que rien n'est réglé : un réglage enregistré ne change pas.
L'attente d'un lot est à 6 h parce que, dans une production par lots, un lot
attend normalement son tour plusieurs heures : à 1 h, la plupart des services
étaient signalés. L'écart est à 3 personnes, et ne signale qu'un manque.

| Seuil | Défaut | Valeurs admises | Ce qu'il déclenche |
|---|---|---|---|
| Écart de personnes à signaler | 3 | de 0 à 100 personnes | un manque (présents sous le besoin) d'au moins ce nombre (R1) ; un surplus n'est pas une alerte |
| Attente d'un arrivage (la clé `attenteLot`, inchangée) | 360 min (6 h) | de 0 à 1 440 min | la couleur de l'attente d'un arrivage dans le tableau (R2) ; le « Bouchon » de la plonge ; il ne décide plus du goulot (correction 18 a) |
| Occupation | 95 % | de 1 à 100 % | la cause « personnel », au-delà (R2) |
| Durée maximale d'un stock | vide : pas d'alerte | vide, ou de 1 à 10 080 min | un stock plus long (le détail des stocks) |
| Retard | 1 min | de 0 à 1 440 min | une exception, à partir de ce retard (R4) |

| # | Exigence | Source | État | Écart |
|---|---|---|---|---|
| R1–R5 | Les cinq réponses, dans un module sans navigateur que la page, les outils et les exports appellent | Évolution 15 (a à e) | ✅ | Le module et ses seuils (`moteur/reponses.js`), l'outil (`--reponses`), la Synthèse (deux phrases, trois cartes, « Les services », la courbe), « Détails » et « Comparer deux essais » rangés selon les questions, des comptes qui disent leur périmètre, une seule écriture du temps, la page Période (la colonne « Unité », la courbe et le réel, les personnes en moyenne par jour, les jours complets d'abord) et la feuille « Réponses » du classeur de la journée. Correction 17 (a à d), sur une vraie unité : le jour de travail jusqu'au bout de chaque ligne, un seul ordre des services tiré de tous les chemins, des lignes qui disent vrai (postes fixes, chauffeurs, un manque seul signalé, les seuils par défaut, le goulot) ; la page Période : « Unité » en première colonne de chiffres, visible sans défiler, les heures d'un ETP écrites en entier (« 7,5 »), les jours incomplets expliqués une fois, le détail dépliable. Correction 18 (a à c), sur une vraie journée, sans aucun réglage nouveau : des attentes qui disent vrai (l'attente par arrivage, les personnes sans travail et ce qu'elles attendaient, « Où ça coince » sur les conséquences avec son quart d'heure, le besoin non mesuré) ; le planning des équipes, d'abord toute l'unité sur un écran (une ligne par service, un jour à la fois, les équipes sans lot à part, le plein écran, les noms entiers) ; sur la page Période, « Période simulée : … » une seule fois, dans sa carte. Sans ses seuils ni la nouvelle feuille, tout résultat, indicateur et classeur d'avant reste identique (`tests/non-regression-15.test.cjs`). La période n'a pas encore ses cinq réponses jour par jour |

## 7. Indicateurs

| # | Indicateur | Source | État | Écart |
|---|---|---|---|---|
| K1 | % de repas / vols à l'heure, retard moyen et maximal | CdC §7 | ✅ | Dénominateur annoncé ; « — » avant la première échéance |
| K2 | Vols inachevés comptés, jamais masqués | Feuille de route étape 6 | ✅ | |
| K3 | **Taux d'occupation** par atelier | CdC §7 | ✅ | Par équipe et par jour : minutes au travail ÷ présence hors pauses ; par service, pondéré par les personnes ; sur la période (banc d'essai, évolution 12, `BANC_ESSAI.md` § 13) |
| K4 | **Encours et longueur de file** par atelier | CdC §7 | ✅ | Lots en file par créneau de 15 min et par service ; la file la plus longue de chaque équipe et son instant (évolution 12) |
| K5 | **Débit** (plateaux, trolleys par heure), global et par atelier | CdC §7 | 🟡 | Par équipe, dans son unité (repas, plateaux, vols lavés, vols chargés) par heure au travail, sur le jour et la période ; terminés par créneau. Pas de débit global : les unités ne s'additionnent pas (évolution 12) |
| K6 | Man-minutes **consommées vs disponibles** par atelier | CdC §7 | ✅ | Homme-minutes ÷ (personnes × présence hors pauses), par équipe, par jour et sur la période (évolution 12) |
| K7 | **Courbe** de débit et d'encours sur la journée, avec les pics | CdC §7 | ✅ | Page Planning : par service, présents et au travail sur l'axe du planning, le pic marqué, un trait par lot (correction 18 b : sans la file, qui reste dans la feuille Créneaux) ; feuille Créneaux, terminés compris (évolution 12) |
| K8 | ETP (heures ÷ 7), besoins simultanés par créneau | Feuille de route §1, étape 6 | ✅ | ETP présents par service (personnes × présence ÷ présence générale) ; personnes présentes et au travail par créneau de 15 min, et leurs pics (évolution 12) |
| K9 | Cause du retard (personnel, machine, matériel, amont…) | Feuille de route étape 6 | 🟡 | Amont et matériel oui ; personnel ou machine non distingués |

## 8. Leviers « what-if » et scénarios

| # | Levier | Source | État | Écart |
|---|---|---|---|---|
| W1 | Effectif par atelier | CdC §8 | ✅ | Dans la fiche de chaque équipe (pas de curseur) |
| W2 | Cadence du robot | CdC §8 | ✅ | |
| W3 | Nombre de tunnels actifs | CdC §8 | ✅ | |
| W4 | Décalage des vols **global** | CdC §8 | ✅ | |
| W5 | Décalage **par vol** | CdC §8 | ❌ | Seulement en réimportant le programme |
| W6 | Vitesse de lecture | CdC §8 | ✅ | |
| W7 | Comparaison **A / B** | CdC §8 | ✅ | « Comparer deux essais », avec verdict « mieux / moins bien » |
| W8 | Export des résultats CSV / JSON, capture du plan | CdC §8 | 🟡 | JSON oui ; **ni CSV des résultats ni capture** |
| W9 | Scénario figé et reproductible (données, version, paramètres) | Feuille de route étape 8 | 🟡 | Calcul déterministe et empreinte ; pas d'archivage d'un scénario complet |

## 9. Ergonomie

| # | Exigence | Source | État | Écart |
|---|---|---|---|---|
| E1 | Beaucoup moins de texte dans les panneaux | 21/09 | ✅ | Contrôlé par `aide-browser` (25 mots au plus par bloc) |
| E2 | Réglages dans un vrai onglet pleine largeur | 21/09 | ✅ | « Les temps de travail » |
| E3 | Créer puis **valider** un atelier ; ajouter et supprimer des lignes | 22/09 | ✅ | |
| E4 | Site « user friendly », sur le modèle des sites qui le sont | 22/09 | ✅ | |
| E5 | Parcours et ateliers réunis, **très intuitif** | 23/09 | ✅ | Tableau « Qui prépare quoi », menus au clic |
| E6 | Compréhensible par un non-informaticien | 23/09 | ✅ | Quatre étapes, « Comment ça marche », mots simples |
| E7 | Moins textuel, **coloré, visuel** | 23/09 | ✅ | Couleurs par sens, pictogrammes, jauges, frise, plan de métro, barres |
| E8 | Nettoyage de tout ce qui n'est plus utilisé | 23/09 | ✅ | |
| E9 | Tester l'interface avec de vrais utilisateurs | — | ❌ | Jamais fait ; seul moyen de savoir si E6, E7 et E10 sont atteints |
| E12 | Audit visuel : lisibilité, compréhension, épuration | 23/09 | ✅ | Tous les points traités : vocabulaire « commande », chiffres qui concordent (unité et moment explicites), états neutres au lieu du rouge, arrivée sur l'étape à faire, tableau vide guidé, pluriels, libellés, champs |
| E11 | Chemins, liens de l'unité et équipes créés dans un **diagramme de nœuds** : relier deux services en tirant un trait | 23/09 | ✅ | Chemins et liens de l'unité dessinés ; les équipes s'affichent et se créent sur les nœuds du chemin. L'affectation équipe × repas reste un tableau (c'est un croisement, pas un graphe) |
| E13 | Relier un service à **plusieurs** services dans le diagramme (ex. appros → légumerie et appros → montage) ; ajouter le service **Prépa** avant le montage | 24/09 | ✅ | Le lien se crée en tirant le `+` ou en cliquant le `+` puis la cible ; la prépa s'insère une fois dans les chemins enregistrés et complète les plans existants |
| E14 | Lier très intuitivement « Les chemins » et « Les équipes » | 24/09 | ✅ | Le même diagramme dans les deux onglets et un service choisi partagé : on relie dans l'un, on règle les équipes du service dans l'autre ; équipes rangées dans le sens du chemin |
| E15 | **Un chemin par commande**, créé à la main ; sur chaque nœud une **case** (nom, personnes, heure, man-minutes de l'import modifiables), réutilisable d'un chemin à l'autre ; une case « TX BC/PC » ne fait attendre au chemin TX BC que la ligne de TX BC ; tableau, cases et journée calculés à partir des chemins | 24/09 | ✅ | Remplace E14 (même diagramme dans deux onglets), jugé insuffisant : il liait l'affichage, pas le fonctionnement. Liens propres à chaque chemin ; « Dupliquer pour… » dans les mêmes cases |
| E10 | Pages **épurées** : ne plus tout montrer à la fois, onglets et sous-onglets | 23/09 | ✅ | Deux à cinq onglets par étape, un seul affiché ; bandeau de contexte retiré ; indicateurs de la journée dans leur onglet. Pas de sous-sous-onglet : aucun onglet n'en a eu besoin |
| E16 | **Organisation du menu** claire : pas d'onglets qui se ressemblent pour des usages différents, mieux catégoriser, sans perdre de fonction | 05/10 | ✅ | Cinq parties, un sujet chacune : Vols · Chemins · Équipes · Simulation · Résultats ; outils fins après « Plus » dans leur partie (plus de partie cachée « Outils avancés ») ; noms de pages distincts ; identifiants inchangés |
| E17 | **Chemins compréhensibles avec beaucoup de services**, de façon plus visuelle | 05/10 | ✅ | Chemins › Vue d'ensemble (plan de métro : services × flux, par étape) ; diagrammes en étapes de haut en bas, tenant dans l'écran, chaîne éclairée au survol ; « En ligne » reste disponible |
| E18 | **Effectif d'après les homme-minutes** : personnes = minutes par vol × vols de chaque compagnie, rapporté au poste ; dissocier les ateliers calculés des **constants**, avec une case à cocher | 05/10 | ✅ | Case « Effectif constant » par service ; constants par défaut : CF départ food, magasin, légumerie, duty free, appros ; la simulation dans le temps est gardée, jouée avec l'effectif calculé. Plonge, handling, mise à disposition : toujours saisis (ils ne travaillent pas en homme-minutes) ; un robot se calcule d'après le barème propre de son service de robots (M18) |
| E19 | **Les zones de mise à disposition ont leurs personnes**, constantes : « 2 personnes aux appros, ce sont 2 personnes en tout sur la journée » | 06/10 | ✅ | Champ « Personnes sur la journée » dans la case ; une présence chacune ; compté dans l'effectif du jour (comparaison) et le budget v2 ; ne change pas les durées |
| E22 | **Un poste qui ne dépend pas des vols n'a aucune minute par vol** | 06/10 | ✅ | Ses commandes passent dans ses heures de présence, en temps nul ; ni minutes par vol ni minutes propres à saisir ; « constant » dans Minutes de travail. Pour tester un effectif sur un poste qui dépend des vols : « Effectif imposé (essai) » |
| E23 | **Des superviseurs / coordinateurs par service**, sans effet sur la production, pour le futur lien avec le budget quotidien | 06/10 | ✅ | Champ « Superviseurs / coordinateurs » dans la fiche de chaque service (`encadrement`) ; pas encore dans le budget |
| E24 | **Un service à un seul atelier** : x personnes, à telle heure, pour certaines compagnies (BOB, checkeurs) | 07/10 | ✅ | Nature « Un seul atelier » ; une case par compagnie ; ses commandes suivent le programme ; constant, sans minutes ; ses flux passent par le service |
| E25 | **L'armement suit toujours les vols** de chaque compagnie | 07/10 | ✅ | Service par compagnie jamais constant ; minutes par vol × vols de la compagnie ; la fiche montre vols du jour et journée par compagnie |
| E26 | **Le travail par vol en heures**, pas en minutes : « remplace les min par vol en h par vol » | 08/10 | ✅ | Barème, fiches, tableau « Heures de travail », armement, hors tunnel, heures propres d’une case et classeurs Excel en heures d’une personne ; calcul et sauvegardes en minutes ; anciens classeurs en minutes relus ; durées (handling, plonge, pauses) en minutes |
| E27 | **Le nom d'une équipe unique dans son service seulement** (« CRL » en Dotation et en Cuisine) ; jamais vide ; un refus remet le champ | 08/10 | ✅ | Excel : « nom · service » quand le nom est en double |
| E28 | **Un service qui travaille en même temps qu'un autre** (cuisine chaude ∥ cuisine) | 08/10 | ✅ | « Il travaille en même temps que… » : rangé à côté dans chaque chemin ; l'étape d'après attend les deux |
| E29 | **Des compagnies sans armement** : le handling ne les attend pas | 08/10 | ✅ | Déduit, rien à cocher : ni chemin par l'armement, ni équipe qui l'a cochée → pas de case ; un chemin sans armement n'est plus « à reprendre » ; la fiche nomme les compagnies sans armement |
| E21 | **Le poste ne dépend pas forcément des vols** : le choix équipe par équipe, pas seulement par service | 06/10 | ✅ | « Effectif » dans la fiche de chaque équipe : comme le service, dépend des vols, constant (saisi) ; constante, elle retrouve son effectif saisi |
| E20 | **Des équipes qui ne dépendent pas du tunnel** à la plonge, avec le choix, comme ailleurs, d'un effectif qui dépend des vols ou non | 06/10 | ✅ | « + Ajouter une équipe hors tunnel » ; case « Effectif constant » dans la fiche de la plonge ; calculée : minutes par vol × vols qui reviennent ÷ poste. Type « hors tunnel » utilisable dans tout service (là : départs du jour). Les minutes par vol ne passent pas encore par le classeur Excel |
| E30 | **Regrouper** : une chose se règle à un seul endroit ; le menu passe de 24 entrées à 14 ; une **lecture seule** | 18/11 | ✅ | Version 1, évolution 22 : deux blocs, « Lire » et « Régler » ; « Services et équipes », « Chemins », « Contrôles » et « Fichiers » reprennent neuf pages et un panneau (vingt-sept pages avant, dix-huit après) ; aucun réglage perdu ; les noms d'avant mènent aux nouvelles pages ; chaque nouvelle page tient sur un écran de portable. Voir « Le rangement du menu » et « La lecture seule », plus bas |
| E31 | **Alléger** : un écran par page, un texte lisible, rien d'affiché qui ne serve pas | 23/11 | ✅ | Version 1, évolution 23 : le menu passe de 14 entrées à 13 (« Plan » en sort, la vue « À plat » aussi) ; la barre du jour seulement là où le jour compte ; « Réglages » en liste et fiche ; « Programme » et « Retours » en un écran ; « Contrôles » lisible en lecture seule ; trois règles pour toute page (13 px, un écran, la largeur), qu'un test parcourt ; aucun calcul ni réglage changé |
| E32 | **Les fournisseurs sortent du dessin des chemins** : leurs clients se règlent une fois pour toute l'unité | 24/11 | ✅ | Version 1, évolution 24 : dans « Chemins », une entrée à part, « Fournisseurs », ouvre le tableau « Qui se fournit où » (une ligne par service, une colonne par fournisseur) — le seul endroit où cela se règle ; la fiche d'un fournisseur montre ses clients et y mène ; « Contrôles » dit les clients réglés en partie. Voir « Les fournisseurs », plus bas |

### Le vocabulaire retenu (version 1, évolution 19 a)

Un seul mot par chose, dans tout ce qui s'affiche — titres, menus, libellés,
bulles, messages, avis, boutons — et dans les classeurs :

| La chose | Le mot | Ne s'affiche plus |
|---|---|---|
| ceux qui travaillent ensemble, à une heure, dans un service | **équipe** | « case », « atelier » |
| par où passe une commande | **chemin** | « flux » — gardé pour ce qui circule sur le plan (« Liens entre services ») |
| le temps qu'un vol demande à un service | **temps par vol** | « barème », « heures de travail », « temps de travail » |
| un service où l'on vient se servir | **mise à disposition** : « toujours ouverte » ou « ouverte de … à … » | « boutique », « sert tout le monde » |
| ce qui se prépare | **commande** (une compagnie dans une classe) | « classe » ne dit que la classe de voyage |

Les identifiants du code, les clés de la sauvegarde et les noms de fichiers
ne changent pas ; « Aller à… » trouve encore les anciens noms des pages ; les
classeurs écrivent les nouveaux mots et relisent les anciens
(`docs/FORMATS_EXCEL.md`). Contrôlé par `tests/vocabulaire-browser.cjs`, qui
parcourt toutes les pages sur une unité fictive, et `tests/vocabulaire.test.cjs`.
Dans ce cahier, les exigences gardent les mots du jour où elles ont été
dites (« atelier », « barème ») : ce sont des citations.

### Un réglage qui ne joue pas ne s'affiche pas (version 1, évolution 19 b)

Un champ ne s'affiche que quand le calcul le lit dans la situation où l'équipe
est. Quand des champs sont masqués, une ligne discrète le dit sous la fiche
(« n réglages ne jouent pas ici ») ; elle se déplie et montre ces champs
grisés, chacun avec sa raison en une phrase. Une valeur masquée n'est jamais
effacée : elle est gardée et sauvegardée — et l'import d'un classeur Excel
n'efface pas un réglage masqué qu'il ne porte pas : il garde la valeur de la
page.

| Cas | Ce qui ne s'affiche que quand il joue |
|---|---|
| Plonge | le débit de chaque tunnel et le plafond : si elle lave au débit ; par vol, ses durées par compagnie |
| Robot | le débit général : si une commande du robot n'a pas son propre débit |
| Mise à disposition | l'heure de début, le jour, les vagues : si elle n'est ni « toujours ouverte » ni « ouverte de … à … » |
| Handling | « vols à la fois » : si les chauffeurs ne sont pas comptés ; les créneaux : s'ils sont saisis et non calculés |
| Temps par vol par service | un service qui travaille par compagnie montre ses minutes par compagnie, pas des temps par classe |
| Menu | « Liens entre services » : si au moins une commande n'a pas de chemin ; sinon par « Aller à… » |

Contrôlé par `tests/jouent.test.cjs` et `tests/jouent-browser.cjs`, chaque cas
dans les deux sens.

### Les trois niveaux d'avis (version 1, évolution 19 d)

Un problème est un problème. Ce que la page signale a trois niveaux, dits avec
les mêmes mots partout :

| Niveau | Définition | Compté au menu |
|---|---|---|
| **Bloquant** | Le calcul ne se fait pas, ou une commande n'est préparée par personne. | oui |
| **À corriger** | Le calcul se fait, mais il est faux pour une part (une compagnie qu'aucun handling ne charge). | oui |
| **Information** | À lire : rien n'est demandé (une commande sans vol ce jour-là, un service en bout de chaîne, ce que la journée montre). Un geste qu'elle propose est dit « Facultatif ». | non |

Le compteur du menu et le nombre d'un onglet ne comptent que les deux
premiers. Les informations se lisent repliées, sous les autres. Le niveau d'un
point du calcul se lit dans son code : ce que le moteur refuse est bloquant ;
ce qu'il laisse passer est « à corriger » ou « information » (`avis.js`).
Contrôlé par `tests/avis.test.cjs` et `tests/avis-browser.cjs`, sur une unité
fictive qui porte un avis de chaque niveau.

### La page des vols montre les vols (version 1, évolution 19 e)

Sous l'import, le tableau des vols du jour : vol, compagnie, heure de départ,
passagers par classe ; trié par heure, avec une recherche ; sur la largeur de
la page. Un seul bouton, « Importer des vols », reconnaît le format du fichier
(le modèle CSV, le CSV daté, l'export de l'ERP — et le classeur des vols que la
page exporte) et dit lequel ; un format inconnu est refusé en le disant. Les
modèles à télécharger sont dans un menu, à côté. La lecture des vols ne change
pas. Contrôlé par `tests/vols-page.test.cjs`, `tests/vols-page-browser.cjs` et
les captures de `tests/captures-evolution-19-browser.cjs` (la page des vols,
une fiche de plonge par vol et au débit, les temps par vol, le panneau des
problèmes ; 1 366 × 768 et 1 920 × 1 080, en clair et en sombre).

### Une chose se règle à un seul endroit : le rangement du menu (version 1, évolution 22)

Étape B de l'audit de l'interface. Le menu de gauche montre toutes ses
entrées, sans partie à ouvrir : **quatorze, contre vingt-quatre**.

| Bloc | Espace | Entrées |
|---|---|---|
| **Lire** | | Synthèse · En direct · Planning · Période (avec un programme daté) · Détails (Commandes, Vols, Stocks et retours, Heures sup et renforts) · Comparer |
| **Régler** | Vols | Programme · Retours |
| | L'unité | Services et équipes · Chemins · Plan |
| | Simulation | Réglages · Contrôles |
| En bas | | Fichiers · l'interrupteur « Lecture seule » · le thème |

Trois règles :

1. **Aucun réglage n'est perdu.** Chaque réglage d'une page d'avant a son
   champ dans la page qui l'a reprise (tableau ci-dessous). Seules deux vues
   d'ensemble ont quitté l'écran — « Horaires des équipes » et « Temps par
   vol » —, gardées dans leurs classeurs Excel (« Fichiers »).
2. **Les éditeurs et les fiches d'avant sont repris**, pas réécrits. Le nom
   d'une page d'avant se cherche toujours par « Aller à… » et mène à la
   nouvelle page, au bon endroit ; un lien ou une adresse d'une page d'avant
   aussi (`ANCIENNES`, `onglets.js`).
3. **Une nouvelle page tient sur l'écran d'un portable** (1 366 × 768) : une
   liste à gauche, une fiche à droite, des sections repliées ; une seule zone
   qui défile par colonne ; texte de 13 px au moins ; un réglage qui ne joue
   pas reste caché.

| Page d'avant | Où sont passés ses réglages |
|---|---|
| Horaires des équipes | L'heure et le jour d'une équipe, les heures d'ouverture d'une mise à disposition, les vagues d'un handling : la fiche de l'équipe, dans « Services et équipes ». Le classeur : « Fichiers ». |
| Équipes une par une | Tous les réglages d'une équipe : sa fiche (« Plus de réglages »). « + Équipe hors chemin » : « Ajouter une équipe », dans la fiche du service. |
| Temps par vol | La valeur d'une commande dans un service : la fiche du service (« + Valeur propre à une compagnie × classe », ou la grille par compagnie) ; le débit d'un robot : la fiche de son équipe. Le classeur : « Fichiers ». **Correction 23 (g) : le tableau lui-même est revenu**, sous l'entrée « Tous les temps par vol » de « Services et équipes » — voir plus bas ; **depuis l'évolution 28 (e), c'est le récap des temps de « Commandes »**, où « Temps par vol » mène. |
| Temps par vol par service | Les temps d'un service : sa fiche, « Ses temps par vol ». Le classeur de l'étude : « Fichiers ». « Remettre les temps par vol d'exemple » : « Réglages ». Depuis l'évolution 28 (e), « Aller à… » mène par ce nom au récap des temps de « Commandes ». |
| Liste des services | Le nom : l'en-tête de la fiche ; le rattachement, la place sur le plan, « Supprimer » : « Réglages avancés » ; « Ajouter un service » : la tête de la liste ; les services supprimés : le bas de la liste. |
| Vue d'ensemble (des chemins) | La liste des chemins, à gauche de « Chemins » ; « Ajouter une étape » dans le chemin choisi. |
| Chemins de production | La même chose, à droite de « Chemins » : le chemin choisi, et « Qui le suit ». |
| Chemin d'une commande | Le chemin qu'elle suit, sa variante : « Qui le suit » ; son équipe à une étape : le tableau de l'étape ; les réglages de l'équipe : sa fiche. |
| Étapes de chaque commande | Un tableau qui se lit : « Détails › Commandes », replié. L'équipe d'une commande à une étape se choisit dans « Chemins ». |
| Liens entre services | La même page, ouverte depuis « Chemins » (les commandes sans chemin). Ce que le calcul lit de ces liens : un repli, sous le diagramme. |
| Prêt à simuler ? | Aucun réglage. Ses étapes à faire : les avis de « Contrôles », à leur niveau. |
| Contrôles détaillés | Aucun réglage. Ce que le calcul dit : les trois colonnes de « Contrôles ». |
| Le panneau « Problèmes » | Aucun réglage. Ses trois niveaux : les trois colonnes ; son nombre : la pastille de « Contrôles » ; « C'est voulu » : le même bouton. |
| Sauvegarde et limites | « Fichiers » : la même page, et le tableau des classeurs dessous. **Depuis l'évolution 35 (g)** : deux vues, « Sauvegarde » et « Classeurs Excel » ; les limites derrière le « ? » de la page. |
| Les boutons d'import et d'export en tête des pages | « Fichiers » : une ligne par classeur, trois colonnes (« Importer », « Exporter », « Classeur vide à remplir »). L'import des vols reste aussi sur « Programme ». |

**« Contrôles »** : une ligne d'état (« Le calcul est à jour », le dernier
réglage changé et son heure, un lien vers la Synthèse), puis trois colonnes —
« Bloquant », « À corriger », « Information ». Chaque point a un bouton nommé
par sa destination (« Régler dans Chemins »). La pastille du menu compte les
points bloquants et à corriger, jamais les informations.

Correction 23 (c) — **chaque point dit quoi faire, et son bouton mène à
l'endroit exact** :

- un point nomme ce qui est en cause : les commandes ou les compagnies,
  quatre au plus, puis « et n autres » ;
- un point qui porte sur plusieurs services a un bouton par service, au nom
  du service ; chacun ouvre la fiche de ce service ;
- dans la fiche d'un service, l'encart « à compléter » nomme les compagnies
  ou les commandes ; chaque nom ouvre l'endroit exact (la case à cocher, dans
  la fiche de l'équipe ; le champ du temps par vol), mis en évidence, le
  clavier dessus ;
- après le clic d'un bouton, le clavier est sur ce qui règle le point : le
  choix de l'équipe de la ligne (« Régler dans Chemins »), la case, le champ ;
  pour un lien de fournisseur, le tableau ;
- une même commande sans équipe à deux étapes ou plus de son chemin : un seul
  point, « <commande> n'a pas d'équipe à n étapes du chemin <nom> », avec
  « Choisir ses équipes » (la première étape en cause) et « Lui donner un
  autre chemin » (la section « Qui le suit » du chemin). Le niveau ne change
  pas ; il n'y a jamais plus de points qu'avant ; la pastille suit ;
- « Vos services et leurs équipes » ne s'affiche pas quand tous ses services
  sont déjà cités par un autre point de la page.

Rien n'est calculé de plus : le registre range autrement ce que le calcul dit
déjà. Contrôlé par `tests/avis.test.cjs`, `tests/controles-page.test.cjs`,
`tests/services-page.test.cjs` et `tests/controles-points-browser.cjs`.

Correction 23 (g) — **le tableau de tous les temps par vol revient.**
L'évolution 22 (b) l'avait sorti de l'écran ; il servait à saisir vite des
dizaines de valeurs. Dans « Services et équipes », la liste de gauche a une
entrée à part, au-dessus des services, sous « Pour toute l'unité » : « Tous
les temps par vol ». Elle ouvre à droite le tableau d'avant, avec sa
recherche par compagnie et sa légende ; il défile dans son cadre, en-têtes
figés, sans faire défiler la fenêtre ; « Annuler » et « Rétablir » sont ceux
de la barre du haut. **C'est une exception voulue à « une chose se règle à un
seul endroit »** : une seconde vue des mêmes champs que la section « Ses
temps par vol » de chaque fiche — une valeur changée ici se lit là-bas, et
l'inverse ; les deux écrivent la même donnée. « Aller à… » : « Temps par
vol » ouvre cette entrée. L'import et l'export du classeur restent dans
« Fichiers ». En lecture seule, comme le reste de « Régler »
(`tests/tous-les-temps-browser.cjs`). **Depuis l'évolution 28 (e)**, ce
tableau est le récap des temps de « Commandes », le seul endroit où il
existe ; l'entrée « Tous les temps par vol » y mène (voir « La fiche d'une
commande », plus bas). Depuis l'évolution 35 (c), ce n'est plus une entrée de
la liste : un lien en tête de la page, « Tous les temps par vol : Commandes → ».

Correction 23 (h) — **« En direct » : les chiffres cumulés à l'heure
rejouée.** Seule la vue à plat les montrait, dans sa bande au-dessus du
plan. Ils se lisent maintenant en une ligne, en tête du panneau « En ce
moment » : les commandes prêtes jusqu'ici sur le total de la journée (et
combien l'ont été en retard), les commandes en retard à cette heure, les
services au travail et ceux qui attendent le service d'avant. Les mêmes
chiffres et les mêmes mots que la bande (`chiffresCumules` et `morceaux`,
`plan-rejoue.js`) : rien n'est calculé de plus. La ligne suit l'heure
rejouée et reste en tête avec le détail d'un service
(`tests/direct-cumul-browser.cjs`, `tests/direct-lire.test.cjs`).

Correction 23 (i) — **« Période » : l'en-tête du tableau reste figé.**
Constat, à 1 366 × 768 sur un mois simulé : la zone de la page défilait, et
l'en-tête du tableau jour par jour partait avec elle — il est collant, mais
dans un cadre qui ne défilait pas. Le tableau défile maintenant dans son
cadre : sa première rangée et sa première colonne restent figées. Le cadre
n'est jamais plus haut que la zone de la page ; la zone défile encore pour
la courbe et « Réel et calage ». Une période courte ne défile pas
(`tests/periode-entete-browser.cjs`). Depuis l'évolution 39, l'en-tête de la
page et ses vues restent en haut de la zone qui défile, l'en-tête des
tableaux de « Jour par jour » et de « Par service » juste dessous ; plus de
cadre à part.

Correction 23 (j) — **« Chemins » : deux retouches de l'évolution 24.** La
pastille d'une étape cliente dit le nom entier de son fournisseur, sur la
largeur de la case, sur deux lignes s'il n'y tient pas, jamais coupé. La
ligne « Fournisseurs de ce chemin : … », son lien et l'interrupteur sont
au-dessus du schéma, avec le compte du chemin : à 1 366 × 768, l'interrupteur
se voit sans défiler (`tests/chemins-retouches-browser.cjs`,
`tests/chemins-page.test.cjs`).

Correction 23 (k) — **le contrôle.** Quatorze captures, sur une unité
fictive, à 1 366 × 768 et 1 920 × 1 080 : le Planning (a), « Heures sup et
renforts » avec des heures sup et des renforts (b), « Contrôles » avec une
commande sans équipe à trois étapes puis la fiche ouverte par son bouton
(c), la fiche d'un service par compagnie (e), « Tous les temps par vol »
(g), « Chemins » (j). Chacune est vérifiée par le test qui la fait
(`tests/captures-correction-23-browser.cjs`) ; elles restent hors du dépôt.
Dans toute la correction, aucun calcul ne change : pour une même sauvegarde
et les mêmes vols, le résultat et les cinq réponses sont les mêmes, champ
par champ ; le format de la sauvegarde ne change pas.

Correction 23 (f) — la fiche du handling : une compagnie déclarée « sans
chargement » (évolution 21 e) n'a plus de ligne dans le tableau « Par
compagnie : courrier et trajet du camion » ; elle reste dans la liste
« Compagnies sans chargement », au-dessus. Ses valeurs restent dans la
sauvegarde et reviennent avec sa ligne (`tests/handling-sans-chargement-browser.cjs`).

Correction 23 (e) — la fiche d'un service par compagnie : l'encart « Lié au
handling » dit le service par son nom, sans le mot « armement » sauf si c'est
ce nom ; les liens se règlent dans « Chemins » — la fiche n'a plus de bouton
qui en écrit, et chaque chemin « à reprendre » est un lien qui l'ouvre dans
« Chemins », ce service choisi (`tests/lien-handling-browser.cjs`).

Correction 23 (d) — dans la Synthèse, le bandeau « n commandes que personne
ne prépare » mène à « Contrôles » (« Voir dans Contrôles »), où le point
bloquant est en tête, avec ses boutons ; en lecture seule aussi, puisque
« Contrôles » se lit (`tests/synthese-controles-browser.cjs`).

Contrôlé par `tests/onglets.test.cjs`, `tests/menu-browser.cjs`, les tests de
chaque page (`services-page`, `chemins-page`, `controles-page`,
`fichiers-page`) et les captures de `tests/captures-evolution-22-browser.cjs`
(le menu, les quatre pages, la Synthèse en lecture seule ; 1 366 × 768 et
1 920 × 1 080, en clair et en sombre).

### La lecture seule (version 1, évolution 22 f)

Un interrupteur, en bas du menu : les résultats se lisent, le paramétrage est
verrouillé.

| En lecture seule | |
|---|---|
| Le bloc « Régler » | Replié en une ligne, « Paramétrage verrouillé », au menu et sur l'accueil. Ses pages ne s'ouvrent pas, par aucun chemin ; la page le dit. |
| Un lien d'un résultat vers un réglage | Grisé ; « Paramétrage verrouillé » se lit à sa suite. |
| « Fichiers » | « Restaurer un fichier » et tous les « Importer » grisés, avec la raison. Les exports marchent. |
| Les pages de résultats | Intactes. Les gestes qui y changent un réglage ne se montrent plus ; le calage sur le réel attend ; « Annuler » et « Rétablir » sont éteints. |
| Les réglages | Aucun ne change par l'interface : la sauvegarde est la même avant et après. |

C'est une préférence de ce navigateur, gardée comme le thème (une clé
`ory-ui-…`), hors de la sauvegarde ; elle survit au rechargement. À l'arrêt,
tout revient. Contrôlé par `tests/lecture-seule.test.cjs` et
`tests/lecture-seule-browser.cjs`.

### Alléger : un écran par page (version 1, évolution 23)

La dernière étape de l'audit de l'interface (après « Regrouper », évolution
22). Aucun calcul ne change, ni le format de la sauvegarde ; aucun réglage
n'est perdu : tout champ d'avant se règle encore, à un seul endroit.

| Ce qui change | |
|---|---|
| Le menu | Treize entrées (quatorze avant). « Plan » en sort : la page du plan s'ouvre par « Aller à… » et par un lien en bas des « Réglages avancés » d'un service. « En direct » s'ouvre toujours en relief ; sa vue à plat, par « Aller à… » seulement. |
| La barre « Journée de vols » | Seulement là où le jour compte : les pages du bloc « Lire », « Programme », « Retours », « Contrôles ». Le jour choisi se garde. |
| « Chemins » | Le schéma ne se réduit plus sous une taille où ses textes font 12 px à l'écran : plus grand que son cadre, il y défile ; « Tout voir » le réduit à la demande. Sa barre d'outils est au-dessus du cadre. |
| « Contrôles » | Lisible en lecture seule : la page reste au menu, sous « Lire », avec sa pastille ; ses boutons vers un réglage sont grisés, avec leur raison. |
| « Réglages » | Une liste de dix sections à gauche, la section choisie à droite ; les réglages rares sous « Réglages avancés » ; aucun résultat (le bilan du matériel se lit dans « Détails › Stocks et retours »). |
| « Programme », « Retours » | Le compte rendu d'un import en deux lignes, son détail jour par jour replié ; le tableau prend le reste de l'écran et défile dans son cadre, en-tête figé. |
| Toute page du menu | Trois règles (`docs/DESIGN_SYSTEM.md`, « Les trois règles d'une page ») : aucun texte sous 13 px (12 px à l'écran dans un dessin) ; la fenêtre ne défile pas, ni la page — seules défilent ses zones, une par colonne ; les colonnes prennent la largeur. Une phrase d'introduction au plus ; un champ ne coupe ni sa valeur ni son texte d'attente. |

Ce qui ne se lisait que dans la vue à plat de « En direct » et où cela se lit
maintenant est dit dans le journal (`CHANGELOG.md`, évolution 23 a). Les pages
de résultats gardent tout leur contenu : il défile dans une zone, sous
l'en-tête de la page.

Contrôlé par `tests/pages-menu-browser.cjs` (le parcours des pages du menu,
aux deux tailles), le test de chaque page, et
`tests/captures-evolution-23-browser.cjs` (les captures de contrôle).

### Les fournisseurs : leurs clients, une fois pour toute l'unité (version 1, évolution 24)

*Depuis l'évolution 33 (plus bas), les fournisseurs se règlent dans la fiche
d'une commande, étape par étape : le tableau « Qui se fournit où », l'entrée
« Fournisseurs » de « Chemins » et l'information « n clients réglés en
partie » n'existent plus. Ce qui suit dit l'évolution 24 telle qu'elle était ;
le schéma (24 b) ne change pas.*

Le constat, sur une vraie unité : le schéma d'un chemin est peu lisible parce
qu'il a trop de liens, et une bonne part de ces liens partent des services qui
ne font que fournir les autres. Or être client d'un fournisseur ne dépend pas
du chemin : un service qui se sert chez lui s'y sert pour toutes ses
commandes. Ce lien se dessinait pourtant chemin par chemin, à quelques oublis
près.

**Ce qu'est un fournisseur.** Un service de mise à disposition où rien
n'arrive : aucun lien n'y entre, dans aucun chemin (le magasin, la réception).
Une mise à disposition qui reçoit d'un autre service (une légumerie servie par
la réception) reste une étape comme les autres. Rien ne se déclare : cela se
lit dans les équipes et les chemins.

**Où se règlent ses clients.** Dans « Chemins », la liste de gauche a une
entrée à part, au-dessus des chemins : « Fournisseurs ». Elle ouvre le tableau
« Qui se fournit où » — une ligne par service de l'unité, une colonne par
fournisseur, une coche à chaque croisement (rien entre un fournisseur et
lui-même). C'est le seul endroit où cela se règle :

| Le geste | Ce qu'il écrit |
|---|---|
| Cocher un service | Le lien « fournisseur → service » dans chaque chemin où ce service est une étape, et dans aucun autre ; le fournisseur entre dans ces chemins. |
| Décocher | Le lien est retiré de tous les chemins ; un fournisseur qui n'a plus de client dans un chemin en sort. |
| Un service coché qui n'est dans aucun chemin | Aucun lien encore : il les recevra en entrant dans un chemin. |
| Ensuite, ajouter une étape à un chemin | Elle reçoit aussitôt le lien de chaque fournisseur dont elle est cliente — et aucun des autres, même quand l'insertion en devinait un. Un chemin dupliqué porte les liens de son modèle ; un chemin créé vide reçoit ses étapes une à une. |
| Tout autre geste sur un chemin | Il ne crée ni ne retire un lien de fournisseur : une étape déjà dans un chemin y garde ce qu'elle avait. Une étape insérée entre un client et son fournisseur ne prend pas le lien ; une étape retirée ne passe pas son fournisseur à celles qu'elle livrait. |

**Une sauvegarde d'avant ne change pas à l'ouverture.** L'état d'un client se
lit dans les liens : client dans tous les chemins où il est une étape, la
coche est mise ; dans aucun, elle ne l'est pas ; dans une partie seulement, la
cellule dit « en partie : n chemins sur m », avec la liste des chemins au
survol et deux boutons, « Partout » et « Nulle part ». Tant qu'on ne choisit
pas, aucun lien ne bouge et le résultat est le même, champ par champ.
« Contrôles » le dit en information : « n clients réglés en partie », tant
qu'il en reste.

**La liste, pour la suite.** Ce qui est coché se garde avec les équipes et les
chemins, donc dans la sauvegarde : `fournisseurs: { fournisseur: [clients] }`,
dans `ory-ateliers-v1`. Elle sert au service coché qui n'est dans aucun
chemin, et au client qui en sort puis y revient. Une sauvegarde d'avant n'en
a pas, et n'en reçoit pas tant qu'on ne coche rien ; cocher puis décocher la
rend telle qu'elle était. **Le calcul ne la lit pas** : il lit les liens des
chemins. Une sauvegarde d'après, relue par le code d'avant (ou par la version
2), garde ses chemins et leurs liens, et donne le même résultat ; ce code-là
laisse seulement tomber la liste.

**Ce que cela change au résultat.** Le moteur n'est pas modifié ; seuls les
liens qu'on coche changent, comme si on les avait dessinés.

- Avec un fournisseur **toujours ouvert** : rien. Aucune heure, aucune
  attente, aucun indicateur ne change. Le lot du client dit seulement depuis
  quand il était prêt (servi dès le début de son poste) — le champ `pret`,
  vide quand il n'attendait personne.
- Avec un fournisseur **à horaires** : un client de plus attend son ouverture
  pour son premier lot, et c'est voulu. Exemple (fictif) : un magasin ouvert
  de 07:00 à 18:00 ; une cuisine qui commence à 05:00, 30 min par vol. Sans le
  lien, elle prépare de 05:00 à 05:30. Cliente du magasin, elle attend 07:00
  et prépare de 07:00 à 07:30 ; le montage, qui la suit, glisse d'autant.

**Dans le schéma d'un chemin (évolution 24 b).** Le schéma ne dessine plus
les fournisseurs ni leurs liens : il ne montre que les étapes.

| | |
|---|---|
| Une étape cliente | Elle porte une pastille au nom de son fournisseur, sur son bord bas (deux au plus ; au-delà, « + n autres »). Le nom est écrit en entier, jamais coupé (correction 23 j) : un nom court à droite du rond de l'étape ; un nom plus long sur la largeur de la case ; s'il n'y tient pas, sur deux lignes, coupé entre deux mots. Texte de 12 px au moins à l'écran, comme le reste du dessin. |
| Au-dessus du schéma | Une ligne qui se lit, dans l'en-tête du chemin, avec son compte : « Fournisseurs de ce chemin : … », et « Régler les clients », qui ouvre l'entrée « Fournisseurs ». Rien ne se règle sur cette ligne. Elle était sous le schéma : à 1 366 × 768, hors de l'écran à l'ouverture d'un long chemin (correction 23 j). |
| Le compte d'un chemin | Il distingue les deux : « 12 commandes · 8 étapes · 2 fournisseurs » (un chemin sans fournisseur ne dit que ses étapes). |
| « Montrer les fournisseurs sur le schéma » | Un interrupteur, au bout de cette ligne, éteint par défaut : il redonne le dessin complet. Les liens des fournisseurs s'y lisent, en pointillé, et ne s'y modifient pas : tirer un lien depuis un fournisseur, Suppr sur un de ses liens ou sa croix ne changent rien et mènent au tableau « Qui se fournit où ». C'est une préférence d'affichage, gardée dans le navigateur (`ory-ui-chemins-fournisseurs`), hors de la sauvegarde. |

Un fournisseur ne s'ajoute pas comme une étape (« Ajouter une étape » ne le
propose pas) : il entre dans un chemin avec son premier client, et en sort
avec le dernier.

**Dans les autres pages.** La fiche d'un fournisseur (« Services et équipes »)
ne règle plus « Quels chemins en ont besoin ? » : elle montre la liste de ses
clients, qui se lit, et « Régler dans Chemins › Fournisseurs » y mène. Un avis
de « Contrôles » qui parle d'un lien de fournisseur (un fournisseur sans
équipe sur le chemin de ses clients) y mène aussi.

Un chemin écrit d'un bloc (une organisation importée, une migration à
l'ouverture d'une très vieille sauvegarde) est pris tel quel : s'il s'écarte
de ce qui est coché, le tableau le dit « en partie ».

Code : `fournisseurs.js` (pur, version 1 ; `parcours.js`, `unite.js` et
`graphe.js`, communs avec la version 2, ne sont pas modifiés : la page donne
au diagramme les étapes à dessiner, et pose les pastilles sur son dessin).
Contrôlé par `tests/fournisseurs.test.cjs` (dont la journée calculée à la
main), `tests/fournisseurs-browser.cjs`,
`tests/chemins-fournisseurs-browser.cjs` (le schéma, aux deux tailles) et
`tests/captures-evolution-24-browser.cjs` (les captures de contrôle : le
schéma sans et avec les fournisseurs, le tableau, la fiche d'un
fournisseur).

### La couleur des compagnies (version 1, évolution 25)

Le constat du chef de projet : « les compagnies ont le même texte que le
reste de la page ». Chaque compagnie a une couleur, portée par sa pastille
partout où elle est nommée seule (`docs/DESIGN_SYSTEM.md`, « La pastille et
l'étiquette »).

**La couleur est un réglage de l'utilisateur, jamais une valeur du code.**
Douze couleurs au choix, les mêmes pour toutes les unités ; le choix porte le
rang de la couleur (de 1 à 12), pas sa teinte : il vaut dans les deux thèmes.

**Sans choix, la couleur est automatique.** Les compagnies de l'unité —
celles du programme chargé, et celles des réglages : les commandes de la
journée, ajoutées ou retirées, celles que les équipes préparent, les
compagnies d'un handling ou d'un service par compagnie, celles qui ont un
temps par vol propre — sont rangées par ordre alphabétique et prennent les
douze couleurs dans l'ordre ; la treizième reprend la première. Rien n'est
écrit : la sauvegarde est celle d'avant, octet pour octet. Une compagnie qui
s'ajoute déplace donc les couleurs de celles qui la suivent : c'est ce que
« Garder ces couleurs » arrête.

**La carte « Couleurs des compagnies »**, au bas de « Programme » (la page
qui charge les compagnies). Repliée, c'est une ligne : les pastilles des
compagnies depuis la gauche, jamais coupées ; celles qui ne tiennent pas se
disent « + 3 ». Dépliée : une rangée par compagnie, sa pastille, et
« automatique » ou « gardée ». La pastille est un bouton : un clic ouvre un
petit panneau ancré à elle, avec les douze couleurs (un groupe de boutons
radio, la couleur du moment cochée). Choisir ferme le panneau ; Échap aussi,
sans choisir, et rend le focus à la pastille (correction 24 g ; avant, les
douze couleurs de chaque compagnie étaient étalées dans sa rangée). Les
douze teintes ont été refaites par la même correction, pour mieux se
distinguer : un choix déjà gardé reste au même rang et prend la nouvelle
teinte de ce rang ; la sauvegarde ne change pas. Deux boutons :

- « Garder ces couleurs » écrit pour chaque compagnie de l'unité sa couleur
  du moment : elle ne bouge plus quand une compagnie s'ajoute ;
- « Revenir aux couleurs automatiques » efface les choix.

Chaque geste se dit dans une notification, qui propose « Annuler ». En
lecture seule, la page « Programme » est fermée, et aucun de ces gestes
n'écrit.

**Où les choix se gardent.** Avec les réglages de l'unité, dans une entrée
neuve et à part, `ory-couleurs-compagnies-v1` :

```json
{ "schema": "ory-couleurs-compagnies", "version": 1, "couleurs": { "NORD": 9, "SUD": 4 } }
```

- Elle n'existe que s'il y a un choix ; « Tout sauvegarder » l'exporte,
  « Restaurer » la relit.
- Elle est validée avant d'être lue (le schéma, la version, un rang de 1 à
  12 par compagnie) : une entrée invalide refuse la sauvegarde entière, en
  disant pourquoi ; abîmée dans le navigateur, elle se lit comme « aucun
  choix ».
- Une sauvegarde sans cette entrée se charge comme avant ; si des couleurs
  étaient choisies dans le navigateur, elles s'effacent, et la question de la
  restauration le dit.
- Une compagnie qui n'est plus dans l'unité garde son choix dans la
  sauvegarde.
- **Le calcul ne la lit pas.** Une sauvegarde qui la porte, rejouée par le
  code d'avant, par les outils (`outils/simuler-journee.cjs`) ou par la
  version 2, donne le même résultat, champ par champ : ils l'ignorent.

Contrôlé par `tests/pastilles.test.cjs` (les compagnies de l'unité, les
rangs, l'entrée, le même résultat avec et sans elle) et
`tests/pastilles-browser.cjs` (la carte, « Annuler », sauvegarder puis
restaurer, les deux thèmes).

### La confiance : regarder ne change rien (version 1, correction 24 a)

Un résultat qui bouge quand on le regarde ne se croit plus. La règle :

- **ouvrir une page, changer d'onglet, déplier une section ou survoler** ne
  change ni le résultat, ni les réponses de la Synthèse, ni une entrée de la
  sauvegarde ;
- seuls **un geste de réglage, un import, une restauration ou un changement
  de journée** le peuvent.

Ce qui la rompait : la page reporte l'effectif calculé dans l'équipe
(`personnes`, le nombre tapé restant dans `personnesSaisies`), et le moteur
écrit dans son résultat l'effectif que l'équipe portait quand il l'a lue
(`effectifs.<équipe>.saisi`). Le premier calcul d'une journée lisait
l'effectif d'avant, le suivant l'effectif reporté ; et ouvrir « Planning »
relance un calcul. Quand le report change un effectif, la journée se rejoue
donc aussitôt sur l'état enregistré : le résultat de la page est toujours
celui du moteur sur ce qui est enregistré, celui que le banc d'essai rend
pour la sauvegarde exportée. Le moteur n'est pas touché.

Ce que `saisi` dit, et ne dit pas : pour une équipe qui n'est pas un robot,
c'est l'effectif qu'elle portait, donc l'effectif calculé une fois reporté ;
le nombre tapé reste dans `personnesSaisies`. Pour un robot, le moteur repart
de son effectif tapé.

Contrôlé par `tests/ouvrir-sans-changer-browser.cjs` : toutes les pages du
menu, chaque onglet de « Détails » et du Planning, dans l'ordre puis dans
l'ordre inverse, après le chargement, une fois la période simulée et après
un réglage.

### La confiance : ne pas perdre son travail (version 1, correction 24 b)

Tout vit dans le navigateur. L'outil dit donc, à tout moment, s'il reste des
changements non sauvegardés, et prévient avant qu'on ne les perde.

**Ce qu'est un changement non sauvegardé.** Une entrée de la sauvegarde (le
plan, les équipes, les chemins, les temps par vol, la disposition des
diagrammes, le calage, les règles d'import, les seuils, les couleurs des
compagnies) a été écrite ou retirée depuis le dernier « Tout sauvegarder »
ou la dernière restauration. Ne comptent pas :

- une préférence d'affichage (le thème, une section repliée, la page
  ouverte, la lecture seule) ;
- ce que la page écrit en s'ouvrant (elle reprend d'anciennes données, elle
  recalcule) : ce n'est pas un geste ;
- ce que le calcul écrit de lui-même dans les équipes en suivant les vols :
  l'effectif calculé reporté (le nombre tapé reste à part) et les commandes
  d'une équipe « par compagnie ». Changer de journée ne fait donc rien perdre.

Depuis l'évolution 30, les vols sont une entrée de la sauvegarde : un import,
un retrait ou des vols d'exemple chargés comptent comme un changement à
sauvegarder (évolution 30 d).

La mémoire — quand on a sauvegardé, depuis quand un changement attend — est
elle-même une préférence d'affichage (`ory-ui-etat-sauvegarde`) : hors de la
sauvegarde, dont le format ne change pas.

**L'état de sauvegarde**, dans la barre du haut, à côté de « Calcul à jour ».
Un bouton, un point et un mot :

| État | Le mot | Le point |
|---|---|---|
| Rien n'a changé depuis la dernière sauvegarde ou restauration | « Sauvegardé à 14:32 » | vert |
| Un réglage a changé depuis | « Non sauvegardé depuis 14:32 » (l'heure de la dernière sauvegarde) | ocre |
| Aucune sauvegarde n'a jamais été faite | « Jamais sauvegardé » | ocre |

Un autre jour, la date se dit (« Sauvegardé le 02/03 à 17:05 »). L'état se
dit par le mot, jamais par la couleur seule : sur une barre étroite, seule
l'heure se retire. L'infobulle dit depuis quand un changement attend. Un clic
fait ce que fait « Tout sauvegarder » de « Fichiers », sans changer de page ;
le fichier est le même, octet pour octet à la date près.

**La question à la fermeture.** À la fermeture ou au rechargement de
l'onglet, s'il reste des changements non sauvegardés, le navigateur pose sa
question habituelle. Pas de question :

- s'il ne reste rien (une première visite où l'on n'a rien changé non plus) ;
- en lecture seule ;
- pour le rechargement que l'outil fait lui-même, après « Restaurer un
  fichier » ou par le « Recharger » du bandeau d'un onglet en retard ;
- sous un navigateur piloté par un programme (`navigator.webdriver`) : les
  tests ne sont jamais bloqués.

**La page de secours** rend toutes les entrées que « Tout sauvegarder »
rend ; le site sait ensuite que tout est sauvegardé. Elle reste autonome.

Contrôlé par `tests/etat-sauvegarde.test.cjs` et
`tests/etat-sauvegarde-browser.cjs`.

### La confiance : une valeur inhabituelle se dit (version 1, correction 24 h)

Un zéro de trop, des minutes tapées dans un champ en heures : la valeur est
prise — rien n'est refusé —, mais elle se dit.

- **Quelles valeurs.** Un temps par vol de plus de 24 heures pour une
  personne (la fiche d'un service, le tableau de tous les temps par vol, un
  service par compagnie, une équipe d'appui) ; une équipe de plus de
  200 personnes (sa fiche). Au seuil et en dessous, rien ne se dit.
- **Comment.** La notification de la saisie ajoute « valeur inhabituelle, à
  vérifier » et garde « Annuler », qui défait la saisie. Une saisie qui n'a
  pas de notification à elle (un enregistrement de routine ne s'affiche
  pas) reçoit la sienne : « 250 personnes dans une équipe : valeur
  inhabituelle, à vérifier. », « 30 h par vol pour une personne : valeur
  inhabituelle, à vérifier. »
- **Les deux seuils sont à valider.** Ils sont écrits en un seul endroit :
  `SEUILS`, dans `inhabituel.js`.
- Un import (un classeur, une sauvegarde) n'est pas une saisie : il a ses
  propres contrôles, et ne passe pas par cet avis.

Contrôlé par `tests/inhabituel.test.cjs` et `tests/finition-browser.cjs`.

### Les compagnies d'abord (version 1, évolution 26)

Le constat : les compagnies, et leurs commandes, venaient des vols. Une
compagnie sans vol n'existait pas ; un programme importé en créait sans qu'on
le demande. Désormais **l'unité a sa liste des compagnies, et elle lui
appartient** ; les vols s'y rattachent.

**La liste des compagnies** (évolution 26 b). Chaque compagnie, avec ses
classes ; une compagnie existe sans vol. Elle est gardée avec les équipes
(`compagnies`, dans `ory-ateliers-v1`), donc dans la sauvegarde.

- **Avec une liste, elle fait foi** : les commandes de l'unité sont celles de
  la liste, ni plus ni moins. Elle se traduit, avant le calcul, en classes
  retirées et ajoutées, que le moteur lit déjà (`compagnies.js`) : `moteur/`
  ne change pas. La page et les outils (`outils/simuler-journee.cjs`,
  `outils/simuler-periode.cjs`, `outils/caler-periode.cjs`) préparent la
  sauvegarde au même endroit.
- **Ce que reçoit le calcul, avec une liste** (retouche 40.1 a) : les classes
  de la liste que porte le programme, jour par jour ; les départs des
  commandes fixes ; les classes ajoutées à la main avant la liste, calculées
  comme avant. Une classe d'une compagnie
  « Avec des vols » qu'aucun vol ne porte ne donne rien au calcul, ni
  commande, ni lot ; elle reste proposée dans les équipes, les chemins, le
  tableau des temps et « Commandes », prête pour le jour où ses vols
  arrivent. Un geste de « Commandes » n'est jamais un ajout à la main : la
  classe vit dans la liste seule, pas dans les classes ajoutées
  (`ajoutees`), qui gardent celles d'avant la liste.
- **Sans liste** (une unité d'avant), rien ne change, champ par champ : le
  même résultat, la même sauvegarde restaurée puis exportée. « Contrôles » le
  dit en information (« Votre liste des compagnies n'est pas encore faite :
  5 compagnies trouvées dans vos réglages. »), avec « En faire ma liste » : la
  liste s'écrit, et s'annule.
- **La liste se fait sur les réglages de l'unité** (retouche 42.1 g, qui
  remplace la retouche 40.1 b et l'attente de l'import de l'évolution 27 d) :
  voir « La liste se fait sur les réglages », section « La fiche d'une
  commande (version 1, évolution 28) ». Le geste n'attend aucun vol.
- « Retirer », « Rétablir » et « + Ajouter » tiennent la liste à jour. La
  feuille « Classes » du classeur des équipes la mène à l'import
  (`docs/FORMATS_EXCEL.md`).

**La page « Commandes »** (évolution 26 c), première entrée de « Régler » : le
compte, une liste plate des commandes par compagnie (sa pastille, sa classe,
son chemin, ce qui lui manque, dans les mots de « Contrôles »), et
« + Ajouter une compagnie ». Le panneau d'ajout : le nom, « Avec des vols » ou
« Fixe, sans vol », les classes, et **« Comme une autre compagnie »** — classe
par classe, le chemin, l'équipe de chaque étape, les temps par vol et les
réglages par compagnie du modèle sont copiés (`compagnies-gestes.js`) ; une
classe que le modèle n'a pas suit le chemin habituel de sa classe, « à
compléter », avec son point de « Contrôles ». Le panneau d'une compagnie : la
renommer (ses réglages et sa couleur suivent), ses classes, sa couleur, la
retirer. Chaque geste s'annule d'un coup.

**Les services par compagnie, tous** (retouche 40.1 c). L'armement n'est pas
le seul service par compagnie. « Comme une autre compagnie » reprend chaque
case « MODÈLE/@… » des équipes et du barème, quel que soit le service :
l'équipe du modèle, ses heures propres, ses minutes par compagnie et ses
réglages. Avec une liste, une compagnie qui n'y est pas ne garde aucune case
« NOM/@… » dans le calcul, dans aucun service ; un lot qui n'avait que
celles-là s'en va (`compagnies.js`). Ses réglages restent dans la
sauvegarde, prêts si elle revient. Une équipe qui n'a plus rien à préparer
le dit (« ne fabrique rien pour l'instant »).

**Défaire défait tout** (retouche 40.1 d). Chaque geste sur les compagnies
est un seul pas de l'historique, quels que soient les historiques qu'il
touche (les équipes, les temps par vol, les couleurs, les règles d'import) :
ajouter, renommer ou retirer une compagnie, lui ajouter ou ôter une classe,
sa couleur, régler une commande fixe, « En faire ma liste », « L'ajouter »,
« La rattacher à… », « L'ignorer ». ↶ (Ctrl Z) et le « Annuler » de sa
notification le défont en entier ; ↷ le refait en entier. ↶ et ↷ servent
aussi sur « Contrôles ».

**Les commandes fixes** (évolution 26 d). Une compagnie « Fixe, sans vol » (une
cantine, par exemple) ne dépend d'aucun vol : chaque classe a sa quantité par
jour, ses jours et son heure de départ. Chaque jour coché, elle donne au
calcul un départ à son heure, avec sa quantité, comme une ligne du programme
(`preparerVols`, avant le calcul). Le programme importé n'est plus regardé
pour elle (évolution 28 b, plus bas : la règle d'avant, « l'export gagne pour
la quantité », est remplacée). Une commande fixe qui ne pèse sur aucun
jour est un point « à corriger ». Sans commande fixe, le programme et le
résultat sont ceux d'avant. Un départ fixe (« CANTINE-FIXE ») passe au
handling, au camion et à la plonge selon les deux cases de sa compagnie, et
le nombre de vols affiché ne le compte pas (évolution 27, ci-dessous).

**L'import rattache, il ne crée plus** (évolution 26 e). Avec une liste, chaque
ligne du programme est rattachée à une compagnie de la liste, par les règles
de tri de l'import qui existent (« Règles d'import Winrest » : les codes
compagnie, les ICAO exclus) ; un nom de la liste reste tel quel, avant toute
règle. Une ligne qui ne se rattache à rien n'est pas comptée. La notification
de l'import le dit (« 22 vols rattachés à votre liste, 2 non rattachés »), et
mène à « Contrôles », qui montre un point à corriger par compagnie non
rattachée, avec trois gestes : « L'ajouter » (le panneau d'ajout, le nom
rempli), « La rattacher à… » (la règle de tri, écrite et montrée),
« L'ignorer » (la règle d'exclusion, écrite et montrée) ; chacun s'annule. Le
bandeau de la Synthèse compte ces points. Les vols d'exemple ne sont pas une
importation : ceux des compagnies hors de la liste ne comptent pas, sans
point. Sans liste, l'import d'avant.

**Le menu et l'accueil dans l'ordre du travail** (évolution 26 f). « Régler »,
sans sous-groupes : Commandes, Services et équipes, Chemins, Programme des
vols, Planche retour, Réglages, Contrôles. L'accueil est une entrée du menu,
au-dessus de « Lire ». Il guide, une rangée par étape : les compagnies et
leurs commandes, les services et leurs équipes, les chemins, les contrôles,
le programme des vols, puis lire le résultat ; sur une unité vide, « À faire
ensuite » propose d'ajouter une première compagnie. Avant tout import,
quand chaque commande a son chemin, ses équipes et ses temps, « Contrôles »
dit « Le site est prêt : il ne manque que les vols », avec un bouton vers
« Programme des vols ».

Contrôlé par `tests/compagnies.test.cjs`, `tests/compagnies-liste-browser.cjs`,
`tests/commandes-page-browser.cjs`, `tests/compagnies-gestes.test.cjs`,
`tests/compagnies-fixes.test.cjs`, `tests/compagnies-import.test.cjs`,
`tests/import-rattache-browser.cjs`, `tests/demarrage.test.cjs`,
`tests/onglets.test.cjs` et `tests/accueil-guide-browser.cjs` ; la retouche
40.1 par `tests/compagnies-sans-vol.test.cjs`,
`tests/compagnies-sans-vol-browser.cjs`,
`tests/compagnies-programme-browser.cjs`,
`tests/compagnies-services.test.cjs`,
`tests/compagnies-services-browser.cjs` et
`tests/compagnies-defaire-browser.cjs`.

### Ce que compte le calcul (version 1, évolution 27)

Deux règles du calcul, tranchées le 30/11, et deux retouches de
« Commandes ».

**Un service par compagnie ne travaille que pour une compagnie qui part**
(évolution 27 a). L'armement, la dotation, les roulés couverts : chacun
travaille la veille du départ (J-1). Une compagnie qui n'a aucun départ dans
la journée n'a de case « NOM/@… » dans aucun service par compagnie ce
jour-là : ni lot, ni travail. Un départ d'une commande fixe compte. Un jour
avec des départs, la case reste ce qu'elle était : ses minutes par vol, son
échéance, ses équipes. La règle s'écrit à un seul endroit
(`moteur/production.js`, `classesCategories`). La page propose toujours la
case aux équipes, pour qu'on la coche avant le jour où la compagnie part
(`ateliers.js`, `classesDe`). Une équipe qui n'a rien à préparer un jour,
seulement parce que ses compagnies ne partent pas, n'est pas un point à
corriger : « Contrôles » le dit en information (« commande absente »). Un
robot à effectif calculé garde, pour une telle case, les minutes par vol de
sa catégorie.

**Commandes fixes : « Part en camion » et « Revient à la plonge »**
(évolution 27 b). Une cantine sur place ne part pas en camion ; une commande
que le camion d'un autre site vient chercher non plus. Le panneau d'une
compagnie « Fixe, sans vol » a deux cases pour la compagnie, sous « Ses
départs », cochées au départ ; une compagnie fixe d'avant les a cochées.
« Revient à la plonge » s'enregistre dans la liste (`plonge: false`, seulement
décochée : une valeur absente vaut « cochée ») ; « Part en camion » est, depuis
l'évolution 28 (c), la ligne « Compagnies sans chargement » du handling (voir
plus bas). Elles s'annulent, et partent avec les commandes fixes quand la
compagnie repasse « Avec des vols ».

- « Part en camion » décoché : ses départs fixes ne passent ni au handling
  (par créneaux ou 24 h/24) ni au camion, comme une compagnie que l'on ne
  charge pas. Leur préparation ne change pas : mêmes services, même
  échéance.
- « Revient à la plonge » décoché : ils ne ramènent rien à la plonge, ni par
  la règle des retours (J+1), ni par le déchargement d'un avion au
  handling 24 h/24.

Les départs fixes portent ces deux réglages depuis la préparation des vols
(`compagnies.js`, `departsFixes`) ; le moteur les lit sur le départ. Les deux
cases cochées : le résultat d'avant, octet pour octet.

**Le nombre de vols ne compte pas les départs fixes** (évolution 27 c).
Partout où une page montre un nombre de vols, il ne compte pas les départs
des commandes fixes : la Synthèse (« Vols chargés à l'heure », « Vols pas
chargés », ce qui part en retard, le nombre de départs de la courbe),
« Vols » (les mêmes comptes, la carte du handling, les compteurs de la
frise, les vols repliés), « Programme des vols », l'accueil, l'étape des vols
de « Contrôles », « Comparer », le choix du jour de la Période. Une commande
fixe n'a pas d'avion : elle compte parmi les « Commandes sans avion », et son
retard parmi les commandes. Là où une page liste les départs, un départ fixe
garde sa ligne, avec le mot « fixe ». Le calcul ne change pas : seule la page
compte autrement (`synthese-vue.js`, `sansDepartsFixes`, avec les comptes de
`moteur/reponses.js`). Restent comptés tels quels : les nombres des modules
communs à la version 2 (`unite.js`, `simulation.js`), le compte rendu d'un
import (les lignes du fichier), les vols « à laver le lendemain » de la plonge
et ceux qu'avance un robot (du travail, pas des départs), les exports.

**Deux retouches de « Commandes »** (évolution 27 d).

- Une unité sans liste, quand le programme chargé est celui d'exemple :
  « + Ajouter une compagnie », et chaque geste de « Commandes » qui ferait la
  liste (le nom, les classes, les commandes fixes, « Retirer »), laissent la
  place au message de « Contrôles », avec son bouton « Programme des vols ».
  Un seul texte (`compagnies.js`, `ATTENDRE_LE_PROGRAMME`). La couleur reste :
  elle n'est pas dans la liste. Dès qu'un programme importé est chargé, ou que
  la liste existe, la page revient telle qu'elle est. (Retiré par la
  retouche 42.1 g : la liste se fait sur les réglages, le geste n'attend plus
  aucun vol, et ce message n'existe plus.)
- « Comme une autre compagnie » propose d'abord la compagnie qui a le plus de
  commandes ; à égalité, la première dans l'ordre alphabétique.

Contrôlé par `tests/services-par-compagnie-depart.test.cjs`,
`tests/commande-fixe-camion-plonge.test.cjs`,
`tests/commande-fixe-depart-browser.cjs`, `tests/vols-fixes.test.cjs`,
`tests/vols-fixes-browser.cjs`, `tests/commandes-attente.test.cjs` et
`tests/commandes-attente-browser.cjs` (l'unité fictive de
`tests/depart-par-compagnie-fictif.cjs`). Les captures de contrôle :
`tests/captures-evolution-27-browser.cjs`, aux deux tailles et dans les deux
thèmes, gardées hors du dépôt (le panneau d'une compagnie fixe et ses deux
cases, « Commandes » sur une unité sans liste et le programme d'exemple, la
Synthèse d'un jour avec une commande fixe).

### La fiche d'une commande (version 1, évolution 28)

Deux défauts relevés sur une vraie unité, une règle tranchée le 30/11, et la
décision du 25/11 : une fiche par commande, avec un récap des temps toujours
accessible.

**« Commandes » montre la liste, pas la journée** (évolution 28 a). Avec une
liste des compagnies, la page montre toutes les classes de chaque compagnie,
quel que soit le jour affiché ; une colonne « Ce jour » dit ce que la commande
vaut ce jour-là : « 4 vols », « aucun vol ce jour », « fixe ». Le compte de la
page est celui de la liste ; l'état d'une commande se lit dans ses réglages
(son chemin, les équipes qui la préparent, les points de la liste dans
« Contrôles »), avec les mots de « Contrôles », et ne dépend pas du jour. Le
panneau d'une compagnie coche ses classes de la liste. Sans liste, la page
d'avant (`commandes-page.js`).

**Une compagnie fixe ne regarde plus le programme** (évolution 28 b, décision
du 30/11, qui remplace la règle du 26/11 « l'export gagne pour la
quantité »). Dès qu'une compagnie est « Fixe, sans vol », aucune ligne de
départ du programme importé à son nom ne compte : ni pour la quantité, ni pour
l'heure, ni pour les jours. Ses départs sont ceux de ses commandes fixes, et
eux seuls ; un jour décoché n'en donne aucun (`compagnies.js`,
`departsFixes`, `avecLesFixes`). À l'import, ces lignes sont rattachées à leur
compagnie, sans point dans « Contrôles », et comptées à part : « 22 vols
rattachés à votre liste · 2 lignes de commandes fixes, non comptées ». Les
jours de la période restent ceux du programme entier ; les lignes retour
restent telles quelles. Repassée « Avec des vols », ses lignes comptent de
nouveau, sans réimport. Sans compagnie fixe, le programme et le résultat
d'avant.

**« Part en camion », un seul réglage** (évolution 28 c). « Part en camion »
(le panneau d'une compagnie fixe) et la ligne « Compagnies sans chargement »
de la fiche du handling sont un seul réglage, rangé à un seul endroit : la
liste `sansChargement` des équipes. Décocher la case met la compagnie sur la
ligne ; l'en ôter recoche la case ; chacun est un seul pas d'historique. Le
calcul lit la liste (`departsFixes` marque `camion: false` les départs d'une
compagnie fixe qui y figure). Une sauvegarde d'avant qui portait
`camion: false` met la compagnie sur la ligne ; l'export ne l'écrit plus.
Une compagnie déjà sur la ligne, déclarée « Fixe, sans vol », a sa case
décochée d'emblée.

**La fiche d'une commande** (évolution 28 d). Un clic sur une rangée de
« Commandes » (ou Entrée au clavier) ouvre sa fiche ; la page prend la forme
de « Services et équipes » : la liste resserrée à gauche (la compagnie, la
classe, ce jour), la fiche à droite. La pastille d'une compagnie ouvre
toujours son panneau, à la place de la fiche. La fiche réunit ce qui se
réglait dans « Chemins » puis dans chaque équipe (`commande-fiche.js`) :

- l'en-tête : la pastille et la compagnie, l'étiquette de la classe, et ce
  qu'elle vaut le jour affiché (« 4 vols ce jour, prête avant 09:30 »,
  « aucun vol ce jour », « fixe : 80 par jour, départ 11:00 ») ;
- « Son chemin » (la liste de « Chemins »), combien d'autres commandes le
  suivent, « Voir ce chemin » qui l'ouvre dans « Chemins » ;
- une rangée par étape de son chemin, dans l'ordre : « Équipe qui la
  prépare » (le nom, un lien vers sa fiche ; sans équipe, « Choisir une
  équipe… » et l'étape « à compléter », avec les mots de « Contrôles ») ;
  « Temps par vol » (le champ même du récap des temps et de « Ses temps par
  vol » du service, en heures ; celui de toutes les compagnies de sa classe
  se lit « comme les autres Business », avec « modifier » ; un fournisseur
  « toujours ouvert » ; le handling « les camions, réglés par compagnie ») ;
  « Se fournit chez » (un lien vers Chemins › Fournisseurs) ; « Sur la
  journée » ;
- sous le tableau, « Total par vol » et « Sur la journée » ;
- trois gestes, chacun un seul pas de « ↶ » : « Copier d'une autre
  commande » (son chemin, ses équipes à chaque étape, ses temps par vol) ;
  « Retirer » (le geste du panneau de la compagnie : la classe quitte la
  liste) ; le lien « Comparer avec les autres commandes », qui ouvre le récap
  des temps sur sa rangée.

« Copier d'une autre commande » ne reprend pas l'équipe des services rangés
par compagnie (l'armement : elle vaut pour toute la compagnie), ni la place de
la commande modèle dans un lot fusionné (la commande copiée est seule dans son
lot), ni les fournisseurs, qui se règlent dans « Chemins ». Un nom tapé dans
« Ajouter » n'est pas perdu par un clic sur une rangée ; Échap dans un champ
de la fiche ne la ferme pas. Aucun calcul ne change.

**Le récap des temps** (évolution 28 e). « Commandes » a deux vues,
« Liste » et « Récap des temps ». Le récap est le tableau de tous les temps
par vol : le même panneau, les mêmes champs (`data-rg-champ`), que
`reglages.js` écoute comme avant ; seul son dessin change
(`commandes-recap.js`) : une rangée par commande de la liste, dans son ordre,
avec ou sans vol le jour affiché ; une colonne par service (le temps par vol,
en heures ; celui de toutes les compagnies de sa classe, repris en italique
gris ; un service par compagnie, un champ par compagnie sur ses rangées ; un
robot, son débit ; une valeur fixée dans une équipe se lit) ; puis « Total
par vol », « Vols » (« aucun vol ») et « Sur la journée » ; une ligne de
total par service. Ses valeurs sont celles des fiches : le même calcul
(`recapManMinutes`), sur les commandes de la liste. Il n'existe qu'à cet
endroit : l'entrée « Tous les temps par vol » de « Services et équipes » (un
lien en tête de la page depuis l'évolution 35),
« Aller à… » (« Temps par vol », « Temps par vol par service ») et
« Comparer avec les autres commandes » y mènent. La grille de tous les temps
reste l'exception de la charte à la limite de sept colonnes. Le classeur des
temps par vol (« Fichiers ») ne change pas.

**La liste se fait sur les réglages** (retouche 42.1 g ; décision du 30/11,
qui remplace la règle du même jour « attendent l'import »). Sur une unité sans
liste, « En faire ma liste » la fait à partir de ses réglages, sans attendre
aucun vol (`compagnies.js`, `listeDesReglages`) :

- chaque compagnie × classe qu'une équipe prépare (ses lots), qui a un chemin à
  elle (`parcoursClasse`) ou un temps par vol à elle (le barème des temps par
  vol, une clé « NOM/CLASSE »), ou qui est une classe ajoutée à la main ;
- chaque compagnie qui a une case (« NOM/@… ») ou des minutes à son nom dans
  un service par compagnie, même sans classe ;
- les classes retirées n'y entrent pas ;
- si un programme importé est chargé, ses compagnies (toutes ses lignes,
  départs et retours) et ses commandes, moins les retirées, s'y ajoutent :
  juste après le geste, le résultat est le même, octet pour octet ;
- le programme d'exemple n'y entre jamais, chargé ou non. Sur lui, juste après
  le geste, seuls comptent les vols des compagnies de la liste, et de leurs
  classes de la liste : les vols d'exemple des autres ne comptent plus.

Les autres endroits des réglages qui nomment une compagnie (les durées et les
listes de compagnies du handling, les minutes par compagnie d'une équipe hors
tunnel, les durées par vol d'une plonge, la règle ⚡ d'une équipe, l'équipe
d'un service pour certaines compagnies, les compagnies sans chargement, les
couleurs, les règles d'import) ne font pas entrer une compagnie dans la liste.

Le geste n'attend plus rien : « En faire ma liste » dans « Contrôles »,
« + Ajouter une compagnie » et chaque geste du panneau d'une compagnie dans
« Commandes » sont là dès la restauration d'une sauvegarde d'avant ; le
message « Importez d'abord votre programme » et son bouton ont disparu des
deux pages. Sans liste, sur le programme d'exemple, « Commandes » ne montre que
les commandes de la liste que le geste fera (sa liste, le récap des temps, la
fiche, les compagnies modèles d'un ajout) : aucun geste n'y porte sur une
compagnie que la liste n'aura pas. Le point de « Contrôles » d'une unité sans liste dit : « Votre
liste des compagnies n'est pas encore faite : 6 compagnies trouvées dans vos
réglages. », avec « En faire ma liste » ; il compte les compagnies de la liste
que le geste fera, et ne parle plus des vols. Sans compagnie trouvée, pas de
point. Une classe de la liste sans équipe ou sans chemin garde les mots de
« Contrôles » (« à compléter »). Une unité qui a déjà sa liste la garde telle
quelle : rien ne la refait ni ne la complète (restauration, import, ouverture
d'une page), même si ses réglages nomment une compagnie que la liste n'a pas.

**La liste lisible à côté de la fiche** (retouche 42.1 h). Fiche ouverte, la
liste de gauche garde trois colonnes : la compagnie, la classe, et ce que vaut
la commande le jour affiché. Sa largeur suit ce qu'elle montre
(`commandes-page.css`), jusqu'à près de la moitié de la page : chaque texte
s'y lit en entier à 1 366 × 768, sur une grande liste aussi ; la fiche prend le
reste. Le chemin et l'état se lisent dans la fiche. Fiche fermée, la liste ne
change pas (cinq colonnes).

**Depuis le Planning** (retouche 42.2). Le panneau d'une barre du Planning
(évolution 29 c) a, sous « Ouvrir l'équipe », « Ouvrir la commande » : il
ouvre « Commandes » sur la fiche de la commande de la barre, dans la vue
« Liste », sa rangée choisie. Une barre qui porte plusieurs commandes (un lot
fusionné) a un bouton par commande, nommée (« Ouvrir NORD · Business ») ; une
barre qui n'en porte aucune que « Commandes » montre (un vol, une case
« @ ») n'en a pas. Contrôlé par `tests/planning-commande-browser.cjs`.

Contrôlé par `tests/commandes-liste.test.cjs`,
`tests/commandes-liste-browser.cjs`,
`tests/compagnies-fixes-programme.test.cjs`,
`tests/fixes-programme-browser.cjs`, `tests/camion-sans-chargement.test.cjs`,
`tests/camion-sans-chargement-browser.cjs`, `tests/commande-fiche.test.cjs`,
`tests/commande-fiche-browser.cjs`, `tests/commandes-recap.test.cjs` et
`tests/commandes-recap-browser.cjs` ; la liste faite sur les réglages par
`tests/liste-reglages.test.cjs` et `tests/liste-reglages-browser.cjs` ; la
liste à côté de la fiche par `tests/commandes-fiche-liste-browser.cjs`, sur
une grande liste fictive (`tests/commandes-grande-liste-fictive.cjs`) ; la
charte par `tests/charte-budget-browser.cjs` (la fiche et le récap, sans
dette) et `tests/caramel-action-browser.cjs`. Les captures de contrôle :
`tests/captures-evolution-28-browser.cjs`, aux deux tailles et dans les deux
thèmes, gardées hors du dépôt (la fiche d'une commande complète, une fiche
avec une étape « à compléter », la fiche d'une commande fixe, « Commandes »
un jour où une compagnie ne part pas, le récap des temps ; depuis la
retouche 42.1, « Contrôles » et « Commandes » sur une unité sans liste, et la
fiche ouverte sur la grande liste fictive).

### Les pages « Lire » tiennent la charte (version 1, évolution 29)

La Synthèse, En direct, le Planning, la Période et Comparer tiennent le budget
de la règle 8 de `docs/CHARTE_INTERFACE.md` : 150 mots au plus hors tableaux,
une phrase d'explication au plus (le reste derrière un « ? »), aucune section
à déplier, 12 boutons visibles, 7 colonnes par tableau (8 pour la Synthèse,
l'exception décidée). Ce qui sert à chaque visite reste sur la page ; le reste
s'ouvre dans un panneau, à côté (règle 7) : jamais par-dessus, jamais un
panneau dans un panneau. Échap ou « Fermer » referme un panneau ; le focus
revient à ce qui l'a ouvert (la rangée, la barre, le bouton).

**Rien ne se perd.** Tout ce qu'une page montrait avant (la base f61e58e) et
qu'elle ne montre plus se lit dans un panneau ouvert depuis elle, avec la même
valeur. Aucun calcul, aucune sauvegarde, aucun classeur ne change.

| Page | Sur la page | À côté, dans un panneau |
|---|---|---|
| Synthèse | Le jour, la phrase « La journée de vols, en une page », « Exporter », « Voir la journée en direct » ; le bandeau de « Contrôles » ; quatre chiffres (« Vols chargés à l'heure », « Personnes dans la journée », « Heures supplémentaires », « Où ça coince ») ; « Service par service » en huit colonnes : Service, Besoin, Présents, Écart, Matin, Après-midi, Occupation, Fin et heures sup | Une rangée (un clic, Entrée) : le pic au travail, les personnes sans travail, l'attente d'un arrivage du service (avec ce que disait leur survol), ce qui le fait coincer, « Voir dans le planning ». « Tout le détail » : les phrases de tête, par service les trois colonnes parties, les cartes et les comptes, la courbe, la politique d'effectif, le lien vers « Fichiers ». Les deux « ? » : comment lire les chiffres, et le tableau |
| En direct | La vue en relief et la barre du temps ; à côté des commandes du temps, une ligne qui résume l'heure rejouée (les vols prêts sur le total, à l'heure ou combien en retard, les personnes au travail, les équipes qui attendent) ; la légende, dans le coin de la vue ; le choix du jour | « En ce moment › » ouvre le panneau, fermé à chaque arrivée sur la vue en relief ; « Pas à pas », « Recommencer », « Point suivant » et « Disposer les zones » sont en tête du panneau. Sur la vue en relief, « ‹ », « › » et « La période → » se cachent (le choix du jour reste). La vue à plat ne change pas |
| Planning | Le titre, la phrase « Qui travaille, quand, sur quoi », le choix du jour ; la légende sous les boutons, qui va à la ligne entre ses entrées quand la place manque, sans défiler (retouche 56.1 c) (les classes, le temps sans travail avant le premier lot, l'attente, les heures sup) ; les services de l'amont vers l'aval et toutes leurs équipes, toujours visibles (plus de « Tout déplier ») ; sur une grande unité, la grille défile dans son cadre | Une barre (un clic, Entrée) : l'équipe et la commande, « De 06:00 à 09:10, 2 personnes », ses attentes, les heures sup de l'équipe, ce que disait son infobulle, le résumé du service ce jour, « Ouvrir l'équipe », et dessous « Ouvrir la commande » (sa fiche dans « Commandes », retouche 42.2). « Tableau des équipes » : le tableau de la charge, rangé par service, en sept colonnes, et son lien vers « Fichiers ». « ? » : lire le planning, et tous les signes |
| Période | La ligne d'état (simulée ou non, les jours complets et incomplets), « Simuler la période » ou « Relancer », l'export, le choix de la mesure, la courbe de l'unité, le tableau jour × service | Un jour (un clic, Entrée) : son détail par équipe et par compagnie, ce qui lui manque s'il est incomplet, « Ouvrir sa journée de vols → » (« … dans le Planning → » pour une mesure de charge). « ? » : comment les jours sont comptés, ce qu'est un jour incomplet, le tableau et la courbe, la note de la mesure (aussi l'infobulle du choix). « Réel et calage » : tout le calage sur le réel, dans un panneau plus large, où il défile |
| Comparer | Le titre, « Retenir comme essai A », « … B », « Effacer les essais », « J+1 contre planche retour », le tableau A contre B, la note qui dit quoi faire | « ? » : retenir A, changer, retenir B, et pourquoi toute différence vient du changement |

**La mesure.** `tests/charte-budget-browser.cjs` mesure chaque page à son
ouverture, sur l'unité fictive ; les tests de ces pages
(`tests/synthese-charte-browser.cjs`, `tests/direct-charte-browser.cjs`,
`tests/planning-charte-browser.cjs`, `tests/periode-charte-browser.cjs`) la
refont aussi sur une grande unité fictive (`tests/grande-unite-fictive.cjs` :
49 équipes, 10 compagnies, 37 commandes) et comparent chaque panneau au relevé
de la base (`tests/lire-base.attendu.json`). Les cinq pages n'ont plus de
dette dans `tests/charte-dette.json`, sauf En direct : sa légende reste une
section à déplier, dans le coin de la vue (choix de Basile, le 30/11).
Une période simulée garde son tableau à une colonne par service, comme avant
(12 colonnes sur les deux unités fictives) : la règle des 7 colonnes reste une
question ouverte pour ce tableau.
(Depuis l'évolution 39, plus de tableau à une colonne par service : la page
« Période » a quatre vues, chacune au budget ; voir plus bas.)

Les captures de contrôle : `tests/captures-evolution-29-browser.cjs`, sur les
deux unités, aux deux tailles et dans les deux thèmes, gardées hors du dépôt
(chaque page, et chaque panneau ouvert depuis elle).

### Les vols restent (version 1, évolution 30)

Décisions du 30/11. Avant, les vols importés ne vivaient que le temps de la
page : une actualisation les perdait, et l'outil revenait de lui-même aux
vols d'exemple. L'utilisateur croyait lire sa journée et lisait une journée
d'exemple. Trois règles :

1. les vols importés restent, après une actualisation comme après la
   fermeture du navigateur, sans limite de durée, jusqu'à ce qu'un nouvel
   import les remplace ;
2. l'outil ne charge jamais de vols d'exemple de lui-même : sans vols, il
   affiche 0 vol ;
3. les vols entrent dans le fichier de sauvegarde.

Pour les mêmes réglages et les mêmes vols, le résultat ne change pas, dans la
page comme par les outils.

**Les vols importés s'enregistrent** (a). À l'import, le programme s'enregistre
dans le navigateur, sous une entrée à lui (`ory-vols-v1`), avant le
rattachement aux compagnies, avec le nom du fichier et la date de l'import.
Les règles de tri de l'import, la liste des compagnies et les commandes fixes
s'appliquent à la lecture : un réglage changé après l'import vaut sans
réimporter. L'entrée est compacte. Un programme au modèle (CSV, CSV daté,
classeur des vols) garde ses lignes, une par vol. Un export de l'ERP, où un
même vol revient à chaque prestation, garde une fiche par livraison, avec les
seuls champs que l'import lit : le jour, le numéro de livraison, le numéro de
vol, le code de la compagnie, l'heure de départ, le statut, la quantité par
type de convive. Elle ne garde jamais une autre colonne du fichier : ni prix,
ni montant, ni remarque. Mesuré sur un export fictif de taille réaliste
(vingt mille lignes par mois, un vol sur vingt à trente lignes) :

| Export | Lignes du fichier | Livraisons gardées | Taille de l'entrée | Place qui reste dans le navigateur |
|---|---|---|---|---|
| un mois | 20 000 | 814 | environ 40 Ko | 99 % |
| trois mois | 60 000 | 2 446 | environ 119 Ko | 97,5 % |
| douze mois | 240 000 | 9 786 | environ 485 Ko | 90,5 % |

- À l'ouverture de la page, le programme est relu : la journée affichée est la
  sienne. Le jour choisi est gardé à part, comme une préférence d'affichage ;
  s'il n'est plus dans le programme, la page prend le premier jour.
- Un nouvel import remplace le programme enregistré en un seul pas : ↶ rend
  le programme d'avant.
- « Programme des vols » dit ce qui est chargé (« 66 vols, du 03/03 au 05/03,
  importés le 12/03 à 09:40 ») et porte le geste « Retirer les vols », qui se
  défait.
- La garde contre deux onglets qui s'écrasent (`stockage.js`) couvre cette
  entrée.
- Si le navigateur refuse l'écriture, faute de place : les vols restent en
  mémoire, une notification le dit (« Ces vols ne sont pas enregistrés : ils
  seront perdus à la fermeture. Exportez une sauvegarde. »), et rien d'autre
  n'est perdu.
- Le code qui enregistre, relit et valide un programme (`vols-enregistres.js`)
  prend le nom de l'entrée en paramètre : un second programme pourra
  s'enregistrer de la même façon.

**Plus de vols d'exemple d'office** (b). Sans programme enregistré, l'outil
s'ouvre avec 0 vol. Rien ne charge les vols d'exemple à la place de
l'utilisateur : ni l'ouverture, ni une actualisation, ni la restauration d'une
sauvegarde, ni « Retirer les vols ». Les vols d'essai que l'outil ajoutait
pour chaque compagnie qu'une équipe prépare disparaissent avec eux.

- Les vols d'exemple se chargent sur demande : le geste « Charger des vols
  d'exemple », sur « Programme des vols », visible seulement à 0 vol. Une fois
  chargés, ils s'enregistrent comme les autres, se disent partout où l'on dit
  ce qui est chargé (« vols d'exemple ») et n'entrent jamais dans la liste des
  compagnies. ↶ les retire.
- À 0 vol, le calcul se fait : une commande fixe donne ses départs, le reste
  est vide. Aucune page ne plante ni ne montre un chiffre d'exemple.
- Sans départ fixe ce jour-là, chaque page de « Lire » dit alors une seule
  chose, à la place de son contenu : « Aucun vol. Importez votre programme
  pour lire cette page. », avec le bouton « Programme des vols ». Avec au
  moins un départ fixe, une commande fixe se lit (retouche 44.1, décision du
  03/12) : chaque page de « Lire » montre son contenu, comme avec des vols, et
  la journée n'a que les commandes fixes. La page ne gagne aucune phrase : la
  barre du haut dit « commandes fixes seules » (voir (d)). Dans les deux cas,
  le nombre de vols affiché reste 0 (les départs fixes ne comptent pas),
  « Charger des vols d'exemple » reste proposé, l'accueil garde son guide (son
  étape des vols est « à faire ») et « Contrôles » garde « il ne manque que
  les vols ».
- À 0 vol, l'unité garde ce que sa sauvegarde disait : l'effectif calculé
  d'une équipe et les commandes d'une équipe « par compagnie » ne se refont
  pas sur une journée vide, ni sur la journée des seules commandes fixes. Ils
  se refont dès que des vols sont chargés. Sur la journée des commandes
  fixes, la Synthèse compte les présents de la journée calculée : pour une
  équipe dont l'effectif se calcule, celui que le moteur calcule pour ce jour
  (sans l'écrire dans l'unité) ; pour les autres, l'effectif de la
  sauvegarde.

**La sauvegarde porte les vols** (c). Le fichier de sauvegarde gagne l'entrée
des vols, la dernière de son contenu, avec le jour affiché ; elle s'écrit une
ligne par vol ou par livraison. Sans vols, l'entrée n'y est pas : le fichier
est celui d'avant, à l'octet près.

- Sur « Fichiers », deux exports. « Tout sauvegarder » exporte tout : le site
  et ses vols ; le mot de l'état de sauvegarde, en haut, fait de même.
  « Exporter sans les vols » exporte le site seul : le fichier d'avant cette
  évolution, à l'octet près. Une ligne, sous les deux boutons, dit ce que
  chacun contient.
- Restaurer une sauvegarde qui porte des vols : ils remplacent ceux du
  navigateur. Restaurer une sauvegarde qui n'en porte pas : les vols du
  navigateur restent, et la notification le dit (« Cette sauvegarde ne
  contient pas de vols : les vols chargés sont gardés. »).
- L'entrée est validée à la restauration comme les autres : une valeur fausse
  refuse le fichier entier, en disant quoi corriger.
- Une sauvegarde d'avant, restaurée dans un navigateur vide puis exportée
  sans geste, est rendue à l'identique.
- La page de secours exporte les vols aussi.
- Les outils (`outils/simuler-periode.cjs`, `outils/simuler-journee.cjs`,
  `outils/caler-periode.cjs`), sans fichier de vols, prennent ceux de la
  sauvegarde ; avec un fichier de vols, c'est lui qui compte ; sans l'un ni
  l'autre, ils le disent et s'arrêtent.
- Le code d'avant lit une sauvegarde d'après sans erreur : il ignore l'entrée
  des vols.

**Ce que l'outil dit des vols** (d). La barre du haut dit d'où vient la
journée, en quelques mots, à côté de l'état de sauvegarde :

| Les vols | Le mot |
|---|---|
| Aucun | « aucun vol » |
| Aucun, avec au moins un départ fixe ce jour-là (retouche 44.1) | « commandes fixes seules » ; l'infobulle : « Aucun vol importé : la journée ne montre que les commandes fixes. Ouvrir « Programme des vols ». » |
| Les vols d'exemple, chargés sur demande | « vols d'exemple » |
| Un programme importé | « vols importés le 12/03 » : la date de l'import, avec l'année si ce n'est pas celle en cours |

- Un clic mène à « Programme des vols ». L'infobulle dit la phrase entière de
  cette page (« 960 vols, du 01/03 au 31/03, importés le 12/03 à 09:40 »).
- C'est un mot, sans point : ce n'est pas un état à surveiller. « aucun vol »
  se lit plus fort que les deux autres, sans couleur d'alerte ; « commandes
  fixes seules » prend la même couleur, sans couleur nouvelle. Le mot suit la
  journée : une commande fixe ajoutée, retirée ou dont les jours changent, un
  import, « Retirer les vols ». Sur une barre étroite (1 180 px et moins),
  seule la date se retire.
- L'état de sauvegarde compte un import comme un changement à sauvegarder :
  après un import, « Non sauvegardé depuis… » ; après « Tout sauvegarder »,
  « Sauvegardé à… ». Un retrait et des vols d'exemple chargés comptent de
  même. « Exporter sans les vols », avec des vols chargés, ne dit pas
  « Sauvegardé » : ce fichier ne les porte pas.

Contrôlé par `tests/vols-enregistres.test.cjs`, `tests/vols-sauvegarde.test.cjs`,
`tests/vols-page.test.cjs`, `tests/vols-restent-browser.cjs`,
`tests/zero-vol-browser.cjs`, `tests/vols-sauvegarde-browser.cjs`,
`tests/vols-origine-browser.cjs` et, pour la retouche 44.1,
`tests/commandes-fixes-seules-browser.cjs` et
`tests/charte-fixes-seules-browser.cjs` (les mesures des tests de la charte
sur les pages de « Lire » à 0 vol avec une commande fixe, dans les deux
thèmes). Les captures de contrôle, sur l'unité fictive, aux deux tailles et
dans les deux thèmes : `tests/captures-evolution-30-browser.cjs` (chaque page
de « Lire » à 0 vol sans commande fixe ; « Programme des vols » à 0 vol, avec
des vols d'exemple, avec des vols importés ; la barre du haut dans ses trois
premiers états) et `tests/captures-retouche-44-1-browser.cjs` (la Synthèse et
le Planning à 0 vol avec une commande fixe ; la barre du haut qui dit
« commandes fixes seules »). Les tests qui comptaient sur les vols
d'exemple à l'ouverture les chargent eux-mêmes, par un seul utilitaire
(`tests/vols-exemple.cjs`).

### Une équipe enchaîne les commandes d'une même compagnie (version 1, évolution 31)

Décision du 01/12 (`docs/decisions.md`) : une équipe enchaîne les commandes
d'une même compagnie tant que cela ne met aucune autre commande en retard ;
sinon la commande la plus urgente passe devant. La règle vaut pour toutes les
équipes qui préparent des commandes ; entre compagnies, l'ordre reste celui
d'avant. Décision du 02/12 (retouche 49.1) : une commande déjà en retard est
protégée aussi — une équipe n'enchaîne pas quand cela ferait finir une
commande prête après son échéance, plus tard que dans l'ordre de sa liste.

**Qui.** Les équipes qui préparent des commandes : à la main et au robot,
celles d'un service par compagnie comprises (`moteur/production.js`, la boucle
d'une équipe). Le handling, ses tournées et la plonge gardent leur ordre : les
départs, l'urgence des vols, l'ordre où les retours arrivent. L'avance d'une
équipe de robot sur la ligne de la suivante (M27) garde le sien : le plus
petit temps par vol (décision du 17/11).

**L'ordre d'avant.** Une équipe suit sa liste, ligne après ligne : en ordre
strict, elle attend sa ligne suivante ; en ordre souple, elle prend la
première ligne prête. Par défaut, la liste est dans l'ordre des échéances ;
on peut la ranger autrement. « La plus urgente » est donc la première de la
liste. Une ligne est **prête** quand chaque service d'avant, sur le chemin de
chacune de ses commandes, les a livrées, et que la mise à disposition à
heures fixes qu'elle attend a ouvert depuis le début du poste. Le matériel
propre, la ligne du robot et le nombre de personnes n'en font pas partie.

**La règle.** L'équipe vient de finir un lot, et le lot que son ordre
prendrait (U) est prêt. Soit C le premier lot prêt de sa liste qui a une
compagnie en commun avec le lot qu'elle vient de finir. Si C existe et n'est
pas U, elle prend C, à une condition ; sinon elle prend U.

- Un lot de plusieurs compagnies (des commandes réunies par « + ») est de
  chacune : il s'enchaîne avec l'une, puis avec l'autre.
- Une équipe qui n'a encore rien fini prend la première de sa liste.
- Entre deux lots de la même compagnie : l'ordre de la liste.
- Une équipe de plusieurs personnes fait un lot à la fois, toutes ensemble
  (la durée du lot se divise) : elle enchaîne comme une seule.
- Quand son ordre la fait attendre (ordre strict, la ligne suivante pas
  prête), elle attend comme avant, même si une commande de la même compagnie
  est prête : la règle ne change pas l'ordre strict en ordre souple.

**La condition.** En faisant C, puis les autres lots prêts dans l'ordre de sa
liste, aucun lot prêt ne finit après son échéance et plus tard que dans
l'ordre de sa liste. Cela couvre les deux cas : le lot qui aurait fini à
l'heure et finirait en retard, et le lot déjà en retard qui finirait plus
tard encore (décision du 02/12). Un lot en retard qui finit à la même heure,
ou plus tôt, ne bloque rien. Finir à l'échéance n'est pas un retard.
L'équipe juge avec ce qu'elle sait à cet instant : ses lots prêts ; la durée
de chacun avec ses personnes présentes, ses renforts arrivés compris (un
robot : à son débit ; une commande entamée par l'équipe d'avant sur la ligne :
ce qu'il en reste) ; ses pauses fixes et celles de sa règle de poste ; la fin
de son poste, heures sup permises comprises (un lot qu'elle ne finirait pas
compte comme fini plus tard que tout ; un lot qu'elle ne finit dans aucun
des deux ordres ne bloque rien). L'échéance d'un lot est la plus proche de
celles de ses commandes. Le calcul est celui de la journée
(`executerTache`), fait deux fois, sans rien changer à l'état de l'équipe.

**Les limites.** Elles tiennent à ce que l'équipe sait :

1. **Une commande pas encore prête n'est pas protégée.** L'équipe ne connaît
   pas ce que le service d'avant livrera pendant le lot qu'elle enchaîne :
   cette commande peut finir en retard alors qu'elle aurait fini à l'heure.
2. Ne sont pas comptés : l'attente du matériel propre, celle de la ligne du
   robot, un renfort qui arrive ou repart après le choix, les services
   d'après (l'échéance est celle de la commande, pas l'heure de chargement de
   chaque vol).
3. Une durée que l'équipe ne sait pas dire (pas assez de monde pour un lot
   prêt) : elle garde son ordre.

Une commande déjà en retard n'était pas protégée jusqu'au 02/12 : la
condition ne regardait que les commandes qui auraient fini à l'heure, et une
commande déjà en retard pouvait finir plus tard encore. Elle est protégée
depuis la retouche 49.1. Une équipe saturée, dont la plupart des commandes
prêtes sont déjà en retard, n'enchaîne donc presque plus rien : chaque
commande qu'elle ferait passer devant en ferait finir une autre plus tard.

**L'interrupteur.** La règle joue par défaut ; la page n'a aucun réglage pour
elle, et la sauvegarde ne change pas. Le moteur a un interrupteur :
`enchainer: false` dans les arguments de `MoteurProduction.simuler` la coupe,
et la journée est alors celle d'avant, octet pour octet. `moteur/periode.js`
le porte à chaque journée d'une période (`enchainer: false` dans ses
options). Les trois outils le coupent par `--sans-enchainer` :
`outils/simuler-journee.cjs`, `outils/simuler-periode.cjs` et, pour le calage
du travail qu'il rejoue (`--travail`), `outils/caler-periode.cjs`. La sortie
des outils ne change pas de forme et ne note pas l'option ; ils la disent sur
la sortie d'erreur. L'interrupteur sert aux tests et aux mesures : les
références relevées avant la règle se rejouent règle coupée, et leurs valeurs
attendues ne changent pas. Dans un test navigateur, la page n'ayant aucun
réglage, le test pose l'interrupteur sur le moteur de la page avant de
l'ouvrir (`couperDansLaPage`, `tests/enchainement-fictif.cjs`) ; rien d'autre
ne change dans la page.

**Ce qui ne change pas.** Les effectifs calculés (le besoin se calcule sur le
travail, pas sur l'ordre), le travail de chaque équipe qui prépare, le format
des résultats, des classeurs et de la sauvegarde.

**La mesure.** Quatre unités fictives jouent leur programme de trois jours,
règle coupée puis en marche (`node tests/enchainement-fictif.cjs`). Sur les
trois premières, le Montage est saturé : la plupart de ses commandes
finissent après leur échéance. La quatrième ne l'est pas : le Montage tient
une ligne par commande, et les vols sont ceux de la journée sans retard —
aucune commande en retard, règle coupée comme en marche. C'est sur elle que
la mesure se prouve. Deux mesures : les **changements de compagnie** (deux
lots faits à la suite par une équipe, sans aucune compagnie en commun) et
les **allers-retours entre compagnies**, les suites « une compagnie, une
autre, retour à la première » (trois lots faits à la suite par une équipe :
le deuxième n'a aucune compagnie en commun avec le premier, ni le troisième
avec le deuxième, et le troisième en a une en commun avec le premier). Chaque
jour donne les mêmes chiffres :

| | Unité fictive | Grande unité fictive | Une ligne par commande au Montage | Unité non saturée |
|---|---|---|---|---|
| Montage saturé | oui | oui | oui | non |
| Changements de compagnie, toutes équipes | 7 → 7 | 7 → 7 | 17 → 16 | 17 → 7 |
| dont le Montage | 2 → 2 | 2 → 2 | 12 → 11 | 12 → 2 |
| Allers-retours entre compagnies (le Montage seul en fait) | 0 → 0 | 0 → 0 | 4 → 6 | 4 → 0 |
| Commandes en retard | 14 → 14 | 16 → 16 | 12 → 11 | 0 → 0 |
| Commandes qui finissent plus tard après leur échéance | aucune | aucune | aucune | aucune |
| Plus grand retard d'une commande (min) | 226,8 → 226,8 | 226,8 → 226,8 | 187,7 → 187,7 | 0 → 0 |
| Vols chargés à l'heure | 1 → 1 | 0 → 0 | 4 → 4 | 15 → 15 |
| Vols pas chargés | 0 → 0 | 9 → 9 | 0 → 0 | 0 → 0 |
| Plus grand retard d'un vol (min) | 241,8 → 241,8 | 471,8 → 471,8 | 217,3 → 217,3 | 0 → 0 |
| Effectifs calculés | les mêmes | les mêmes | les mêmes | les mêmes |
| Heures des équipes qui préparent | 84,98 | 157,68 | 84,2 | 76,71 |
| Heures sup | 0 | 0 | 0 | 0 |
| Séjour des commandes entre deux services (min) | 78 601,5 → 78 601,5 | 221 121,1 → 221 121,1 | 74 995,9 → 74 874,9 | 74 432,8 → 74 670 |

Sur l'unité non saturée, le Montage fait à la suite toutes les commandes
d'une compagnie (NORD, puis SUD, puis OUEST) : ses changements de compagnie
passent de 12 à 2, ses allers-retours de 4 à 0, et aucune commande ni aucun
vol n'est en retard. Le séjour des commandes entre deux services monte de
0,3 % : des commandes finies plus tôt attendent leur suite plus longtemps.

Sur une unité saturée, la règle n'enchaîne presque plus rien. Sur l'unité
fictive et sur la grande, rien : le résultat est celui de la règle coupée,
octet pour octet (avant le 02/12, le lot de trois compagnies du Montage
passait devant sept commandes déjà en retard de 7 à 80 min, qui finissaient
77 à 92 min plus tard). Sur l'unité dont le Montage tient une ligne par
commande, une seule commande s'enchaîne, la deuxième de NORD : en retard de
28 min dans l'ordre de la liste, elle finit à l'heure, et aucune autre ne
finit en retard ni plus tard après son échéance (avant le 02/12, trois
commandes déjà en retard finissaient plus tard et le plus grand retard
montait de 187,7 à 222,1 min). Sur cette unité, les allers-retours
montent pourtant de 4 à 6 : la commande avancée ne sépare plus deux
compagnies qui alternaient déjà. La mesure baisse là où l'équipe a de la
marge, pas là où elle est saturée.

Les tests : `tests/enchainement.test.cjs` (la règle, la condition — une
commande à l'heure qui finirait en retard, une commande déjà en retard qui
finirait plus tard, une commande en retard qui finit à la même heure ou plus
tôt —, sa limite, l'interrupteur, les outils ; la règle coupée rend le
résultat de la base, octet pour octet, sur l'unité fictive, la grande et
l'unité non saturée, et leur programme de trois jours),
`tests/enchainement-preuve.test.cjs` (les mesures de chaque unité ; aucune
commande ne finit plus tard après son échéance, le plus grand retard ne
monte pas ; sur l'unité non saturée, les deux mesures baissent),
`tests/enchainement-browser.cjs` (la page joue la règle sans réglage, sa
journée de l'unité non saturée est celle du moteur ; l'interrupteur posé par
un test lui fait jouer la journée d'avant), et les unités fictives de
`tests/enchainement-fictif.cjs`.

### Le calage garde ses données (version 1, évolution 32, première moitié)

Décisions du 01/12 et du 03/12. Avant, le calage apprenait sur la période
simulée et sur un fichier d'heures que la page oubliait : on ne pouvait ni
garder ce qu'il avait appris, ni le refaire sur les mêmes mois. Quatre
règles :

1. le calage a ses propres entrées : des mois passés, chacun avec ses vols et
   ses heures réelles, gardés dans l'outil et retirables mois par mois ;
   « Programme des vols » ne sert qu'à la période à simuler ;
2. les heures réelles s'importent dans un classeur standard d'apprentissage :
   une ligne par jour et par rôle, les heures réalisées (heures supp
   comprises) et les heures supp à part, titulaires et intérim ; aucun nom de
   personne ;
3. les calages se gardent : chacun a un nom, sa date, ses mois appris et son
   verdict contre les seuils ; un seul est utilisé à la fois ; un calage se
   supprime ;
4. « Exporter sans les vols » laisse aussi de côté les mois appris ; les
   calages gardés restent, car ils ne contiennent que des paramètres.

Cette première moitié pose les données, le calcul et l'outil, sans écran :

- **le classeur standard** (b) : la feuille « Vols » (le programme daté) et
  la feuille « Heures » (`FORMATS_EXCEL.md`, § 5) ; les heures standard
  valent les heures réalisées moins les heures supp ; une cellule vide n'est
  pas un zéro ; le format d'avant se lit comme avant ;
- **les mois appris** (c), l'entrée « ory-apprentissage-v1 » : ajouter
  (en disant d'abord ce qui serait remplacé), retirer un mois, le remettre,
  lister, la place de chaque entrée ; douze mois et un programme d'un mois
  tiennent en moins d'un mégaoctet ;
- **apprendre** (d), `moteur/apprendre.js` : les mois se jouent avec le
  moteur de la période (des mois qui se suivent d'un seul tenant), se
  comparent au réel, se calent ; le verdict se juge hors échantillon (un mois
  laissé de côté, sinon une semaine) contre les seuils de `decisions.md` ;
  l'outil `node outils/apprendre-calage.cjs` appelle le même module ;
- **les calages gardés** (e), l'entrée « ory-calages-v1 » : vingt au plus,
  un utilisé ou aucun, chacun avec sa signature (ce qu'il suppose : quand
  cela change, il se dit « à refaire », sans rien empêcher) ; la reprise de
  la politique d'avant en un calage gardé ;
- **la sauvegarde** (f) porte les deux entrées ; sans elles, le fichier
  d'avant, octet pour octet ;
- **un seul regroupement des livraisons** (g), dans
  `moteur/import-flights.js`.

Pour les mêmes réglages et les mêmes vols, aucun résultat ne change : ni la
journée, ni la période, ni le calage d'aujourd'hui. Le détail, le verdict et
ce que la seconde moitié branchera : `BANC_ESSAI.md`, § 10, « Apprendre sur
des mois passés ».

### La page « Calage » (version 1, évolution 32, seconde moitié)

Décisions du 04/12. Le calage a sa page, « Calage », dans « Régler », entre
« Réglages » et « Contrôles » ; « Période » ne fait que lire l'effectif prévu
du calage utilisé. La seconde moitié branche ce que la première a posé :

- **le menu** (b) : la page « Calage », avec son titre et sa phrase ; la
  règle 2 de la charte la nomme ;
- **le verdict** (c) juge le total de l'unité sur trois seuils : l'écart
  moyen par jour, le biais, la fourchette. Chaque groupe de rôles dit son
  état : calé, le calcul tel quel, comme les mois passés, ou non simulé ; le
  seuil par service se juge au test à l'aveugle. Une case incohérente du
  relevé d'heures (des heures supp plus grandes que les heures réalisées,
  une heure négative, des heures supp sans heures réalisées) est écartée
  avec sa raison, sans refuser le fichier ; chaque mois garde ses cases
  écartées ;
- **la page** (d) : ses calages gardés (l'utilisé, ou « Aucun : le calcul
  tel quel »), ses mois passés et une action, « Nouveau calage » ; le reste
  s'ouvre dans un panneau à côté : « Ajouter des mois », un calage et ses
  groupes de rôles, un mois et ses cases écartées, « Rôles et services »
  (le seul endroit où la correspondance se règle), l'aide. Chaque geste se
  défait (↶) ;
- **« Période » lit le calage utilisé** (e) : sa ligne et sa courbe ; la
  politique d'effectif d'avant devient, une fois, un calage gardé et
  utilisé, « à refaire », puis quitte « ory-calage-v1 » ; un jour sans
  heures connues dit « heures inconnues » (avant, « heures écartées ») ;
- **« Fichiers » et « Contrôles »** (f) : la rangée « Classeur
  d'apprentissage » du tableau des classeurs (son import mène à « Ajouter
  des mois ») ; trois sortes de points de « Contrôles » (le calage utilisé à
  refaire ; un mois et ses cases écartées ; un rôle du relevé dans aucun
  groupe, un mois sans ses heures ou sans ses vols), chacun avec le bouton
  qui ouvre son panneau. La place que l'outil prend dans le navigateur et
  « Remettre l'outil à zéro » sont venus avec la retouche 50b.1 (plus bas),
  avec des textes plus courts, qui tiennent le budget de la règle 8 de la
  charte sur « Fichiers ».

Ce que devient chaque chose du panneau « Réel et calage » de « Période » :

| Avant, dans « Période » | Dans la page « Calage » |
|---|---|
| Importer le réel (« Réel par jour ») et son « Modèle CSV » | « Ajouter des mois » : le fichier d'avant y complète ses mois ; le « Classeur vide » du classeur standard remplace le modèle |
| La correspondance (lignes, rôles, ce qu'elles couvrent, bases d'un ETP, export et import JSON) | « Rôles et services » : les groupes de rôles |
| Les rôles du relevé sans ligne | « Rôles et services », et un point de « Contrôles » |
| La comparaison par ligne et par mois | Le détail d'un groupe de rôles d'un calage gardé : « mois par mois » |
| Le nuage de points | Le détail d'un groupe |
| Les jours et les cases écartés, les écarter, les rétablir | Le détail d'un groupe : « Jours et cases écartés » (« Écarter », « Remettre ») ; les cases incohérentes, dans le panneau du mois |
| Caler (le rapport, ses candidats, son statut) | « Nouveau calage », sur les mois passés ; le détail d'un groupe dit sa formule, son statut et « Formules essayées » |
| « Garder la politique », « Oublier » | « Garder ce calage », « Supprimer ce calage », « Utilisé » |
| La politique en service, le prévu calé de la période | « Période » et la Synthèse lisent le calage utilisé |
| « Appliquer au barème » (× a) et son retour | Le détail d'un groupe du calage utilisé, à jour : « Appliquer aux temps par vol », « Annuler » ; sa ligne ne compte plus deux fois la même correction |
| Le planning rejoué, le facteur de travail, « Caler le travail » | Le détail d'un groupe : « Rejouer avec un planning », sur les mois du calage |
| Le classeur de comparaison | Le détail d'un groupe : « Exporter la comparaison » |

**Retouche 50b.1.**

- **La signature** (h) : une seule fonction dit ce que suppose un calage,
  aux règles d'import de l'unité (`signatureDuCalage`, `moteur/apprendre.js`).
  L'apprentissage, la page « Calage », « Période », « Contrôles » et
  `outils/apprendre-calage.cjs` s'en servent : un calage qui vient d'être
  gardé est « à jour » partout, même sur une unité qui a ses propres règles
  d'import ; une règle d'import changée le rend « à refaire : les règles
  d'import ont changé ».
- **La carte « Sauvegarder tout votre travail »** (i), sur « Fichiers » :
  « Dans ce navigateur : 0,52 Mo sur 5 Mo environ. » dit la place que
  l'outil prend (un seul nombre, au centième) ; « Sans les vols : ni les
  mois passés. » dit ce que laisse « Exporter sans les vols ». « Remettre
  l'outil à zéro » pose une question : ce qui sera effacé (l'unité, les
  vols chargés, les mois passés, les calages), ce qui serait perdu depuis
  la dernière sauvegarde, et trois réponses — « Tout sauvegarder, puis
  remettre à zéro » (le fichier se télécharge d'abord ; en deux temps depuis
  l'évolution 33, plus bas), « Remettre à zéro
  sans sauvegarder », « Annuler ». L'outil repart alors comme au premier
  jour ; le tiroir de la version 2 reste. Le bouton est grisé en « Lecture
  seule ».
- **L'état d'un mois passé** (j), dans « Mois passés » : une couleur par
  partie, avec son mot — « N cases écartées » a celle de « à refaire »,
  « complet » celle de « tient les seuils ».
- **Les mots** (k) : partout les mêmes — mois passés, écart moyen par
  jour, non simulé, le calcul tel quel, groupe de rôles ; un jour s'écrit
  en mots. Un nom de calage refusé dit quoi faire : « écrivez-en un », ou
  « écrivez-en un plus court ».

### Les fournisseurs se règlent commande par commande (version 1, évolution 33)

Décisions du 07/12. Sur le terrain, deux commandes d'une même compagnie, ou
d'un même service, n'ont pas forcément besoin des mêmes fournisseurs. Les
fournisseurs se règlent donc dans la fiche d'une commande, étape par étape,
pour cette commande seule ; un geste fait pareil pour toutes les commandes
d'un service, et dit combien il en a changé ; le tableau « Qui se fournit
où » est retiré.

**Où s'écrit le choix d'une commande.** Au départ, une commande se fournit
chez ceux que disent les liens de son chemin. Cocher ou décocher écrit une
exception de la commande à son chemin (décision du 2026-11-24), gardée avec
les équipes et les chemins, donc dans la sauvegarde :
`fournisseursCommandes: { "NORD/YC": { prepa: { magasin: false } } }`, dans
`ory-ateliers-v1`. Le calcul la lit là où il lit les liens d'un chemin, en
assemblant ses arguments (`moteur/journee.js`, le seul chemin de calcul de la
page et des outils) : une commande qui a des exceptions suit un chemin dérivé
du sien, nommé « chemin · commande », où le lien « fournisseur → étape » est
mis ou retiré. Les autres commandes du même chemin ne changent pas. Le moteur
(`moteur/production.js`) n'est pas modifié. Sans exception, les arguments du
calcul sont ceux d'avant, et le résultat est le même, octet pour octet.

La lecture est validée (`fournisseurs.js`, `lireCommandes`) : une commande
s'écrit « COMPAGNIE/CLASSE » ; une étape et un fournisseur sont des services
du chemin de la commande ; une exception qui ne change rien, ou qui fermerait
une boucle, n'est pas gardée ; au plus 2 000 commandes réglées, 200 étapes
par commande et 50 fournisseurs par étape.

**La fiche d'une commande.** La colonne « Se fournit chez » devient un
réglage : pour chaque étape qui n'est pas elle-même un fournisseur, une case
par fournisseur de l'unité, cochée s'il fournit cette étape pour cette
commande ; pour l'étape d'un fournisseur, « — ». Le tableau garde ses cinq
colonnes. Les rangées suivent le chemin que la commande suit vraiment : un
fournisseur qu'elle n'a plus à aucune étape n'y a plus de rangée.

| Le geste | Ce qu'il écrit, ce qu'il dit |
|---|---|
| Cocher, décocher une case | L'exception de cette commande seule. La notification : « NORD · Économie ne se fournit plus chez « Magasin » à l'étape « Montage », pour cette commande seule. », avec « Annuler ». |
| « Faire pareil pour les N autres commandes de <service> » | Un lien de la même notification. Le même choix, pour cette étape, dans chaque commande de la liste dont le chemin a ce service : le lien « fournisseur → étape » est écrit (ou retiré) dans chaque chemin où l'étape est, et les exceptions de ce fournisseur à cette étape s'effacent. Une seconde notification dit combien de commandes ont changé, avec « Annuler » ; « Aucune commande … ne change » quand toutes l'étaient déjà. |
| Une étape réglée autrement que son chemin | La rangée le dit par un mot, à côté des cases : « pas comme son chemin ». Un mot, pas une couleur d'accent. |

Chaque geste se défait (« Annuler », Ctrl+Z). « Copier d'une autre
commande » reprend aussi ses exceptions ; « Créer une compagnie comme une
autre » reprend les fournisseurs de chaque commande ; renommer une compagnie
renomme ses exceptions ; une commande, une compagnie ou une classe retirée
emporte les siennes.

**« Chemins ».** L'entrée « Fournisseurs » et le tableau « Qui se fournit
où » sont retirés ; le reste de la page ne change pas (la ligne
« Fournisseurs de ce chemin », les pastilles, l'interrupteur « Montrer les
fournisseurs sur le schéma », le schéma). Tout ce qui menait au tableau mène
à la fiche d'une commande, le clavier sur la case du fournisseur (à cette
étape, quand elle est dite) : « Régler dans la fiche d'une commande » de la
ligne d'un chemin, d'un lien de fournisseur choisi et du tableau d'une étape
« Fournisseur » ; un lien tiré depuis un fournisseur, Suppr sur un de ses
liens. La commande est celle pour qui on est venu, sinon la première qui suit
le chemin.

**Les autres pages.** La fiche d'un fournisseur (« Services et équipes »)
liste ses clients, qui se lisent, et « Régler dans la fiche d'une commande »
ouvre la fiche d'une commande qui passe par lui. Le point de « Contrôles »
d'un fournisseur sans équipe ouvre la fiche de la première commande qu'il
nomme. Un client « en partie » (une sauvegarde d'avant, où un service se
fournit chez un fournisseur dans une partie seulement de ses chemins) n'est
plus un problème : chaque commande garde ce que son chemin lui donne, et
« Contrôles » n'en fait plus de point.

**La sauvegarde.** Une sauvegarde d'avant se lit comme avant ; restaurée puis
réexportée, elle est la même, au caractère près. Une sauvegarde d'après, lue
par le code d'avant ou par la version 2, laisse tomber les exceptions : chaque
commande suit alors son chemin. Le classeur Excel de l'unité (`echanges.js`,
commun avec la version 2) ne les porte pas.

**La charte (règle 8).** Trois exceptions décidées au budget d'une page : la
grille de tous les temps ; la Synthèse, à huit colonnes ; « Contrôles », où
le bouton de chaque point ne compte pas parmi les boutons
(`tests/charte-budget-browser.cjs`).

**La remise à zéro en deux temps.** « Remettre l'outil à zéro » (retouche
50b.1) effaçait l'outil 600 ms après le début du téléchargement de
« Tout sauvegarder, puis remettre à zéro », sans savoir si le fichier était
enregistré. Le bouton plein de la question devient « Tout sauvegarder » : il
télécharge, et la question reste ouverte. Elle dit alors « Sauvegarde
téléchargée à HH:MM. Vérifiez qu'elle est bien enregistrée. », son bouton
plein devient « Remettre à zéro », et le clavier revient sur « Annuler ».
« Remettre à zéro sans sauvegarder » et « Annuler » ne changent pas ;
« Annuler » après le téléchargement ne vide rien.

Code : `fournisseurs.js` (`lireCommandes`, `seFournit`, `pasCommeSonChemin`,
`reglerCommande`, `commandesDe`, `reglerPourToutes`), `moteur/journee.js`
(`cheminsDuCalcul`), `commande-fiche.js`, `commandes-page.js`,
`chemins-page.js`, `services-page.js`, `controles-page.js`, `avis.js`,
`fichiers-page.js`, `sim.js`. Contrôlé par
`tests/fournisseurs-commandes.test.cjs` (le calcul : sans exception, le
résultat d'avant ; une commande seule change ; une sauvegarde d'avant « en
partie » ; la copie d'une compagnie ; la version 2),
`tests/fiche-fournisseurs-browser.cjs` (la fiche, les notifications, le geste
« pour toutes »), `tests/fournisseurs-browser.cjs` (une sauvegarde d'avant
restaurée puis réexportée, les liens vers la fiche),
`tests/chemins-fournisseurs-browser.cjs` (« Chemins » sans l'entrée, ses
liens vers la fiche) et `tests/fichiers-remise-browser.cjs` (la remise en
deux temps).

### Six pages tiennent le budget de la charte (version 1, évolution 34)

« Détails » (Commandes, Vols, Stocks et retours), « Programme des vols »,
« Planche retour » et « En direct » dépassaient le budget de la règle 8 de la
charte : trop de mots ou de phrases, des sections à déplier, trop de boutons
ou de colonnes. Elles le tiennent, sans dette, dans les deux thèmes, sur
l'unité fictive et sur la grande unité fictive (1 366 × 768) ; rien de ce qui
se repliait ne se perd : chaque chose a une place nouvelle. Aucun calcul ne
change ; la sauvegarde non plus.

**Le « ? » d'une page.** Ce qui s'explique sort de la page, derrière un
bouton « ? » de l'en-tête, dans un panneau à côté (règle 7) : la page reste
visible ; Échap et « Fermer » le referment ; il se referme quand la page
change. Une page a son aide quand le panneau (`#page-aide`, `index.html`)
porte sa section ; un seul panneau à côté à la fois.

| La page | Ce qui se repliait ou débordait | Sa place maintenant |
|---|---|---|
| Détails › Commandes | Le menu « … » de chaque rangée (« Retirer du programme ») ; les quatre en-têtes à trier ; « Étapes de chaque commande », repliée, et son « ? » ; les commandes à l'heure, repliées | « Retirer du programme » dans la fiche de la commande, sur toute unité (retouche 45b.1), ou « Chemins › Commandes exclues et ajoutées » (la vue « Commandes retirées » depuis l'évolution 35) ; « Trier par » (marge, prête avant, prête à, commande), les exceptions toujours d'abord ; deux vues, « Liste · Étapes » ; l'aide des étapes derrière le « ? » ; une rangée annonce les commandes à l'heure. Le nom d'une commande mène à sa fiche. 7 colonnes. |
| Détails › Vols | Les vols chargés à l'heure, repliés ; la liste « Afficher » et « Tout voir » ; « Que veut dire « prêts avant » ? » ; la phrase du handling | Les trois compteurs (à l'heure, en retard, pas chargés ou sans équipe) choisissent ce que montre la liste, « en retard » d'abord s'il y en a ; « Chercher un vol » cherche dans tous ; l'explication derrière le « ? » ; la ligne du handling en chiffres. La liste d'abord, la carte du handling après, et « Le handling ↓ » y mène (retouche 45b.1). |
| Détails › Stocks et retours | « Ce qu'une équipe a fini et que la suivante ne prend que plus tard… » | Derrière le « ? ». |
| Programme des vols | « Formats reconnus » ; « Le détail jour par jour » ; « Règles d'import Winrest » ; une ligne de compte rendu de plus de 12 mots | « Formats reconnus » derrière le « ? » ; deux vues du tableau, « Par heure · Jour par jour » ; « Règles d'import » dans un panneau à côté, chaque geste un pas de « Annuler » et de ↶ ↷ ; « 3 jours, du 03/03 au 05/03 : 66 vols, 22 par jour. ». « Winrest » ne se lit plus : « l'export de l'ERP ». Le rapport d'import, une ligne et « Voir le rapport », dans un panneau à côté (retouche 45b.1). |
| Planche retour | Cinq colonnes de classes ; « La simulation ne lit pas cette planche… » ; « Classes : facultatif… » | Une colonne « Classes ramenées », une case par classe avec son étiquette (règle 15) : 6 colonnes ; une ligne d'état de moins de 12 mots (« Planche non utilisée : la simulation prend les départs de la veille. ») ; « Classes : facultatif… » derrière le « ? ». |
| En direct | « Légende », un coin à déplier sur la toile | Derrière le « ? » : la légende, la phrase sur les réglages, le moteur et la mise en scène, les gestes de la caméra. |

**« En direct » : pourquoi derrière le « ? ».** Sur une ligne, la légende
demande environ 825 px ; à 1 366 × 768, la toile en laisse environ 645 à côté
de la barre de la caméra, et la légende y était déjà repliée à l'ouverture.
L'aide prend la place de « En ce moment » et de « Disposer les zones » ;
« En ce moment › », un service choisi dans la scène ou « Disposer les zones »
la referment. « Plein écran » la garde ; à plat, la page n'a pas de « ? ». La
vue en relief ne change pas (règle 18). Cette place remplace la décision du
30/11 (la légende gardée dans le coin, la dette de « En direct »).

**« Planche retour » : une case par classe.** Une classe cochée garde le
nombre saisi ou importé, ou en écrit 1 ; décochée, elle s'efface. Le calcul ne
lit d'une classe que « ramenée ou non » (plus de 0) : le résultat ne change
pas. Chaque coche se défait (« Annuler », ↶).

**« Calage » : le détail d'un groupe.** Pendant son calcul, « Arrêter » porte
son propre attribut (`data-ca-arreter`, `calage-vue.js`), à côté du retour
que lit la page : `tests/calage-groupe-browser.cjs` ne trouve plus deux
boutons selon le moment.

**Les décisions.** Les deux lignes du 2026-11-19 sur les fournisseurs
(« Un fournisseur est une mise à disposition… », « Chemins : les fournisseurs
sortent du schéma… ») portent « (remplacée le 2026-12-07) »
(`docs/decisions.md`).

Code : `sim.js` (`ouvrirPageAide`, `groupeDesVols`, `renderVolsDuJour`,
`choisirVueDesVols`, `garderPasRegles`, `installerPanneauRegles`,
`cocherClassePlanche`), `ateliers.js`, `vols-page.js`
(`parJour`, `compteParJour`, `tableauParJour`), `import-flights-vue.js`
(`raison`), `direct-panneau.js`, `calage-vue.js`, `onglets.js`,
`index.html`, `visuel.css`, `lisible.css`, `vols-page.css`, `direct.css`. Contrôlé par
`tests/six-pages-charte-browser.cjs` (le budget des six pages, deux thèmes,
les deux unités fictives ; chaque chose à sa place nouvelle ; la dette ne
porte plus aucune des six pages ; le résultat d'une journée, celui de la base,
à l'octet près), `tests/direct-legende-browser.cjs` (la légende derrière le
« ? »), `tests/vols-page.test.cjs` (la vue jour par jour, la ligne du compte
rendu) et les tests des pages.

### Six pages : la retouche 45b.1

Quatre reprises, sur la même évolution ; aucun calcul ne change, la sauvegarde
non plus.

**Règle 8 : cinq exceptions décidées.** La phrase de la règle 8 de la charte
nomme cinq exceptions : la grille de tous les temps ; la Synthèse, à huit
colonnes ; « Contrôles », où le bouton de chaque point ne compte pas ; la vue
« Étapes » de « Détails › Commandes », une colonne par service, où le bouton
de chaque étape ne compte pas ; « Planche retour », où le ✕ de chaque ligne ne
compte pas. Les mots, les phrases et les sections à déplier de ces pages
restent au budget. La mesure (`tests/charte-budget-browser.cjs`,
`EXCEPTIONS` et `HORS_BOUTONS`, que `tests/lire-charte.cjs` reprend) lit les
deux nouvelles comme « Contrôles ». (L'évolution 35 réécrit la règle 8 : les
gestes d'une rangée ne comptent plus, ces deux exceptions et celle de
« Contrôles » disparaissent, `HORS_BOUTONS` aussi ; voir plus bas.)

**Détails › Vols : la liste d'abord.** Les compteurs, la recherche et la liste
des vols viennent en premier ; la carte du handling après eux. La page défile
dans sa zone, la fenêtre non : un seul défilement. À côté des compteurs, le
lien « Le handling ↓ » mène à la carte et y pose le clavier ; il n'est là que
s'il y a un handling. Sur l'unité chargée (handling 24 h/24, plus de quinze
lignes de plan, plus de trente vols, 1 366 × 768), la liste se voit à
l'ouverture, et le bas de la page s'atteint à la molette
(`tests/details-vols-charge-browser.cjs`).

**Retirer une commande du programme.** « Retirer du programme » (les rangées
de « Détails › Commandes » avant le prompt 45b, et « Chemins ») et le
« Retirer » de la fiche (évolution 28) étaient deux gestes : le premier sort
la commande du programme (`ateliers.js` `supprimerClasse` : plus aucune
équipe ne la prépare) ; le second ôte sa classe de la liste de sa compagnie
(`sim.js` `classeCompagnie` : ses équipes gardent sa préparation) et n'existe
qu'avec une liste. La fiche porte les deux, nommés à part, chacun avec ce
qu'il fait en moins de douze mots : « Retirer du programme », sur toute unité,
avec ou sans liste des compagnies ; « Ôter de la liste », avec une liste. Le
premier se défait (« Annuler », ↶) ; une commande retirée se remet depuis
« Chemins », comme avant. Le budget de la fiche, telle qu'elle s'ouvre, ne
change pas (`tests/commande-retirer-browser.cjs`).

**Le rapport d'import dans un panneau.** Juste après un import de l'export de
l'ERP, la page ne garde du rapport qu'une ligne de moins de douze mots
(« Rapport d'import : 30 vols gardés, 15 livraisons écartées. » ; « aucune
livraison écartée » quand rien ne l'est), suivie de « Voir le rapport ». Le
bouton ouvre le rapport dans un panneau à côté, comme « Règles d'import » :
les totaux, « Télécharger le rapport (Excel) », puis chaque liste sous son
titre, sans repli, qui se lit en défilant ; « Vols gardés par jour et par
compagnie » dit ses repas en une colonne (« BC 12, YC 124, CREW 6 »), comme
« Réserves fondues » : le panneau tient sept colonnes au plus ; le classeur
garde une colonne par classe. Un seul panneau à la fois : le « ? », « Règles
d'import » et le rapport se ferment l'un l'autre. La ligne reste aussi
longtemps que le rapport d'avant (jusqu'au prochain import, à ↶, à « Retirer
les vols » ou à « Charger des vols d'exemple ») ; le panneau se ferme quand la
page change, et le bouton le rouvre. Le budget de la page est tenu juste après
l'import (`tests/six-pages-charte-browser.cjs`, sur un export fictif qui
écarte des livraisons pour chaque raison).

Code : `sim.js` (`initZonesDesPages`, `renderFriseVols`, `allerAuHandling`,
`montrerRapportImport`, `cacherRapportImport`, `ouvrirRapportImport`,
`installerPanneauRapport`), `commande-fiche.js` (`retraits`),
`commandes-page.js` (`retirerDuProgramme`), `import-flights-vue.js`
(`ligne`, `rapportHTML`), `index.html`, `visuel.css`, `lisible.css`,
`commandes-page.css`, `import-flights.css` (ses règles mortes ôtées).
Contrôlé par `tests/details-vols-charge-browser.cjs`,
`tests/commande-retirer-browser.cjs` (nouveaux),
`tests/six-pages-charte-browser.cjs`, `tests/charte-budget-browser.cjs`,
`tests/import-flights-browser.cjs` et les tests des pages.

### Les dernières pages tiennent le budget de la charte (version 1, évolution 35)

« Services et équipes » et ses deux fiches (un service, une équipe),
« Chemins », « Réglages », « Contrôles » et « Fichiers » dépassaient encore le
budget de la règle 8. Elles le tiennent, sans dette, dans les deux thèmes, sur
l'unité fictive et sur la grande unité fictive (1 366 × 768) : la liste `pages`
de `tests/charte-dette.json` est vide. Rien de ce qui se repliait ne se perd.
Aucun calcul ne change ; la sauvegarde non plus ; le résultat d'une journée est
celui d'avant, à l'octet près.

**La règle 8 réécrite (a).** 150 mots au plus hors tableaux et listes ; une
phrase d'explication au plus, le reste derrière un « ? » ; aucune section à
déplier ; 12 boutons visibles au plus, sans compter les gestes d'une rangée de
tableau ou de liste ni les étapes d'un schéma ; 7 colonnes au plus par
tableau. Trois exceptions : la grille de tous les temps, la Synthèse (huit
colonnes), la vue « Étapes » de « Détails › Commandes ». Celles de
« Contrôles » et de « Planche retour » disparaissent : la règle générale les
couvre.

**Comment la mesure reconnaît une liste.** Une liste est une liste plate au
sens de la règle 11 : un seul cadre, des rangées. Pour
`tests/charte-budget-browser.cjs` (`mesurer`, que `tests/lire-charte.cjs`
reprend), ce sont au moins deux enfants du même genre (même balise, une classe
commune ou aucune), posés l'un sous l'autre bord à bord (2 px au plus), même
bord gauche et même largeur, un trait visible entre deux ; un seul cadre les
tient (quatre bords sur la liste ou sur un de ses trois plus proches parents,
les rangées en couvrant les quatre cinquièmes de la largeur, ou le cadre que
dessinent les rangées) ; aucune rangée n'a de titre ni ne dépasse le tiers de
la hauteur de la fenêtre ; un `details` n'en est jamais une. Une rangée seule
compte quand elle est l'unique `li` d'une liste dans un cadre, avec du texte
hors de ses boutons. Une barre de boutons n'en est jamais une : ses boutons
sont côte à côte, et une barre déclarée (`toolbar`, `tablist`, `menubar`,
`radiogroup`) n'est pas lue. Les mots et les phrases d'une liste ne comptent
pas ; les boutons de ses rangées, ceux du corps d'un tableau et les étapes
d'un dessin sont des gestes. `HORS_BOUTONS` disparaît.
`tests/charte-mesure-listes-browser.cjs` l'éprouve sur 18 écrans fabriqués.

**Ce qui se repliait, s'expliquait ou débordait (b).**

| La page | Ce qui se repliait, s'expliquait ou débordait | Sa place maintenant |
|---|---|---|
| Services et équipes | « + Ajouter un service », une section à déplier ; la tuile « Tous les temps par vol » dans la liste ; « Chaque service : ce qu'il fait, ses équipes, ce que chacune prépare, ses temps par vol. » | Un bouton en tête de la liste, qui ouvre à la place de la fiche les mêmes champs et « Créer » ; un lien en tête de page, « Tous les temps par vol : Commandes → » ; la phrase « Chaque service : ses équipes et ce qu'elles préparent. ». La liste est plate. |
| La fiche d'un service | « Ses équipes », « Ses temps par vol et ses débits » (« Son temps par vol », « Ses minutes par compagnie », « Ses durées de lavage »), « Réglages avancés », repliés ; « Effectif de ses équipes : … », replié ; « L'arrivée des retours, face à ses horaires » (la plonge) ; « n réglages ne jouent pas ici » ; les alertes longues (à la chaîne, « à cocher dans une équipe », « mettre ce service en place », liée au handling, hors de son chemin) ; les explications (« Dites quand il est ouvert… », « Il sert toutes les commandes à la fois… », « Il charge chaque vol… », « Elle lave les retours… ») | Trois onglets : « Équipes » (le tableau, « + Ajouter une équipe », « Effectif de ses équipes » sur une ligne avec sa liste de choix), « Temps par vol » (ce que portait « Ses temps par vol et ses débits »), « Réglages avancés » (« Il travaille en même temps que », les superviseurs, le rattachement, la place sur le plan) ; un onglet vide n'est pas montré. « n réglages ne jouent pas ici » : une ligne. Chaque alerte : une ligne de moins de douze mots, avec son lien. Derrière le « ? » : ce que disaient les choix de l'effectif, le détail des alertes, les explications, « L'arrivée des retours », chaque réglage qui ne joue pas et sa raison. « Chemins qui passent ici : » et ses chemins en liens. |
| La fiche d'une équipe | « Plus de réglages : certains jours, ordre, pauses, arrêts, heures propres… » et « Arrêt programmé », repliés ; « n réglages ne jouent pas ici », replié ; les « ? » de ses champs ; « Ce qu'elle prépare » : les têtes qui cochent une rangée ou une colonne ; « Dans l'ordre : » en étiquettes à cliquer, et « cliquez une commande pour voir son chemin » ; les explications et les bilans (plonge, tunnels, relais, fusion, ligne du robot, chauffeurs) | « Plus de réglages » et « Arrêt programmé » : leurs réglages sous leur titre, sans repli. « n réglages ne jouent pas ici » : une ligne. Les têtes de la grille sont des étiquettes : on coche commande par commande. « Dans l'ordre : » : une ligne de texte, les premières commandes puis « et n autres ». La phrase « Ce qu'elle prépare : cochez ses commandes. ». Derrière le « ? » : l'ordre entier, les explications, les bilans, ce que disaient ses « ? », chaque réglage qui ne joue pas et sa raison. Le chemin d'une commande se lit dans « Chemins ». |
| Chemins | « + Ajouter un chemin », replié ; « Points à regarder ici » (et « Information ») ; « Qui le suit » et « Commandes exclues et ajoutées », repliés ; la liste en groupes repliables ; « Cliquez une étape… » et « Tirez le rond… », sous le schéma ; « Chaque chemin : ses étapes, les commandes qui le suivent, et l'équipe de chacune à chaque étape. » | Un bouton, qui ouvre le nom, « Partir de » et « Créer » à la place de la fiche. Une ligne « N points à regarder sur les chemins. » et « Les voir dans Contrôles → » ; chaque point est dans « Contrôles », avec son bouton (ce qui reste de l'organisation d'avant y entre, avec son geste). Trois vues : « Schéma » (le schéma, sa barre, le tableau de l'étape choisie), « Qui le suit » (les classes, les exceptions, « Une autre commande suit ce chemin », un tableau Commande · Son chemin · Pourquoi), « Commandes retirées » (retirer, remettre, ajouter). Une liste plate, le genre d'un chemin dit sous son nom. Les deux phrases du schéma derrière le « ? ». La phrase « Chaque chemin : ses étapes et les commandes qui le suivent. ». |
| Réglages | « Ce qui est propre à une équipe (ses tunnels, ses chauffeurs, ses horaires) se règle dans la fiche de son service… Les vols et la planche retour sont dans Vols. » | Derrière le « ? ». La page garde sa phrase. |
| Contrôles | « N autres informations », replié ; « Ce qui bloque le calcul, ce qui est à corriger et ce qui se lit : chaque point mène là où il se règle. » ; « Rien de bloquant : le calcul se fait, et chaque commande a une équipe pour la préparer. » | Tous les points se lisent ; chaque colonne défile dans sa zone. La phrase « Chaque point mène là où il se règle. » ; l'ancienne derrière le « ? », avec « Rien de bloquant » et ce qu'il veut dire ; la colonne vide dit « Rien de bloquant. ». Les textes des points ne changent pas. |
| Fichiers | Les deux « ? » (« Où vivent vos données ? », « Comment se passe la restauration ? »), « Site et fichier local : deux stockages », « Les limites connues », repliés ; la carte « Ce que le calcul ne sait pas faire » ; « Tout sauvegarder ou restaurer un fichier ; et, classeur par classeur… » ; « Sauvegardez avant de fermer… » ; « Sans les vols : ni les mois passés. » ; « Ce fichier contient le plan réel de l'unité : gardez-le hors du dépôt public. » ; « Un classeur par ligne : exportez-le… Une équipe, un service ou un temps par vol se règle aussi un par un, dans L'unité › Services et équipes → » ; le tableau sous la sauvegarde | Deux vues. « Sauvegarde » : les quatre boutons, trois rangées (la dernière sauvegarde, la place prise, ce que l'outil garde dans ce navigateur), « Ce fichier contient le plan réel : ne le publiez pas. », la version servie. « Classeurs Excel » : le même tableau, « Exportez un classeur, modifiez-le dans Excel, puis réimportez-le. » ; un classeur vide est un lien. Un seul « ? » : les quatre replis, « Ce que le calcul ne sait pas faire », les phrases d'avant, la ligne d'alerte entière et le lien vers « Services et équipes ». La phrase « Sauvegardez votre travail, ou passez par Excel. ». |

**Les onglets et les vues.** La fiche d'un service a trois onglets (« Équipes »,
« Temps par vol », « Réglages avancés »), la fiche d'un chemin trois vues
(« Schéma », « Qui le suit », « Commandes retirées »), « Fichiers » deux
(« Sauvegarde », « Classeurs Excel ») ; une barre à la manière de « Liste ·
Étapes » (`fiches-aide.js`, `barre`). Le choix vaut pour la visite de la page ;
un lien venu d'ailleurs ouvre le bon : « Contrôles », la fiche d'une commande
ou « Aller à… » ouvrent l'onglet d'un service ; « Importer ou exporter :
Fichiers → » ouvre « Classeurs Excel ». Un onglet vide n'est pas montré.

**Le « ? » des fiches.** Les explications d'une fiche, le détail de ses
alertes et de ses bilans, chaque réglage qui ne joue pas et sa raison passent
derrière le « ? » de la page (`fiches-aide.js`, partagé par les fiches d'un
service, d'une équipe et d'un chemin). Un champ y garde sa valeur.

**« Ce qu'elle prépare » : commande par commande.** Les têtes de compagnie et
de classe de la grille d'une équipe sont des étiquettes : elles ne cochent plus
toute une rangée ni toute une colonne (décision du chef de projet : les chemins
se font à la main, cela sert de contrôle).

**« Chemins » et « Contrôles ».** Les points que « Chemins » montrait dans
« Points à regarder ici » sont dans « Contrôles », chacun avec son bouton
(règle 4). Ce qui reste de l'organisation d'avant (handling commande par
commande, postes de mise à disposition, service remplacé par une mise à
disposition, postes par vagues, copie d'avant la fusion) y entre, avec ses
mots et son geste, qui se fait dans « Contrôles ». Trois renvois vers une autre
page sont des liens et non des boutons : « Les voir dans Contrôles → »,
« Régler dans la fiche d'une commande → », « Importer ou exporter : Fichiers
→ ». Dans « Contrôles », tous les points se lisent ; une colonne vide le dit en
peu de mots (« Rien de bloquant. », « Rien à corriger. »).

**« Réglages » : les sections après la première.** La page tenait le budget ;
les sections qui suivaient la première gardaient les « ? » de leurs réglages,
leurs « Réglages avancés » et des phrases d'état que la maquette ne décrivait
pas, et le test les bornait à part. L'évolution 36 les met au budget
(ci-dessous) ; le test ne les borne plus.

**« Fichiers ».** « Sauvegarde » : les quatre boutons, puis trois rangées (la
dernière sauvegarde, la place prise dans le navigateur, ce que l'outil garde),
une ligne d'alerte de moins de douze mots (« Ce fichier contient le plan réel :
ne le publiez pas. »), la version servie. « Classeurs Excel » : le même
tableau ; un classeur vide est un lien, « Importer » et « Exporter » restent
des boutons de rangée. Un seul « ? » porte ce que disaient les quatre « ? » de
la page, « Site et fichier local : deux stockages », « Ce que le calcul ne sait
pas faire » et « Les limites connues ».

Code : `services-page.js`, `services-page.css`, `jouent-vue.js`,
`fiches-aide.js` (nouveau), `chemins-page.js`, `chemins-page.css`,
`ateliers.js` (`pointsAnciens`), `controles-page.js`, `controles-page.css`,
`reglages-page.js`, `fichiers-page.js` (`poserVues`, `montrerVue`,
`vueDuLieu`, `direGarde`), `fichiers-page.css`, `sim.js`
(`sourcesProblemes`, `gesteControlesSeul`, `ouvrirPageAide`, `initFichiers`),
`onglets.js`, `index.html`. Contrôlé par
`tests/dernieres-pages-charte-browser.cjs` (nouveau : chaque page, fiche,
onglet et vue au budget, deux thèmes, les deux unités fictives ; chaque chose
retrouvée ; les liens d'ailleurs ouvrent le bon onglet ; `pages` vide ; le
résultat d'une journée, celui de la base ; tout s'atteint à 1 366 × 768 sur la
grande unité), `tests/charte-mesure-listes-browser.cjs` et
`tests/fiches-aide.test.cjs` (nouveaux), `tests/charte-budget-browser.cjs`,
`tests/controles-page.test.cjs`, `tests/fichiers-page.test.cjs` et les tests
des pages.

### Les sections de « Réglages » tiennent le budget de la charte (version 1, évolution 36)

Les sections de « Réglages » qui suivent « Horaires des vols » dépassaient la
règle 8 de la charte : un « ? » à déplier par section ou par champ, des
« Réglages avancés » repliés, des phrases d'état de plus de douze mots. Les dix
sections tiennent le budget, sans écart ni borne à part, dans les deux thèmes,
sur l'unité fictive et sur la grande unité fictive (1 366 × 768), les trois
réglages qu'on allume (heures supplémentaires, renforts, ordre des lots)
cochés comme décochés, en haut comme en bas de leur zone. Rien ne se perd :
chaque chose relevée avant est à l'écran, dans sa section, ou derrière le
« ? » de la page. Aucun calcul ne change ; la sauvegarde non plus.

**Le « ? » de la page.** La phrase de la page est courte : « Une section à la
fois : choisissez-la à gauche. » ; celle d'avant, et ce qui se règle ailleurs,
passent derrière le « ? ». Ouvert, il porte d'abord l'aide de la section
choisie, sous son nom, puis celle de la page ; il suit quand on change de
section. Aucune section n'a plus son propre « ? » : un seul à l'écran.

**Dans une section.** « Réglages avancés » ne se replie plus : un titre, un
trait au-dessus, ses deux à quatre champs. Sous un champ restent son défaut
(« Défaut : 3 personnes. ») et, s'il est grisé, sa raison en moins de douze
mots. Une section garde au plus une phrase d'explication de douze mots ou
plus. Une phrase d'état plus longue garde ses premiers (ou ses derniers) mots,
« … » marque la coupe, et se lit en entier derrière le « ? » : les mots sont
ceux d'avant, coupés ou déplacés, jamais récrits.

| La section | Ce qui se dépliait ou débordait | Sa place maintenant |
|---|---|---|
| Retours des vols à la plonge | « Réglages avancés » (délai après atterrissage, sale de la veille), repliés ; la phrase du sale de la veille | À plat ; la phrase coupée, en entier derrière le « ? ». La phrase du choix « J+1 » reste : c'est la phrase d'explication de la section. |
| Matériel en boucle | « Comment la boucle du matériel fonctionne », « Pourquoi par vol ? » | Derrière le « ? ». |
| Rythme de travail | « À quoi sert le rythme ? » | Derrière le « ? ». |
| Pauses et présence | « Comment sont comptées les pauses ? » ; la phrase sous la présence | Derrière le « ? » ; la phrase coupée (« Soit 6,5 h de travail effectif… »). |
| Heures supplémentaires | Son « ? » ; la phrase d'état, éteintes comme allumées | Derrière le « ? » ; la phrase coupée. |
| Renforts | Son « ? » ; la phrase d'état, éteints, et « Cochez pour ajouter un autre service… », allumés ; une ligne repliée par service dans « Qui peut aider qui » ; « Réglages avancés » | Derrière le « ? » ; les deux phrases coupées ; chaque ligne montre ses cases ; à plat. |
| Ordre des lots | Son « ? » ; la phrase d'état, éteint | Derrière le « ? » ; la phrase coupée. |
| Repas spéciaux par cabine | Son « ? » ; la phrase d'état | Derrière le « ? » ; la phrase coupée, ses derniers mots gardés. |
| Seuils d'alerte | Le « ? » de la section et celui de chaque seuil ; « Réglages avancés » | Derrière le « ? », chacun sous son nom ; sous chaque champ, son défaut ; à plat. |

Chaque réglage s'écrit et se défait comme avant (règle 19) ; la lecture seule
verrouille comme avant.

**« Détails › Commandes » : les commandes retirées.** Elles étaient une suite
de pastilles « ↺ » au-dessus du tableau. Elles sont la liste plate de
« Chemins › Commandes retirées » : un titre « Retirées du programme », une
rangée par commande (sa compagnie, sa classe), « La remettre au programme » au
bout, qui écrit ce qu'écrivait la pastille et se défait par « Annuler ».
Longue, la liste défile dans sa zone, au plus deux cinquièmes de la hauteur, et
le tableau garde le reste. En lecture seule, la liste se lit et son geste ne se
montre plus. La page tient le budget avec cinq commandes retirées.

Code : `reglages-page.js` (`ranger`, `couper`, `aidePage`, `avance`),
`reglages-page.css`, `seuils-vue.js` (option `aide`), `sim.js`
(`AIDES_DE_PAGE`, les phrases d'état coupées), `ateliers.js`
(`champSaleVeille`, `rendreClasses`), `onglets.js`, `index.html`,
`visuel.css`, `lisible.css`, `lecture-seule.css`, `pastilles.js`. Contrôlé par
`tests/reglages-sections-browser.cjs` (nouveau : chaque chose relevée
retrouvée, un seul « ? », « Réglages avancés » à plat, tout s'atteint à la
souris, chaque geste comme à la base, la lecture seule, le résultat d'une
journée), `tests/dernieres-pages-charte-browser.cjs` (les dix sections au
budget, réglages éteints puis allumés), `tests/six-pages-charte-browser.cjs`
(cinq commandes retirées), `tests/reglages-page.test.cjs` et les tests des
pages.

### Tout réglage de « Réglages » se défait (version 1, évolution 37)

La règle 19 de la charte : « Tout réglage se défait. « Annuler » et Ctrl+Z
partout ; chaque saisie affiche une notification avec « Annuler ». » Sur
« Réglages », ce n'était pas le cas : les horaires des vols, les retours et le
matériel, les seuils d'alerte n'avaient ni notification, ni Ctrl+Z, ni ↶ ; une
case de « Qui peut aider qui » et les repas spéciaux par cabine ne se
défaisaient que par « Annuler » dans leur notification ; le rythme, une pause
et la présence se défaisaient, sans rien dire. Maintenant, chaque geste des dix
sections, et « Remettre les temps par vol d'exemple » :

- affiche une notification qui dit ce qui a changé, en moins de douze mots,
  avec « Annuler » (« Délai après atterrissage : 40 min. », « Pause 1 : 20 min,
  après 180 min de travail. », « Retard : 5 min. ») ;
- se défait par Ctrl+Z et par ↶, et se refait par ↷, tant qu'on est sur la
  page ;
- une fois défait, l'écran montre l'ancienne valeur, le calcul est celui
  d'avant, et l'état « Non sauvegardé » suit (un retour en arrière s'écrit).

Une saisie refusée (règle 21) n'entre pas dans l'historique : un ↶ juste après
défait ce qui la précédait. Plusieurs frappes dans un champ font un seul pas, à
la sortie du champ ou à la validation ; un glissé du curseur « Décaler tous les
vols », un seul pas, quand on le lâche. La lecture seule verrouille comme
avant : la page se ferme, ni Ctrl+Z ni ↶ ne changent rien.

**Quatre historiques.** ↶ et ↷ défont et refont, sur « Réglages », le dernier
geste, quel que soit l'historique qu'il a touché ; un geste fait sur une autre
page dans l'un d'eux (une équipe ajoutée dans « Services et équipes »), s'il
est le dernier, s'y défait aussi :

| Ce qui se règle | Son historique |
|---|---|
| Rythme de travail, pauses et présence, heures supplémentaires, renforts (marche, efficacités, délai, heures supplémentaires), ordre des lots, « Remettre les temps par vol d'exemple » | Les temps par vol et les règles de poste (`reglages.js`, commun avec la version 2, qui ne change pas). |
| Retours des vols à la plonge, matériel en boucle, « Qui peut aider qui », repas spéciaux par cabine | Les équipes (`ateliers.js`). |
| Horaires des vols : le décalage, « Repas prêts … avant le départ » | Nouveau (`reglages-defaire.js`) ; ils valaient le temps de la page, hors de la sauvegarde, comme avant (depuis l'évolution 38, ils se gardent : section suivante). |
| Seuils d'alerte, « Revenir aux défauts » | Nouveau (`reglages-defaire.js`) ; l'entrée gardée par le navigateur ne change pas de forme. |

`reglages.js` ne dit le rythme, une pause et la présence que par
« … enregistré(e). », une routine que les notifications taisent : la version 1
ajoute, quand le geste a fait un pas, une notification qui dit ce qui a changé
(`sim.js`, `direLeBareme` ; `reglages-defaire.js`, `direBareme`). Les phrases
de douze mots ou plus sont raccourcies (heures supplémentaires, renforts,
ordre strict, « Qui peut aider qui », « Revenir au défaut », « Matériel en
boucle », « Remettre les temps par vol d'exemple », par la règle de
vocabulaire).

**« Contrôles » : la ligne du dernier réglage.** « Dernier réglage changé à
14:32 : » suivi du texte de la dernière notification tient en moins de douze
mots : un texte plus long se coupe, « … » au bout ; le texte entier se lit
derrière le « ? » de la page, sous « Le dernier réglage changé ». Le test de la
page le vérifie avec la notification la plus longue de l'outil (un nom de
compagnie changé, ses vols suivis par une règle d'import, deux noms de
40 signes).

Aucun calcul ne change ; la sauvegarde non plus. Ce qui ne se défait pas
ailleurs dans l'outil est relevé dans le rapport du PROMPT 45e, sans être
corrigé.

Code : `reglages-defaire.js` (nouveau : `Pile`, `direBareme`,
`direHoraires`), `sim.js` (les piles `ho` et `se`, `HISTOIRES_DES_PAGES`,
`direLeBareme`, les messages raccourcis, `AIDES_DE_PAGE.controles`),
`ateliers.js` (`direMateriel`), `controles-page.js` (`direDernier`,
`couperMots`, `aideDernier`), `outils/vocabulaire-regles.cjs` et
`mots/reglages.js`, `index.html`. Contrôlé par
`tests/reglages-defaire-browser.cjs` (nouveau : chaque geste par sa
notification, par Ctrl+Z, par ↶ et ↷ ; la valeur à l'écran, la valeur gardée
et le résultat d'une journée ; les saisies refusées, les frappes, la lecture
seule, les dix sections au budget), `tests/reglages-defaire.test.cjs`
(nouveau), `tests/reglages-sections-browser.cjs`, `tests/coquille-browser.cjs`
(sur « Réglages », Annuler défait aussi le dernier geste sur les équipes),
`tests/controles-page-browser.cjs` et `tests/controles-page.test.cjs`.

### Les horaires des vols se gardent ; « Détails » se défait (version 1, évolution 38)

Deux questions du rapport du PROMPT 45e, tranchées par le chef de projet le
2026-12-10.

**Les horaires des vols entrent dans la sauvegarde.** « Décaler tous les
vols » et « Repas prêts combien de minutes avant le départ ? » (« Réglages ›
Horaires des vols ») ne valaient que le temps de la page : une actualisation
ou une restauration les remettait à leurs défauts, sans rien dire. Ils se
gardent maintenant dans une entrée à eux, `ory-horaires-vols-v1`, dans son
enveloppe, comme les seuils d'alerte et les couleurs des compagnies
(`horaires-vols.js`) :

```json
{ "schema": "ory-horaires-vols", "version": 1, "decalage": 10, "delaiChargement": 50 }
```

- Elle n'existe que si les horaires ne sont pas à leurs défauts (aucun
  décalage, repas prêts 45 min avant le départ) : un navigateur qui n'y a
  jamais touché, et son fichier de sauvegarde, restent ceux d'avant, à
  l'octet près. Revenir aux défauts, à la main ou par ↶, la retire.
- Ses noms sont ceux du calcul (`decalage`, `delaiChargement` : les options
  de `moteur/periode.js` et de `moteur/journee.js`).
- Elle est validée avant d'être lue : un décalage de −60 à +60 min, par pas
  de 5 (le pas du curseur) ; un délai de 10 à 720 min, en minutes entières
  (le champ ; 120 au plus avant l'évolution 52). Invalide dans un fichier, elle refuse la sauvegarde entière, en
  disant pourquoi ; abîmée dans le navigateur, elle se retire, les défauts
  reviennent, et une notification le dit.
- La page la lit au démarrage, avant les vols et la première journée : la
  journée, la période, le calage et les comparaisons lisent les horaires
  gardés (`CFG`, comme avant).
- Chaque geste, et chaque pas défait ou refait, l'écrit : l'état dit « Non
  sauvegardé ».
- « Tout sauvegarder » et « Exporter sans les vols » la portent ; la page de
  secours aussi. Une sauvegarde qui n'en porte pas (une sauvegarde d'avant,
  ou des horaires par défaut) remet les défauts à la restauration ; si le
  navigateur en avait, la question le dit. « Remettre l'outil à zéro » la
  retire, « Ce que l'outil garde » et la question de la remise la nomment, la
  place prise la compte.
- Le code d'avant, et la version 2, lisent une sauvegarde qui la porte sans
  erreur : ils l'ignorent, et les défauts restent.
- Les outils en ligne de commande (`outils/simuler-journee.cjs`,
  `outils/simuler-periode.cjs`, `outils/caler-periode.cjs`) ne la lisent pas :
  leurs horaires viennent de leur fichier d'options (`decalage`,
  `delaiChargement`), comme avant (`moteur/` ne change pas). Depuis
  l'évolution 41, ils la lisent (« Trois corrections », plus bas).

**« Contrôles » le dit.** Un décalage qui n'est pas nul se lit sans ouvrir
« Réglages » : une information, « Les vols sont décalés de +10 min. », dont le
bouton mène à « Réglages › Horaires des vols », le clavier sur le curseur. Il
ne compte pas parmi les points à corriger.

**Un geste fait dans « Détails » se défait.** Les quatre pages « Détails »
(« Commandes », « Vols », « Stocks et retours », « Tout le détail ») jouent
l'historique des équipes, comme « Réglages » : ↶ et Ctrl+Z défont le dernier
geste sur les équipes, ↷ et Ctrl+Maj+Z le refont, sans quitter la page. Les
gestes des pages « Lire » qui écrivent un réglage sont trois :

| Le geste | Où | Avant | Maintenant |
|---|---|---|---|
| « La remettre au programme » | « Détails › Commandes », les retirées du programme | le « Annuler » de sa notification seul | aussi ↶, Ctrl+Z, ↷ |
| « Mettre en place le handling », « Passer au handling par vol », « L'ajouter aux N chemins qui n'y passent pas » | « Détails › Vols », la carte du handling | le « Annuler » de sa notification seul | aussi ↶, Ctrl+Z, ↷ ; la carte suit |
| « Disposer les zones » | « En direct », son panneau | ↶, Ctrl+Z, ↷ tant que le panneau est ouvert (évolution 20) | inchangé |

Les autres pages « Lire » (Synthèse, En direct, Planning, Période, Comparer)
n'écrivent aucun réglage ; elles n'ont pas d'historique.

Aucun calcul ne change : à réglages égaux, la journée est celle d'avant.

Code : `horaires-vols.js` (nouveau), `sim.js` (`chargerHoraires`,
`garderHoraires`, la partie de la sauvegarde, le point de « Contrôles »,
`HISTOIRES_DES_PAGES`), `controles-page.js` (le lieu de « Réglages »),
`fichiers-page.js` (ce que l'outil garde), `secours.html`, `index.html`.
Contrôlé par `tests/horaires-vols.test.cjs` et `tests/horaires-vols-browser.cjs`
(nouveaux : changés, défaits, rechargés, sauvegardés, remis à zéro, restaurés ;
un fichier d'avant ; une entrée abîmée ; « Contrôles »),
`tests/details-defaire-browser.cjs` (nouveau), `tests/reglages-defaire-browser.cjs`,
`tests/etat-sauvegarde.test.cjs`, `tests/controles-page.test.cjs` et
`tests/fichiers-page.test.cjs`.

### La page « Période » en quatre vues (version 1, évolution 39)

La page « Période » montrait une ligne d'état, la courbe de l'unité pour une
mesure au choix et un tableau d'une colonne par service (douze sur l'unité
fictive) : il fallait chercher. Elle se lit maintenant en quatre vues.

**L'en-tête.** La phrase de la page dit la période : « Mars 2031 : 31 journées
de vols, du 01/03 au 31/03. » Dessous, l'état en peu de mots (« Simulée : 30
jours complets, 2 incomplets. ») ; à droite, le calage utilisé et ce qu'il
vaut, avec les mots et la couleur d'état de la liste des calages de la page
« Calage » (« Calage utilisé : … → tient les seuils », « … → ne tient pas les
seuils », « … → à refaire » ; RETOUCHE 51.1), « Relancer la période »,
« Exporter la période : Fichiers → » et « ? ». Puis le choix de la vue, à la manière de
« Liste · Étapes ». La vue vaut pour la visite (on revient sur la page : la
vue d'ensemble) ; en changer prend moins d'une seconde et ne recalcule rien.
L'en-tête et les vues restent en haut quand la vue défile.

| Vue | Ce qu'elle montre |
|---|---|
| Vue d'ensemble | Quatre chiffres : « Personnes par jour », « Jour le plus chargé », « Heures sup », « Commandes en retard », tous du calcul, les mêmes avec ou sans calage (RETOUCHE 51.1). Avec un calage utilisé, le premier gagne une seconde ligne, « d'après les heures réelles : N (de a à b) » (le prévu calé, arrondi comme la Synthèse), et « calage partiel » quand le calage ne relie qu'une partie des services (le compte au survol). La courbe des personnes jour par jour, la moyenne, le jour le plus chargé, les retards, les jours incomplets en creux, les week-ends ; avec un calage, une seconde ligne, le prévu calé, et sa fourchette « 8 jours sur 10 », nommées dans la légende ; sous elle, les barres des heures sup sur le même axe. « Le mois » : un calendrier, chaque jour sa teinte (sans souci, heures sup, retards, incomplet), ses personnes, un mot ; la moyenne de chaque jour de la semaine ; un jour ouvre sa journée. « Les jours à regarder » : trois jours, et pourquoi. |
| Par service | Une rangée « Unité », puis une par service, dans l'ordre des chemins : le nom (sa fiche), la petite courbe jour par jour (le jour le plus chargé marqué), la moyenne par jour, le total (pour une mesure qui n'est pas en personnes), le jour le plus chargé, les heures sup, les commandes en retard. La liste « Mesure » garde toutes les mesures d'avant ; sur plusieurs mois, le choix du mois. |
| Jour par jour | Une rangée par jour de travail : Jour, Vols, Personnes (toujours le calcul, marquées au-dessus ou en dessous de la moyenne), « D'après les heures réelles » (avec un calage, pour l'unité : le prévu calé et sa fourchette dans la même case, RETOUCHE 51.1), Heures sup, Commandes (« à l'heure », « N en retard »), « Ouvrir → ». « Montrer » (tous les jours, avec des retards, avec des heures sup) et « Service ». Un clic sur une rangée, ou Entrée, ouvre à côté le détail du jour par équipe et par compagnie, comme avant ; le tableau se resserre alors et tient à côté. |
| Avant et après calage | Trois chiffres (le calcul tel quel, avec le calage, l'écart) ; « Ce calage, jugé sur vos mois passés » : les trois critères du verdict en barres (la zone admise lue dans `moteur/apprendre.js`), « tient » ou « ne tient pas », « Voir ce calage → », « à refaire » ; la courbe du calcul tel quel (des tirets, au bleu du calcul), du résultat calé (trait plein, au jeton du prévu calé), l'écart teinté et le réel des mois passés ; un tableau par groupe de rôles, avec les mots de la page « Calage ». Sans calage utilisé : « Aucun calage utilisé. » et le lien vers « Calage » ; quand des mois passés couvrent la période, dessous, la courbe d'avant : le calcul (les personnes de l'unité) et le réel des mois passés, jour par jour, avec leur légende (RETOUCHE 51.1). |

**Rien ne se perd.** Ce que la page montrait et permettait avant (la base
34ddf9d), et où cela se lit maintenant :

| Avant | Maintenant |
|---|---|
| La ligne d'état (« Période simulée : … ; n jours complets, n incomplets. ») | L'état en peu de mots, en haut de la page ; la phrase entière, infobulle de l'étiquette de la barre « Journée de vols » |
| « Simuler la période », « Relancer la période », « Annuler » et la progression ; « Exporter la période : Fichiers → » ; la ligne du calage ; « ? » | À droite de l'en-tête, les mêmes |
| Le choix de la mesure et la note de chaque mesure (l'infobulle du choix, « ? ») | La liste « Mesure » de « Par service », toutes les mesures ; leurs notes, au même endroit (elles disent « la rangée « Unité » ») |
| La courbe de l'unité, sa bulle (souris, flèches) | Les personnes : la courbe de la vue d'ensemble ; toute autre mesure : la petite courbe de la rangée « Unité » de « Par service » ; la même bulle |
| Le prévu calé sur la courbe | La courbe de la vue d'ensemble, une seconde ligne avec sa fourchette (RETOUCHE 51.1) ; « Avant et après calage » |
| Le réel des mois passés sur la courbe | « Avant et après calage » : avec le calage utilisé ; sans calage utilisé, sous « Aucun calage utilisé. », avec le calcul (RETOUCHE 51.1) |
| Le tableau jour × service : la colonne « Unité » et chaque service, chaque jour | « Par service » : la bulle de chaque petite courbe ; les personnes d'un jour, pour l'unité ou un service : « Jour par jour » |
| Les lignes de cumul (moyenne par jour, total, par mois et sur la période, les jours complets comptés) | « Par service » : les colonnes « Moyenne par jour » et « Total », le choix du mois, la légende du tableau |
| Un jour incomplet (son badge, son infobulle) | « Jour par jour » (le badge, l'infobulle de la rangée), la vue d'ensemble (un rond creux, la case « incomplet » du calendrier), le détail du jour |
| Un clic ou Entrée sur un jour : son détail à côté, « Ouvrir sa journée de vols → » (« … dans le Planning → » pour une mesure de charge), Échap | « Jour par jour », le même panneau ; « Ouvrir → » au bout de la rangée |
| La première colonne collante, le défilement sur le côté | Plus besoin : sept colonnes au plus ; rien ne défile sur le côté |
| L'en-tête du tableau figé (correction 23 i) | L'en-tête de la page et les vues restent en haut ; celui des tableaux, juste dessous |
| L'ordre des colonnes (celui des chemins, correction 17 b) | L'ordre des rangées de « Par service » et du choix « Service » |

Tout cela est vérifié sur la base même : `tests/periode-charte-browser.cjs`
retrouve dans « Par service », valeur pour valeur, chaque case du tableau de
chaque mesure relevé à la base (`tests/lire-base.attendu.json`).

**Les couleurs.** Une couleur pour un sens, la même dans les quatre vues : le
calcul (les personnes, le calcul tel quel du calage) garde le bleu de la page,
`--ds-d1` ; le prévu calé et sa fourchette prennent `--ds-d3`, qui ne sert à
rien d'autre sur la page, le même dans la vue d'ensemble, « Jour par jour » et
« Avant et après calage », à 3 pour 1 au moins sur la carte et le fond dans les
deux thèmes (RETOUCHE 51.1) ; le jour le plus chargé, « au-dessus de la
moyenne » et ce que le calage ajoute en `--ds-d4` ; les heures sup en
`--ds-d6` ; les retards, la couleur du retard ; « sans souci », « à l'heure »
et « tient », celle de « à l'heure » ; « en dessous de la moyenne » et ce que
le calage retire, un gris de texte ; le réel des mois passés, la couleur du
texte (des carrés, un pointillé). Les jours du calendrier : trois jetons pâles, dans les deux
thèmes (`--ds-jour-sans-souci`, `--ds-jour-heures-sup`, `--ds-jour-retards`).
Les nombres restent en couleur de texte ; la couleur va à une marque à côté,
toujours avec un mot ou une forme. L'accent ne sert qu'au choix et à l'action.

**Lisible par tous.** Deux thèmes ; tout texte à 4,5 pour 1 au moins, sur une
case teintée aussi ; aucun texte sous 13 px ; tout au clavier (les vues, les
cases du calendrier, les petites courbes, les rangées) ; chaque graphique a un
nom pour un lecteur d'écran, et ses nombres se retrouvent dans « Jour par
jour » ; au survol ou au focus d'un point, d'une barre ou d'une case, une
bulle dit le jour et ses valeurs. Les heures s'écrivent comme ailleurs
(« 45 min », « 2 h 30 », « 260 h »).

**Les deux nombres de personnes (RETOUCHE 51.1).** Derrière le « ? », avec un
calage utilisé : « D'après les heures réelles » compte ce que « Personnes » ne
compte pas : pour chaque groupe de rôles du calage, la formule apprise sur les
heures réelles des mois passés, appliquée au travail calculé de ses services,
en ETP ; l'encadrement et les chauffeurs quand un groupe les relie ; les
groupes hors simulation, comme les mois passés. Il ne compte pas, lui, les
services qu'aucun groupe ne relie, ni ce que les personnes des équipes
ajoutent à leur charge en ETP. La phrase suit le code : `simuleDe`
(`moteur/reel.js` : la charge des services d'un groupe, son encadrement, ses
chauffeurs ; 0 hors simulation), `prevuDesJours` (`moteur/calage-periode.js` :
la formule de chaque groupe sur son simulé, la somme des groupes) et la mesure
« Personnes » (`moteur/periode.js` : les personnes des équipes de tous les
services, sans l'encadrement ni les chauffeurs).

Aucun calcul ne change ; la sauvegarde et le classeur de la période non plus.

Code : `periode-lecture.js`, `periode-graphiques.js`, `periode-vues.js`
(nouveaux), `periode-vue.js`, `periode.css`, `calage-page.js`
(`detailDuCalage` ; `ligneDuCalage` porte aussi le verdict et les services de
la correspondance, RETOUCHE 51.1), `sim.js` (l'adaptateur de la page : `prevu`,
`ouvrirService`, `detailDuCalage`, la phrase de la page), `visuel.css` (les
trois teintes), `lisible.css`, `index.html` ; `periode-courbe.js` retiré.
Contrôlé par `tests/periode-lecture.test.cjs`,
`tests/periode-graphiques.test.cjs`, `tests/periode-vues-browser.cjs`,
`tests/periode-services-browser.cjs`, `tests/periode-jours-browser.cjs`,
`tests/periode-avant-apres-browser.cjs`, `tests/periode-couleurs-browser.cjs`
(nouveaux), `tests/periode-calcul-d-abord-browser.cjs` et
`tests/periode-verdict-browser.cjs` (RETOUCHE 51.1), `tests/contraste.test.cjs`,
et les tests d'avant raccordés aux
vues (`periode-page`, `periode-browser`, `periode-charte`, `periode-entete`,
`periode-lisible`, `periode-calage`, `charge`, `calage-browser`,
`ordre-services`, les captures des évolutions 15 et 29).

### La vue en relief, redessinée (version 1, évolution 40)

La règle 18 de la charte change (décision du 2026-12-02, retouche 52.2) :
« La vue en relief d'« En direct » reste. Dans sa scène, les formes, les
ombres, les personnages et le mouvement peuvent changer ; le reste de la charte
s'y applique. Ce qui s'y montre sans venir du calcul est dit dans la
légende. » La scène en
avait des sols blancs, des boîtes grises, des chariots du même bleu que les
personnes au travail ; elle dit maintenant exactement les mêmes choses, mieux
dessinées : les mêmes objets, aux mêmes places, en même nombre, dans les mêmes
états, à chaque heure. La caméra, ses gestes, les étiquettes et leur pose, le
panneau, la barre du temps, « À plat », le suivi d'un vol, le contour du
goulot et la zone choisie ne changent ni de sens ni de comportement. Aucun
mouvement n'est ajouté ici : la règle 18 l'ouvre pour un prompt suivant.

| Ce qui se dessine | Aujourd'hui | Après |
|---|---|---|
| Le site | un sol gris clair | un sol chaud, sur un socle taupe de 40 cm dont on voit les deux tranches tournées vers l'œil (sous la route et l'aire aussi) |
| Le sol d'une zone | blanc | crème, un ton sous le sol du site, sur un couloir plus clair ; un liseré en dedans de son bord ; des dalles de 2 m, discrètes ; ses teintes « à surveiller » et « coince » s'en écartent au moins autant qu'avant |
| Les boîtes | sans ombre | une ombre au sol, transparente, sans flou, longue selon leur hauteur ; la lumière ne tourne pas avec la caméra ; un trait fin cerne leur dessus |
| Une table | une boîte | un plateau clair sur quatre pieds plus sombres |
| Un rayonnage | une boîte | trois niveaux marqués d'un trait, des cartons entre eux, le même motif partout |
| Une ligne robotisée | une boîte, ses plateaux qui avancent quand elle travaille | un tapis plus sombre que ses flancs ; ses plateaux, comme avant |
| Son bras | à l'accent quand son équipe travaille | un boîtier au ton de machine, un voyant allumé à la couleur du travail quand son équipe travaille, éteint sinon (règle 13) |
| Un tunnel | une boîte, son dessus éclairé quand il lave | une bande sombre le long de ses grandes faces ; son dessus, comme avant |
| Un chariot | de la couleur de sa sorte (les repas du bleu du travail) | un corps d'inox, le même pour tous, qui porte la couleur de sa compagnie : de près, une pastille carrée ; de loin, son dessus ; de près, un chariot d'équipement garde un bandeau en haut ; le retour sale, le corps entier à sa couleur |
| Une personne | un corps à la couleur de son état | le même, 1,2 fois plus grand que le décor, et une coiffe claire ; de loin, un pion |
| L'état des personnes | sa couleur seule | sa couleur et une bulle (règle 16) : « … n » au-dessus des personnes sans travail d'une équipe (d'un service, ou de la zone, dans une zone chargée), « II n » au-dessus de l'aire de pause |

**La palette** (retouche 52.2). Des neutres chauds, contrastés, rien de
délavé ; le décor en retrait, l'activité devant. Partie d'un essai que le chef
de projet a validé sur image en thème clair, elle est ajustée par la mesure :
le sol d'une zone est crème (`--ds-bordure-forte` à 52 % dans la surface), le
couloir au fond de page, le sol du site plus soutenu, le socle taupe ; les
meubles, les machines, le tapis et le bras tirent vers un bleu-gris froid,
le plateau d'une table vers un blanc bleuté. Un trait de 0,7 px, au ton du
texte à 30 %, cerne le dessus de chaque boîte, pour qu'un plateau clair ou un
chariot d'inox ne se perde pas sur le sol (pas sur un dessus coloré : il en
mangerait la couleur de loin ; pas sur le socle). Le ton de machine de l'essai
(le troisième gris du texte) tenait 4,99 pour 1 contre le sol, plus que le
corps d'une personne qui attend (4,17) : il passe au quatrième gris, à 3,12.
Le thème sombre suit la même intention, en valeurs propres : des sols sombres
et chauds, le décor en retrait. Les teintes des zones passent à 25 %
(« à surveiller ») et 26 % (« coince ») : sur le sol crème, leurs écarts
(CIEDE2000) ne baissent pas sous ceux du commit de départ (34ddf9d), dans
les deux thèmes.

**De loin**, sous 10 pixels par mètre, les détails ne se dessinent pas : une
table et un rayonnage redeviennent des boîtes ; les dalles, les coiffes, les
pastilles et les bandeaux des chariots disparaissent ; la couleur de la
compagnie d'un chariot passe sur son dessus ; les ombres restent. Le seuil
était de 14 jusqu'à la retouche 52.1 : la grande unité fictive, à 10,9 pixels
par mètre à « Tout voir », s'ouvrait sans aucun détail, comme toute unité de
sa taille ; elle s'ouvre maintenant avec. Aucun détail n'a de seuil à lui : à
10 pixels par mètre, les pieds d'une table (7 cm) et les joints des dalles
(tous les 2 m) se lisent encore.

**Un chariot porte la couleur de sa compagnie** (retouche 52.2, qui remplace
la couleur par sorte de la retouche 52.1 : le bleu des repas était celui du
travail). Son corps est d'inox, le même pour tous. De près, une pastille
carrée de 22 cm, à la couleur de sa compagnie, se pose sur chacune de ses
faces vues où elle fait au moins 3 pixels ; sur aucune, la couleur passe sur
son dessus. Dans une file serrée, où chaque chariot couvre les faces de son
voisin, le dessus porte la couleur de près aussi. Cette couleur est celle de
la pastille de la compagnie dans tout l'outil, par son rang (`pastilles.js`),
choix de l'utilisateur compris, dans les deux thèmes. La compagnie d'un lot :
celle de sa commande, pour un lot en file ; celle de ses commandes, pour un lot
en cours, si elles sont toutes de la même ; sinon celle de son vol. Un lot de
commandes de plusieurs compagnies, ou que rien ne rattache à une compagnie,
prend le ton neutre des pastilles (le troisième gris du texte) ; une compagnie
sans rang de pastille aussi. De près, un chariot d'équipement garde son
bandeau en haut, en plus de la pastille. Le retour sale ne change pas : son
corps entier à sa couleur, sans compagnie, loin de l'inox (72 en clair, 39,6
en sombre, en CIEDE2000). En thème sombre, l'inox fonce un peu pour que chaque
pastille tienne 3 pour 1 au moins contre la face la plus claire d'un chariot.
En thème clair, les pastilles sont plus foncées que l'inox (retouche 52.3) :
ses quatre faces s'éclaircissent, aussi peu qu'il le faut — leurs ombres à
37 % de celles d'une boîte (`--dv-chariot-relief`) —, pour que chacune des
douze pastilles et le ton neutre tiennent 3 pour 1 au moins contre chacune
(3,01 au plus bas, contre 1,63 avant) ; son dessus ne change pas. En thème
sombre, c'est déjà le cas sur chaque face (3,15 au plus bas) : rien ne change.

**Les personnes** se dessinent 1,2 fois plus grandes que le décor, de près
comme de loin (le pion aussi) : à la taille du décor, elles se perdaient entre
les tables et les chariots. Leur place ne change pas : leurs pieds restent au
même point, le pion vient au même zoom qu'avant, et leur léger mouvement au
travail ne change pas.

**Les bulles.** Jamais une par personne : une bulle « … » suivie du nombre de
personnes sans travail de l'équipe (celui de `direct-etat.js` à cette heure),
une par équipe ; dans une zone chargée — quand plus de trois bulles « … » s'y
poseraient —, elles se fondent en une seule par service : le signe, puis le
total des personnes sans travail de ce service dans la zone, au-dessus de leur
milieu (retouche 52.1 : sur la grande unité fictive, une zone en portait
jusqu'à 27) ; et quand plus de trois services de la zone auraient alors leur
bulle, en une seule pour la zone, avec leur total (retouche 52.2 ; les unités
fictives n'en ont pas : aucune de leurs zones n'a plus de trois services sans
travail à la fois). Une seule bulle « II » suivie du nombre de personnes
dessinées sur l'aire de pause, sans celles qui y vont ou en reviennent ; aucune
pour le travail, l'appui ou le chemin. Un petit cartouche arrondi, au fond des
étiquettes, cerné de la couleur de l'état, son texte en 13 px, ancré à 2,2 m à
l'échelle des personnes (retouche 52.3 : 2,64 m ; la bulle monte avec elles, et
la tête d'une personne debout sous elle touche son pied à partir de 74,2°
d'inclinaison, comme avant la retouche 52.2, au lieu de 65,9°). Les bulles se
posent avec les étiquettes, sans en recouvrir aucune ni sortir de la toile :
si la place manque, l'étiquette passe avant. Un vol suivi les pâlit.

**La légende**, derrière le « ? », garde ses mots, gagne les deux signes et dit
ce que porte un chariot : « … sans travail : leur nombre, par équipe, service
ou zone », « chariot : à la couleur de sa compagnie », « équipement : un
bandeau en plus », « retour sale » ; le petit chariot d'inox porte sa
pastille.

**Les couleurs.** Toutes viennent des jetons `--dv-…` de `direct.css`, faits
des jetons du visuel, dans les deux thèmes (les couleurs des compagnies : les
`--pa-…` de `visuel.css`, ceux des pastilles) ; leurs valeurs sont dans
`docs/DESIGN_SYSTEM.md`. Contre le sol d'une zone, dans les deux thèmes, le
corps d'une personne dans chaque état, le trait d'une bulle et le corps d'un
retour sale tiennent 3 pour 1 au moins (au plus bas 4,17 en thème clair,
4,94 en sombre) ; chaque meuble pèse moins qu'une personne (une table 1,1,
un rayonnage 1,65, une machine 3,12, un mur 1,43 en thème clair ; 3,34,
1,45, 3,43 et 1,18 en sombre).

**La vitesse.** Sur 300 personnes et 500 chariots, caméra qui tourne, à
1 920 px : 60 images par seconde de près comme de loin. Après la retouche
52.2, le dessin d'une image : 4,3 à 4,5 ms en moyenne de près (22 pixels par
mètre), 4 à 4,3 ms à 10,9 (le zoom de « Tout voir » de la grande unité,
détails compris), 3,1 à 3,2 ms de loin (9) ; sous 6 ms aux trois zooms. Les
ombres se bâtissent une fois par heure rejouée, dans le repère du site, et se
remplissent au sol à chaque image ; les pieds d'une table et les cartons d'une
face, d'un seul trait ; les chariots dont un voisin cache la pastille, une
fois par heure rejouée.

Aucun calcul ne change ; la sauvegarde non plus ; `moteur/`, `v2/`,
`direct-etat.js`, `direct-lire.js`, `direct-camera.js`, `direct-allees.js`,
`direct-disposer.js` et `pastilles.js` ne changent pas.

Code : `direct-dessin.js` (les détails, les ombres au sol, la bulle, le trait
du dessus, la pastille d'un chariot, la taille d'une personne),
`direct-scene.js` (`bulles`, leur pose dans `poserEtiquettes`, la compagnie
d'un chariot), `direct-vue.js` (le socle, le liseré, les dalles, les ombres,
les détails de près, la couleur d'un chariot, les bulles ; `ZOOM_DETAILS`),
`direct.css` (les jetons, la légende), `index.html` (la légende). Contrôlé
par `tests/direct-temoin.test.cjs` (`personnages`, `circulation` et le
résultat identiques à ceux du commit de départ, sur les deux unités fictives,
à dix heures), `tests/direct-bulles.test.cjs`, `tests/direct-compagnie.test.cjs`,
`tests/direct-dessin.test.cjs`, `tests/direct-jetons.test.cjs`,
`tests/direct-details-browser.cjs`, `tests/direct-couleurs-browser.cjs`,
`tests/direct-seuil-browser.cjs` (le seuil, sur la grande unité fictive),
`tests/direct-ips-browser.cjs` (de près, à 10,9 et de loin),
`tests/direct-legende-browser.cjs` (la légende, ses signes, le petit chariot)
et `tests/direct-lire-browser.cjs` (un chariot pâli se lit là où il porte sa
couleur).

### Trois corrections : une commande déclarée se retire, le handling se défait, les outils lisent les horaires (version 1, évolution 41)

Trois corrections décidées par le chef de projet le 2026-12-10 (PROMPT 45g).
Aucun calcul ne change ; le format de la sauvegarde ne change pas.

**« Retirer du programme » sur une commande déclarée à la main.** Une
commande que le programme de vols porte, un jour ou un autre
(`idsDuProgramme`), et qu'on a aussi déclarée à la main (`ajoutees`), perdait
sa déclaration sans être exclue : elle restait au calcul, sans équipe, et
n'avait pas de « La remettre au programme ». Un retrait qu'on ne pouvait pas
défaire. Maintenant :

- « Retirer du programme » l'exclut (`exclues`), déclarée ou non ; sa
  déclaration reste. Elle quitte « Détails › Commandes » et le calcul, tous
  les jours ; elle se lit dans « Retirées du programme » (« Détails ›
  Commandes », « Chemins »), avec « La remettre au programme », tous les
  jours : les jours où aucun vol ne la porte, sa déclaration l'y fait lire.
- « La remettre au programme » la ramène, déclaration comprise. Retrait et
  remise sont chacun un pas : « Annuler », ↶, Ctrl+Z, ↷.
- Une commande que sa déclaration fait exister (aucun vol ne la porte) perd
  sa déclaration, comme avant ; une commande du programme non déclarée est
  exclue, comme avant. Le geste de « Chemins » suit la même règle.
- Avec la liste des compagnies, le même piège n'existe pas : la commande
  sortait déjà du calcul. « Retirer du programme » perdait sa déclaration ;
  elle la garde maintenant. « Ôter de la liste » ne change pas : ses équipes
  gardent sa préparation, sa déclaration ne la suit pas hors de la liste.
- Une unité déjà touchée par ce défaut ne se reconnaît pas sans risque :
  rien n'est réparé.

**« Mettre en place le handling » se défait en entier.** Sur une unité sans
service de handling, le geste de la carte du handling (« Détails › Vols »)
crée un service dans le plan, puis l'équipe Handling, et l'ajoute au bout de
chaque chemin. C'est un seul geste, un seul pas : « Annuler » de sa
notification, ↶ et Ctrl+Z défont tout, le service compris ; ↷ refait tout. La
notification le dit, en moins de 12 mots : « Service et équipe Handling
créés, ajoutés à 2 chemins. » Sur une unité qui a déjà son service, rien ne
change.

**Les outils lisent les horaires de la sauvegarde.** Pour chacune des deux
valeurs (le décalage de tous les vols, le délai de chargement) : celle
d'`options.json` si elle y est ; sinon celle de la sauvegarde
(`ory-horaires-vols-v1`) ; sinon le défaut. Une entrée invalide est refusée,
avec le message de la page. La règle tient en un endroit,
`horairesDeLaSauvegarde` (`moteur/journee.js`, à côté de la lecture de la
sauvegarde), et vaut pour `outils/simuler-journee.cjs`,
`outils/simuler-periode.cjs`, `outils/caler-periode.cjs` (`--travail`) et
`outils/apprendre-calage.cjs` : un calage appris par l'outil sur une
sauvegarde aux horaires réglés a la signature de celui de la page. Chaque
outil dit sur la sortie d'erreur les deux valeurs jouées et d'où vient
chacune. La page ne change pas. Sans l'entrée, la sortie des outils est
celle d'avant (`docs/BANC_ESSAI.md`, « Les options »).

Code : `ateliers.js` (`supprimerClasse`, `retirees`, `brancherHandling`),
`sim.js` (le plan parmi les historiques de ↶ et ↷, la carte du handling),
`moteur/journee.js` (`horairesDeLaSauvegarde`), les quatre outils,
`index.html`. Contrôlé par `tests/retirer-declaree-browser.cjs`,
`tests/handling-defaire-browser.cjs`, `tests/horaires-outils.test.cjs` et
`tests/horaires-outils-browser.cjs` (nouveaux).

### La chaîne manuelle (version 1, évolution 42)

Un nouveau genre d'équipe, demandé par le chef de projet le 2026-11-23 et
précisé le 2026-12-10 (PROMPT 54) : un tapis, des personnes placées le long,
qui posent chacune leurs articles. Trois règles (`docs/decisions.md`) :

1. **Elle avance au temps par vol**, comme une équipe qui prépare : son
   travail est celui du barème, chaque personne en plus la fait aller plus
   vite. Aucun débit, aucun coefficient.
2. **Un minimum pour tourner**, obligatoire, saisi par l'utilisateur : sous ce
   nombre de personnes, elle ne démarre pas ; dès qu'elle a du travail, son
   effectif calculé est au moins ce minimum. (Évolution 45, plus bas : 1 au
   moins, et ses renforts présents comptent dans le minimum.)
3. **Des postes de travail, au plus** (facultatifs) : son effectif calculé et
   ses renforts s'y arrêtent. Vide : pas de limite.

Les règles 2 et 3 sont celles du robot : mêmes mots, mêmes refus, même avis
quand le maximum est sous le minimum. Une chaîne est donc une équipe qui
prépare, avec les deux bornes du robot.

**Dans la sauvegarde** (décision du maître d'œuvre, 2026-12-10). Une chaîne
garde `type: 'manuel'` et porte une marque, `tapis: true`, avec son minimum
(`personnesMin`, sans défaut) et ses postes de travail (`personnesMax`). Les
modules communs avec la version 2 (les chemins, le récapitulatif des temps,
le classeur) ne reconnaissent une équipe qui prépare que par ce type : ils la
lisent ainsi sans changer. La marque ne se montre jamais : partout où le
genre d'une équipe s'écrit dans la page et dans le classeur des équipes, il
se lit « Chaîne manuelle ». Le code d'avant (la base, la version 2) lit une
sauvegarde qui porte une chaîne sans erreur : sa validation ne garde ni la
marque ni le minimum (la version 2, pas non plus les postes de travail), la
chaîne y est une équipe qui prépare ; réenregistrée par lui, elle le reste.

**Le calcul** (`moteur/production.js`, pour les seules chaînes ; sans chaîne,
le résultat d'avant, octet pour octet) :

- Partout où le calcul traite une équipe qui prépare (ses commandes, son
  temps par vol, l'étape d'avant faite à la chaîne, ses pauses, l'ordre de
  ses commandes, l'aide reçue ou donnée), la chaîne est traitée de même. Au
  minimum de 1, sans postes de travail, sa journée est celle de la même
  équipe sans la marque, octet pour octet.
- Calculée, son effectif va de son minimum (dès qu'elle a du travail) à ses
  postes de travail (`plafond`, comme le robot) ; des postes sous le minimum
  ne s'appliquent pas, l'avis à corriger du robot le dit.
- Un effectif saisi (ou imposé par le service) entre 1 et son minimum : elle
  ne tourne pas de la journée, ses lots ne se font pas (« impossible », sans
  fin), ses commandes ne sont pas finies, aucun renfort ne la lance (jusqu'à
  l'évolution 45, plus bas : des renforts peuvent l'y amener) ; un avis à
  corriger le dit : « Montage : 2 personnes pour un minimum de 3 : la
  chaîne ne tourne pas, ses commandes ne se font pas. » Le minimum se juge
  sur l'effectif de l'équipe, pas sur les présents à chaque instant : une
  pause ne l'arrête pas. Sans personne, l'avis de toute équipe qui prépare.
- Sans minimum saisi : un avis à corriger, comme une valeur à compléter
  (« chaîne manuelle sans minimum pour tourner : saisissez-le. D'ici là,
  aucun minimum ne l'arrête. ») ; le calcul se fait, sans cette borne ; ses
  postes de travail jouent.

**La fiche d'une équipe.** Le choix du genre gagne « Chaîne manuelle », après
« Équipe qui prépare ». La choisir pose la marque, sans minimum ; la quitter
retire la marque et le minimum, et garde ce qui a un sens (les postes de
travail, l'ordre de ses lots) ; chaque geste est un pas, que « Annuler », ↶
et Ctrl+Z défont. Ses deux bornes ont les mots du robot, en tête de la fiche,
après ses personnes : « Minimum pour tourner » (vide, marqué « à saisir »
tant qu'il ne l'est pas ; obligatoire : vidé ou négatif, refusé) et « Postes
de travail » (vide : pas de limite ; sous le minimum, refusé). Leur aide, en
moins de douze mots : « Sous ce nombre de personnes, la chaîne ne tourne
pas. » ; « L'effectif calculé et les renforts s'arrêtent là ; vide : aucune
limite. » Sous son minimum, la fiche dit « à l'arrêt », comme celle du
robot. Son sous-titre dit « chaîne manuelle ».

**Contrôles.** Les deux avis sont des points « à corriger » ; celui du
minimum manquant a un bouton qui met le clavier sur le champ.

**Le classeur des équipes.** Sa feuille « Équipes » écrit « chaîne manuelle »
dans « Type », son minimum dans « Effectif mini robot » et ses postes de
travail dans « Postes de travail » ; le Lisez-moi dit ce genre. Le module
commun l'écrit et le relit comme une équipe qui prépare ; `chaine-manuelle.js`
(propre à la version 1) écrit et relit son genre et son minimum autour de lui.
Exporté puis relu, il rend la même équipe ; une chaîne sans minimum relue
reste à saisir. Le code d'avant refuse un classeur qui porte une chaîne
(« type inconnu »). Les feuilles de résultats (« Charge », la feuille
« Équipes » de la période) écrivent le genre du résultat du calcul, qui ne
connaît la chaîne que comme une équipe qui prépare : « manuel ».

Ce qui ne change pas : le dessin de la chaîne dans « En direct » (un autre
prompt), le format des autres entrées de la sauvegarde, `v2/` et les
jumeaux.

Code : `moteur/production.js` (`chaineManuelle`, `minimumDeLaChaine`, la
boucle de l'effectif calculé, `travailDuLot`, les renforts), `avis.js`,
`ateliers.js` (`valider`, `typer`, la fiche, le classeur), `chaine-manuelle.js`
(nouveau), `services-page.js`, `controles-page.js`, `visuel.css`,
`index.html`. Contrôlé par `tests/chaine-manuelle.test.cjs`,
`tests/chaine-manuelle-classeur.test.cjs`,
`tests/chaine-manuelle-sauvegarde.test.cjs` et
`tests/chaine-manuelle-browser.cjs` (nouveaux).

### Les mots du métier : classeurs, « Contrôles », « Calage », notifications (version 1, évolution 43)

Décidé par le chef de projet les 7, 9 et 10 décembre (PROMPT 46a). Aucun
calcul ne change ; le format de la sauvegarde ne change pas ; `moteur/`, `v2/`
et les jumeaux non plus : un mot qui vient d'eux se corrige là où il s'affiche
ou s'écrit (`vols-mots.js`, `mots-moteur.js`).

**(a) Les classeurs écrivent les mots du métier.** Le programme des vols
(Excel, modèle CSV, CSV daté, celui de l'outil d'import) s'écrit avec « Date »,
« Vol », « Compagnie », « Avion », « Départ ou retour » (« départ »,
« retour »), « Heure de départ », « Heure d'arrivée », « Business »,
« Premium », « Économie », « Équipage », « Repas spéciaux », « Repas spéciaux
Business »… ; la feuille « Heures » des mois passés, avec une majuscule en
tête. Les anciens en-têtes et les anciennes valeurs (`vol_id`, `sens`, `DEP`,
`RET`…) se lisent toujours, sans avertissement, sans tenir compte de la casse,
des accents ni des espaces en trop ; un CSV se lit en UTF-8, sinon en
Windows-1252. `heure_eta` reste tel quel (décision du 11/12 : son mot est une
question). À l'écran, « Programme des vols » et le rapport de l'import disent
des mots du métier ; le nom d'une colonne du fichier de l'utilisateur reste
le sien, entre guillemets. « Jeu de démonstration » devient « Vols
d'exemple ». Code : `vols-mots.js` (nouveau), `vols-page.js`,
`import-flights-vue.js`, `echanges-import-flights.js`, `mois-appris.js`,
`outils/importer-flights.cjs`.

**(b) « Contrôles » : le constat à l'écran, le conseil derrière « ? ».** Un
point dit son constat en une phrase de moins de douze mots, sans conseil
(« 3 étapes de chemin n'ont aucune équipe. »). Un point par constat : les avis
de même sorte et de même niveau, qui ne diffèrent que par leur objet, font un
seul point, compté ; seul, son objet est nommé. Son « ? » ouvre un panneau à
côté de la page (règle 7) : le constat, le niveau, le conseil (ce qu'il faut
faire, et pourquoi), et la liste de ses objets, chacun avec son lien, ses
gestes et « C'est voulu ». Un panneau à la fois, le « ? » de la page compris ;
Échap le ferme et rend le clavier au « ? ». Le bouton d'un point mène là où il
se règle ; groupé, au premier objet, les autres par la liste du panneau. Un
point ne compte que ses objets qui ne sont pas voulus. La pastille du menu
compte les points montrés de « Bloquant » et « À corriger » ; les onglets et
les autres pages gardent leurs nombres. Les trois colonnes, les niveaux et
leur ordre ne changent pas ; aucun avis ne disparaît : chacun est dans un
point. « Repas prêts N min avant le départ, au lieu de 45. » est une
information, avec un bouton vers le champ de « Réglages › Horaires des vols ».
Code : `controles-constats.js` (nouveau), `controles-page.js`,
`controles-page.css`, `avis.js`, `horaires-vols.js`, `sim.js`, `index.html`.

**(c) « Calage » : calculer, pas apprendre.** « Nouveau calage » devient
« Calculer un calage », le titre de son panneau aussi ; après « Arrêter »,
« Recommencer » ; « Calcule sur … », « Calculé sur N jours … » ; la barre de
progression, « Le calcul du calage », prend le jeton de l'état « au travail »
(`--ds-travail`, règle 16) ; « mois passés » dans les messages ; un mois sans
vols ou sans heures « n'entre pas dans le calcul ». Le nuage d'un groupe dit
« la semaine du 03/03 » (son lundi) et « le mois d'octobre ». Les messages du
moteur qui disaient « appris » sont réécrits à l'affichage (`mots-moteur.js`).
La barre de progression de « Période » n'est pas touchée. Code :
`calage-page.js`, `calage-page.css`, `calage-nuage.js`, `calage-vue.js`,
`calages-gardes.js`, `mois-appris.js`, `mots-moteur.js`, `sim.js`.

**(d) Les notifications.** « Mettre en place le handling » dit une phrase juste
dans chaque cas, en moins de douze mots (« Équipe Handling créée, ajoutée à 2
chemins. » ; « Le handling est déjà sur chaque chemin. ») ; le retrait d'une
commande dit « ZEN · Économie retirée du programme. » ; « Annuler », ↶ et
Ctrl+Z le défont toujours. Les autres notifications de douze mots ou plus sont
relevées au rapport, sans changer. Code : `sim.js` (`phraseDuHandling`),
`ateliers.js` (`supprimerClasse`).

Contrôlé par `tests/vols-mots.test.cjs`, `tests/controles-constats.test.cjs`
(nouveaux), `tests/controles-page-browser.cjs`,
`tests/calage-page-browser.cjs`, `tests/calage-sorties.test.cjs`,
`tests/vocabulaire.test.cjs`, `tests/handling-defaire-browser.cjs`,
`tests/commande-retirer-browser.cjs`, et les tests qui lisaient les anciens
mots.

### La page « Période » après l'usage (version 1, évolution 44)

Cinq retouches de la page « Période » (évolution 39), après l'avoir utilisée.
Aucun calcul ne change ; la sauvegarde et le classeur de la période non plus.

**(a) La barre « Journée de vols » quitte « Période ».** La page lit tout le
programme daté, pas un jour : elle ne porte plus la barre (`onglets.js`,
`jour: false` ; `avecJour` lit ce drapeau dans le bloc « Lire »). Les autres
pages qui la portaient la portent encore ; le jour choisi reste choisi en
passant par « Période ». Ce que la barre y disait de la période se lit dans
l'en-tête de la page :

| La barre, sur « Période » | Maintenant |
|---|---|
| « période non simulée » (la phrase entière : « Période de N jours : pas encore simulée. ») | L'en-tête : « Pas encore simulée. » et « Simuler la période » |
| « période simulée » (« Période simulée : N journées de vols ; n jours complets, n incomplets. ») | La phrase de la page (« Mars 2031 : 31 journées de vols, du 01/03 au 31/03. ») et l'en-tête : « Simulée : n jours complets, n incomplets. » |
| « période à relancer » (« À relancer : un réglage ou les vols ont changé depuis le calcul. ») | L'en-tête : « À relancer : un réglage ou les vols ont changé. » et « Relancer la période » |
| « simulation en cours, 12 sur 30 » | L'en-tête : la progression et « Annuler » |
| « période non simulée » après une erreur (« Période non simulée : … ») | L'en-tête : la même phrase |
| La journée affichée et son sale de la veille (« Cette journée part du sale laissé la veille dans la période (N u). ») | Elle parle du jour choisi : l'infobulle de la barre, sur les pages qui le montrent |
| Le choix du jour (‹, la liste, ›) | Les autres pages de « Lire », « Programme », « Retours », « Contrôles » ; les liens de « Période » vers une journée |

Les liens de « Période » vers une journée (un jour du calendrier, « Ouvrir la
journée → », « Ouvrir → », « Ouvrir sa journée de vols → », « Ouvrir sa
journée dans le Planning → ») mènent au jour, la barre le montrant.

**(b) Un mot pour une chose : les nombres du calage en ETP.** Tout nombre tiré
du calage s'écrit en ETP dans la page ; ceux du calcul restent en personnes.
Le simulé des groupes du calage s'appelle « aux temps par vol », le mot de la
page « Calage » (« Aux temps par vol (ETP) », « travail aux temps par vol ») ;
« le calcul tel quel » ne dit plus que le calcul sans calage.

| Où | Avant | Maintenant |
|---|---|---|
| L'en-tête, sans calage | « Aucun calage : le calcul tel quel → » | Le même |
| Vue d'ensemble, seconde ligne du premier chiffre | « d'après les heures réelles : 3 (de 3 à 5), calage partiel » | « d'après les heures réelles : 3 ETP (3 à 5), calage partiel » (11 mots, l'unité comprise) |
| Vue d'ensemble, légende, nom et bulle de la courbe | « d'après les heures réelles », « 3 (fourchette 3 à 5) » | « d'après les heures réelles (ETP) », « 3 ETP (fourchette 3 à 5) » |
| « Jour par jour », la colonne du prévu calé | « D'après les heures réelles » | « D'après les heures réelles (ETP) » |
| « Avant et après calage », le premier chiffre | « Calcul tel quel », en personnes | « Aux temps par vol », en ETP |
| Les deux autres chiffres | En personnes ; « +x % du calcul tel quel » | En ETP ; « +x % par rapport aux temps par vol » |
| La courbe : titre, légende, nom, bulle | « Avant et après, jour par jour » ; « calcul tel quel » ; « calcul tel quel 3,2 · avec le calage 3,5 · réel 3,4 » | « Avant et après, jour par jour, en ETP » ; « aux temps par vol » ; « aux temps par vol 3,2 ETP · avec le calage 3,5 ETP · réel 3,4 ETP » |
| Les groupes | « Avant → après », « Écart » | « Avant → après (ETP) », « Écart (ETP) » |
| Les groupes, « Ce que fait le calage » | Les mots de la page « Calage » (« le calcul tel quel », « le calcul, réduit de 8 % ») | Les mêmes (choix du chef de projet, 2026-12-11) |
| Sans calage, la courbe du calcul et du réel | « réel des mois passés », « réel 3,4 » | « réel des mois passés (ETP) », « réel 3,4 ETP » |

Sans calage, cette courbe garde un seul axe pour les personnes du calcul et le
réel des mois passés. Le « ? » dit pourquoi elles ne se rejoignent pas, en une
phrase écrite d'après `moteur/reel.js` (`comparer` : le réel de l'unité est la
somme de toutes les lignes de la correspondance, hors simulation comprise) :
« Le réel des mois passés, en ETP, compte aussi l'encadrement, les chauffeurs
et les rôles hors simulation, que « Personnes » ne compte pas ; une part de
l'écart entre les deux courbes vient de là. »

**(c) Un état, une couleur : les verdicts.** « tient » et « ne tient pas », dans
les critères de « Ce calage, jugé sur vos mois passés », prennent la couleur
d'état de la liste des calages de la page « Calage » (`.ca-etat` : `ok`,
`non`), dans les deux thèmes, comme le verdict de l'en-tête ; « à refaire »
l'avait déjà. La marque (✓, ✗) reste ; le repère des barres et les marques
gardent leurs couleurs.

**(d) « calage partiel » dit ce qui manque.** Au survol de la seconde ligne :
« Le calage couvre 2 services sur 10 ; aucun de ses groupes ne relie
Légumerie, Prépa, Dotation et 5 autres. » (trois au plus, dans l'ordre des chemins,
puis « et N autres »). Le bloc « Les deux nombres de personnes » du « ? » les
nomme aussi (« … les services qu'aucun groupe ne relie (ici : …) … »).

**(e) Le détail d'un jour, en six colonnes.** « Par équipe » avait dix
colonnes et se coupait à droite. Le service devient un groupe de rangées (son
nom sur toute la largeur, `th scope="rowgroup"`), comme dans « Commandes » ;
« Besoin exact » et « Charge (ETP) » quittent ce tableau (ils se lisent dans
la feuille « Équipes » du classeur de la période, et dans la liste « Mesure »
de « Par service ») ; « Lots en retard » et « Retard max » tiennent dans une
case, « Retard » (« 2 lots, jusqu'à 1 h 10 » ; « — » sans retard). Restent :
Équipe, Vols du, Personnes, Homme-heures, Heures sup, Retard. « Par
compagnie » prend la même forme. Les deux tableaux tiennent dans le panneau,
sans défiler sur le côté, à 1 366 px, sur la grande unité fictive aussi.

**(h) La barre de progression, au jeton du travail.** Demandé par le chef de
projet le 11/12, après le rapport. Pendant la simulation, la barre de
progression de l'en-tête (`.pj-etat progress`, `.pv-etat progress`) prenait
la couleur de l'accent, qui est pour l'action et le choix (règle 13). Elle
prend `--ds-travail`, le jeton de l'état « au travail » (règle 16), dans les
deux thèmes, comme la barre de « Calage » (évolution 43 c). Rien d'autre ne
change de couleur.

Code : `onglets.js`, `periode-vue.js`, `periode-vues.js`, `periode-lecture.js`,
`periode-graphiques.js`, `periode.css`, `index.html`. Contrôlé par
`tests/periode-barre-browser.cjs`, `tests/periode-etp-browser.cjs`,
`tests/periode-detail-browser.cjs`, `tests/periode-progression-browser.cjs`
(nouveaux), `tests/periode-verdict-browser.cjs`,
`tests/periode-lecture.test.cjs`, et les tests d'avant aux nouveaux mots
(`onglets.test`, `barre-jour`, `barre-une-ligne`, `periode-page`,
`periode-lisible`, `periode-charte`, `periode-browser`, `periode-jours`,
`periode-avant-apres`, `periode-calcul-d-abord`, `periode-graphiques.test`).

### La chaîne manuelle, suite ; « d'un bloc » ; les mots laissés par le PROMPT 46a (version 1, évolution 45)

Décidé par le chef de projet les 10 et 11 décembre (PROMPT 55). Le format de
la sauvegarde ne change pas ; `v2/` et les jumeaux non plus. Le calcul ne
change que pour les chaînes manuelles : sans elles, le résultat d'avant,
octet pour octet.

**(a) Le minimum d'une chaîne vaut 1 au moins.** La fiche refuse 0 et les
nombres négatifs, avec son message près du champ (« Minimum pour tourner : un
nombre entier de personnes, 1 ou plus. ») ; la validation du calcul
n'accepte pas un minimum sous 1. Une sauvegarde qui porte un minimum de 0 se
lit sans erreur : la chaîne est à compléter, comme sans minimum (le point
`chaine-minimum` de « Contrôles », qui nomme la valeur lue, et son bouton
vers le champ, où le 0 se montre marqué « à saisir ») ; le calcul se fait,
sans cette borne ; rien n'est écrit à la place de l'utilisateur. Un minimum
qui n'est pas un nombre entier bloque, comme celui du robot.

**(b) Les renforts comptent dans le minimum d'une chaîne** (décision du
10/12, comme pour le robot). Sous son minimum, son effectif et ses renforts
présents ensemble, elle ne tourne pas ; dès qu'ils l'atteignent, elle tourne ;
quand un renfort repart et qu'elle repasse sous le minimum, elle s'arrête de
nouveau. Une pause de sa propre équipe ne l'arrête toujours pas. Sous son
minimum, avec du travail, elle appelle des renforts comme un robot, selon
« Qui peut aider qui » ; avec des postes de travail saisis, effectif et
renforts ensemble n'en dépassent pas le nombre. Le point `chaine-arret` ne
vaut plus que pour une chaîne qui n'a jamais atteint son minimum de la
journée, renforts compris ; une chaîne qui n'a tourné qu'une part de la
journée grâce aux renforts n'a pas de point : ses arrêts se comptent dans
l'attente de sa commande, comme ceux d'un robot, et le Planning les montre
de même. L'aide du champ : « Sous ce nombre, renforts compris, la chaîne ne
tourne pas. »

**(c) « D'un bloc » : un mot pour une chose** (décision du 11/12). Deux
étapes qu'une même équipe fait ensemble se disent « d'un bloc », plus « à la
chaîne » ; « chaîne » et « chaîne manuelle » ne gardent que le sens de la
chaîne manuelle. Le champ de la fiche d'une équipe (`fusion`, valeur
inchangée) devient « Fait aussi l'étape d'avant ? », avec « Non — l'étape
d'avant a sa propre équipe » et « Oui, avec X : X + Y dans cette équipe ». La
liste des services dit « Prépa + Montage, d'un bloc » sous les deux services ;
le « ? » d'un service, ses blocs « D'un bloc » ; « Chemins », la fiche d'une
commande, « Détails › Commandes », le Planning (infobulle, légende), les
infobulles et le classeur des équipes (colonne « D'un bloc avec », l'ancienne
« À la chaîne avec » se relit) aussi. Le zoom « Toute la chaîne » du Planning
devient « Tous les jours » ; « en bout de chaîne » devient « en fin de
chemin ». Les copies de `mots/` sont réécrites par `outils/vocabulaire.cjs`.

**(d) Les mots laissés par le PROMPT 46a.** Le classeur des mois passés
s'appelle ainsi partout : son Lisez-moi, « Fichiers », le titre du bouton
« Classeur vide » de « Calage », son fichier (`classeur-mois-passes.xlsx`),
l'outil `apprendre-calage.cjs --modele` ; un classeur à l'ancien nom se lit
toujours (son titre et son nom de fichier ne comptent pas). Dans l'export de
« Période », le calage est « calculé du … au … » (règle de
`outils/vocabulaire.cjs` pour `mots/echanges.js`). La notification du geste
« Passer au handling par vol » de « Contrôles » dit la phrase de la carte du
handling (`phraseDuHandling`, désormais dans `ateliers.js`). La ligne du
2026-12-08 de `docs/decisions.md` sur « Contrôles » est précisée : chaque
objet se lit, sur la page ou dans le panneau de son point.

Code : `moteur/production.js` (`minimumDeLaChaine`, les receveurs de
renforts, `aRisque`, `finProjetee`, `tacheAvecRenforts`, l'attente d'un
renfort, `chainesArmees`), `ateliers.js`, `services-page.js`,
`chemins-page.js`, `commande-fiche.js`, `planning-vue.js`,
`controles-constats.js`, `sim.js`, `avis.js`, `classeurs-anciens.js`,
`outils/vocabulaire-regles.cjs` et `mots/`, `calage-page.js`,
`fichiers-page.js`, `mois-appris.js`, `outils/apprendre-calage.cjs`.
Contrôlé par `tests/chaine-renforts.test.cjs`, `tests/d-un-bloc.test.cjs`,
`tests/handling-phrase.test.cjs` (nouveaux), `tests/chaine-manuelle.test.cjs`,
`tests/chaine-manuelle-sauvegarde.test.cjs`,
`tests/chaine-manuelle-browser.cjs`, `tests/fusion-browser.cjs`,
`tests/classeur-apprentissage.test.cjs`, `tests/calage-sorties.test.cjs`,
`tests/handling-browser.cjs`, et les tests qui lisaient les anciens mots.

### Les mots, suite : notifications, « Période », rien de coupé, le Planning en tableau, les petits mots (version 1, évolution 46)

Décidé par le chef de projet le 14 décembre (PROMPT 46c). Aucun calcul ne
change ; le format de la sauvegarde non plus ; `v2/` et les jumeaux non plus
(leurs mots passent par `outils/vocabulaire-regles.cjs`, qui écrit `mots/`).

**(a) Une notification fait moins de 12 mots.** Elle dit ce qui vient de se
passer, avec « Annuler » ; ce qu'il reste à faire ne s'y écrit plus quand la
page le montre (la fiche ouverte, un champ « à saisir ») ; l'effet qu'on ne
voit pas reste (ce qui part avec l'objet supprimé, ce qui est gardé). Le
relevé du PROMPT 46a est refait par `outils/releve-notifications.cjs`, sur
les scripts que charge `index.html`, y compris le « rendre » des équipes
appelé d'ailleurs et un message affecté plusieurs fois avant l'appel : 81
appels de 12 mots ou plus avant, aucun après. `notifications.js`, jumeau, garde sa phrase : la version 1
charge sa copie, `mots/notifications.js`.

**(b) « Période » : la seconde ligne du premier chiffre perd sa plage.** Elle
dit « d'après les heures réelles : N ETP », et « , calage partiel » quand le
calage ne relie qu'une partie des services. « (… à …) » ne se lit plus que
pour la fourchette : la bulle d'un jour, la légende de la courbe, la colonne
de « Jour par jour ». Le reste de la page ne change pas.

**(c) Rien de coupé.** Dans la liste de « Services et équipes », la mention
« Prépa + Montage, d'un bloc » va à la ligne au lieu de finir par « d'un … »
(`services-page.css` ; `unite.css`, jumeau, ne change pas) ; son infobulle
reste. La barre « Journée de vols » va à la ligne quand elle manque de place
(le panneau d'un point de « Contrôles » ou le « ? » d'une page ouvert, à
1 366 × 768) : « La période → » passe dessous, à droite ; le choix du jour
garde sa largeur, la date entière. Avec la place, elle reste sur une ligne.

**(d) La grille du Planning est un tableau** (`role="table"`, pas `grid` : le
clavier va de barre en barre, pas de cellule en cellule). Une rangée d'en-têtes
(« Équipes », « Heures ») ; un groupe de rangées par service, son nom en
en-tête ; une rangée par équipe, son nom en en-tête de rangée, ses barres dans
une cellule. Un lecteur d'écran lit l'équipe, puis ses barres. La navigation
au clavier, le panneau d'une barre et la légende ne changent pas. La mesure de
la règle 8 (grande unité fictive) : 132 mots avant, 62 après ; avec des noms
d'équipe allongés de trois mots, 171 avant, 62 après.

**(e) Les petits mots.**
1. Le fil d'Ariane nomme le groupe du menu (« Lire › Détails », « Régler ›
   Services et équipes », « Régler › Contrôles »), plus une partie que le
   menu ne montre pas (« L'unité », « Simulation ») ; son lien mène à la
   première page du groupe (« Synthèse », « Commandes ») ; le surtitre de la
   page dit le même groupe. « Fichiers » se nomme seul. « Aller à… » dit le
   groupe à côté de chaque page ; le nom de sa partie se cherche encore.
2. La barre du haut : « vols importés le … » (et « commandes fixes seules »)
   est un lien souligné, à l'encre des liens (`--ds-lien`), dans les deux
   thèmes.
3. « Détails › Vols » : la ligne du haut (« Vols chargés à l'heure N sur M »)
   ne compte que les vols que le handling charge ; les compteurs comptent
   tous les départs de la liste, hors départs fixes, et disaient « chargés »
   dès qu'un vol avait un handling. Ils disent désormais « chargés »
   seulement quand le handling charge chaque vol compté (leur nombre à l'heure
   est alors N), sinon « prêts » ; un vol chargé est à l'heure selon le
   verdict du calcul, comme dans la ligne du haut.
4. « Calage », « Ajouter des mois » : la légende du tableau dit « Ce fichier
   apporte » pour un export de vols, « Ce classeur apporte » pour un
   classeur.
5. `visuel.css` : la règle `.pc-base input`, qui ne visait plus rien depuis
   la RETOUCHE 50b.1, est retirée.

Code : `ateliers.js`, `calage-vue.js`, `chemins-page.js`, `sim.js`,
`outils/releve-notifications.cjs`, `outils/vocabulaire-regles.cjs` et `mots/`,
`periode-vues.js`, `periode.css`, `services-page.css`, `planning-vue.js`,
`calage-page.js`, `visuel.css`. Contrôlé par
`tests/notifications-courtes.test.cjs`, `tests/rien-de-coupe-browser.cjs`,
`tests/planning-tableau-browser.cjs`, `tests/petits-mots-browser.cjs`
(nouveaux), `tests/periode-lecture.test.cjs`, et les tests qui lisaient les
anciens mots ou l'ancien fil.

### Le robot à shifts (version 1, évolution 47)

Décidé par le chef de projet le 11 décembre, sur une maquette fictive validée
le 15 (PROMPT 56) ; M31. Un **shift** est le passage d'une équipe, à son
heure (« Matin », « Après-midi », « Nuit ») : il ne se confond pas avec
« Postes de travail », qui compte les places autour de la ligne.

**(a) Une équipe Robot, ses shifts.** Chaque shift a son heure d'arrivée
(« Arrive à »), son jour (« Le » : J-1 ou J) et ses personnes (« calculé »,
ou un nombre saisi) ; il reste la durée de présence de l'équipe. Les shifts
se rangent par heure d'arrivée ; six au plus. Une équipe d'un seul shift est
l'équipe d'avant, champ par champ. La sauvegarde garde le premier shift dans
les champs de l'équipe (`ory-ateliers-v1` ne change pas) et les suivants dans
une entrée nouvelle, `ory-shifts-v1` (`shifts.js`), qui n'existe que si une
équipe a des shifts : une sauvegarde d'avant se lit sans changement ; le code
d'avant lit d'une sauvegarde d'après chaque équipe telle que ses champs la
disent, son premier shift, et ne garde pas l'entrée qu'il ne connaît pas.
La forme ne nomme rien du robot : la plonge pourra la prendre.

**(b) La ligne prend le travail à la suite** (`moteur/production.js`, la
ligne à shifts). Une seule grille « Ce qu'il prépare » : la ligne prend les
commandes de l'équipe dans l'ordre de ses lots (en ordre souple, la première
prête), vol par vol, dans l'ordre des départs, comme l'avance du relais ; un
vol ne commence que si sa commande est prête et son matériel là. Chaque shift
est une équipe du calcul (le premier est l'équipe, les suivants
« <équipe>-s2 »…), et une seule ligne les tient. Le shift qui arrive, avec
son minimum, prend la ligne au premier vol fini ; un vol entamé se finit
toujours, par le shift qui l'a commencé. **La ligne continue à la
passation** : le shift qui part prend sa grande pause (la plus longue de son
régime de pauses) à cette heure-là, au lieu de son heure habituelle, et ne la
prend pas avant ; ses autres pauses ne changent pas. Une pause qui tombe
pendant que la ligne tourne, sans autre shift pour la tenir, l'arrête. Les
personnes d'un shift calculé se comptent sur le travail qu'il a fait autour
de la ligne, entre le minimum et les postes de travail (M28), une fois qu'il
ne la tient plus : aucun aller-retour entre le calcul de l'effectif et la
ligne. Les heures sup sont celles du shift qui finit un vol après sa
présence : il ne commence pas un vol qu'il ne finirait pas. Une commande est
une ligne du journal, avec ses parts (quel shift a fait quels vols). Un shift
ne reçoit pas de renfort : sa ligne passe d'un shift à l'autre.

**(c) Le temps libre aide les autres services.** Une personne d'un shift est
libre quand la ligne n'a pas besoin d'elle : pendant le recouvrement, une
fois sa pause de passation prise, et après la ligne finie, jusqu'à la fin de
sa présence ; ses pauses restent des pauses ; l'attente d'un amont, d'une
ligne ou d'un matériel n'est pas du temps libre. Libre, elle aide selon
« Qui peut aider qui », avec l'efficacité et le délai des renforts, dès
qu'une équipe aidée a du travail : d'abord les équipes en retard, puis celles
qui ont du travail. Une équipe aidée calculée se calcule sur son travail
moins l'aide prévue pendant sa présence (personnes-heures × efficacité),
jamais sous 1 ni sous son minimum ; un effectif saisi ne change pas. L'aide
prévue vient d'un premier passage de la journée, sans la compter ; la
journée se joue une seconde fois, avec ces effectifs et l'aide réellement
donnée ; il n'y en a pas de troisième : une aide plus tardive que prévu se lit
dans le résultat (retard, heures sup). Sans renforts permis, ou sans équipe à
shifts, un seul passage : la journée d'avant.

**(d) Ce que montrent les pages.** La fiche du Robot (`fiche-robot.js`) :
« Ses shifts » (Shift · Arrive à · Le · Personnes · Ce jour-là), « + Ajouter
un shift », un shift qui se nomme, se retire et se défait ; une seule grille
« Ce qu'il prépare » ; « Ligne finie : ses personnes vont aider … » et
« Qui peut aider qui : Réglages → ». Le Planning : un rang par shift
(« Robot · matin »), la pause hachurée, l'aide donnée, « ligne finie
HH:MM » ; une équipe aidée, « 5 pers. (6 sans le robot) » et « + 6 du
robot ». Partout dans le Planning, l'arrêt d'une ligne sous son minimum coupe
sa barre comme une pause (« Arrêtée de 10:30 à 10:57 : 3 personnes pour un
minimum de 4 ») ; la bande « attend l'amont » ne sert qu'à l'amont ; le
panneau d'une barre aidée nomme ses renforts ; un nom d'équipe trop long va à
la ligne. La Synthèse : le robot shift par shift, l'heure où sa ligne finit,
« 5 (6 sans le robot) » et l'aide reçue, le total aussi sans l'aide, dans
ses huit colonnes. « Période » et « En direct » lisent l'aide comme un
renfort. Avec deux robots ou plus, « sans l'aide ».

**(e) Réunir deux équipes de robot en une, par « Contrôles »**
(`robots-reunir.js`). Deux équipes de robot ou plus sur la même ligne (même
service, même jour de travail, hors « ligne propre ») donnent un point
d'information, « Robot : 2 équipes sur une ligne, réunissables en une à
shifts. », et le geste « Réunir en une équipe ». Réunies, elles deviennent
les shifts d'une équipe, par heure d'arrivée, avec leurs personnes (calculé
reste calculé, un nombre saisi reste saisi) ; ses commandes sont la réunion
des leurs, celles de la première d'abord ; son nom, celui de la première sans
son mot de shift ; elle garde l'identifiant et les réglages de la première.
Des débits, minimums ou postes de travail différents : le point le dit, sans
bouton (« Réglez-les pareil d'abord ») ; de même un jour avant la veille ou
plus de six shifts. Une règle ⚡ d'une autre équipe qui nommait une équipe
d'avant nomme la nouvelle ; ce que la première ne garde pas (les jours,
l'ordre des lots, la présence, les pauses, les arrêts de la ligne d'une
autre ; sa propre règle ⚡ si elle nommait une équipe réunie) se dit dans le
point, avant le geste. « Annuler » et Ctrl+Z rendent les équipes d'avant,
champ par champ ; rien ne se réunit tout seul. La signature du calage compte
les shifts : un calage en place est « à refaire » après la réunion.

**Retouche 56.1 (16 décembre), vue sur une unité plus chargée que les
unités fictives.** (a) Le nom par défaut d'un shift suit son heure d'arrivée
seule : de 04:00 à 11:59 « Matin », de 12:00 à 19:59 « Après-midi », sinon
« Nuit » ; la veille n'est pas la nuit (deux équipes la veille, à 06:00 et à
13:30, réunies : « Matin » et « Après-midi ») ; la réunion garde le mot de
shift du nom d'une équipe s'il en a un. (b) « Ses shifts » tient dans sa
carte à 1 366 × 768, sans défilement de côté, et rien n'y est coupé : les
choix « Personnes » ont la même largeur ; celui de la première rangée dit
« comme le service », « calculé », « saisi », la phrase entière de chaque
choix (« Comme le service (calculé s'il a des temps par vol) ») dans son
infobulle et dans l'aide du champ ; un nombre de personnes tient sur trois
chiffres ; le nom d'un shift prend la largeur de son texte ; « Ce jour-là »
va à la ligne entre ses morceaux (« N pers. · », « ligne de J-1 06:00 à J-1
13:20 »), jamais au milieu d'une heure. (c) La légende du Planning va à la
ligne entre ses entrées : elle ne défile plus, chaque mot se lit. (d) Les
personnes d'un shift du robot n'aident pas pendant qu'elles attendent leur
amont : elles restent prêtes à reprendre la ligne (`decisions.md`, la ligne
du 2026-11-23) ; le point de « Contrôles » garde « sur une ligne » ; « Plus
de réglages » garde tout ce qu'il portait.

**Ce qui ne change pas.** Une unité sans robot à shifts a le résultat
d'avant, à l'octet, y compris deux équipes de robot non réunies (leur
relais, M27). Le débit, le minimum, les postes de travail, les renforts d'une
équipe sans robot à shifts, les autres équipes. Le classeur des équipes
(`echanges.js`, jumeau de la version 2) porte le premier shift d'une équipe
Robot ; les suivants restent dans la sauvegarde (`FORMATS_EXCEL.md`).

Code : `shifts.js`, `fiche-robot.js`, `robots-reunir.js` (nouveaux),
`moteur/production.js`, `moteur/journee.js`, `moteur/apprendre.js`,
`ateliers.js`, `services-page.js`, `services-page.css`, `planning-ensemble.js`,
`planning-vue.js`, `planning-vue.css`, `synthese-vue.js`, `synthese-vue.css`,
`controles-constats.js`, `sim.js`, `secours.html`, `index.html`. Contrôlé par
`tests/shifts.test.cjs`, `tests/robot-shifts.test.cjs`,
`tests/robot-shifts-aide.test.cjs`, `tests/robot-shifts-pages.test.cjs`,
`tests/robot-shifts-browser.cjs`, `tests/robots-reunir.test.cjs`,
`tests/robots-reunir-browser.cjs` (nouveaux), `tests/etat-sauvegarde.test.cjs`
et `tests/planning-ensemble-browser.cjs` ; depuis la retouche 56.1, aussi par
`tests/robot-shifts-fiche-browser.cjs`, `tests/planning-legende-browser.cjs`
(nouveaux) et `tests/robot-calcule-browser.cjs`.

### Les petits restes (version 1, évolution 48)

Décidé par le chef de projet le 17 décembre (PROMPT 57), sur les questions
des RAPPORTS 46c et 56.1. Aucun calcul ne change ; le format de la sauvegarde
non plus ; `moteur/`, `v2/` et les jumeaux non plus.

**(a) Un test qui échouait 2 fois sur 100.** La marque des prix fictifs
(`INTERDITS` de `tests/export-fictif.cjs`) trouvait « 3.77 » dans l'heure de
l'import que garde l'entrée des vols (« …:23.774Z ») : de 330 à 339 et de 770
à 779 millisecondes. Elle est ancrée (`\d\.77(?!\d)|\d\.33(?!\d)`) : un
prix ou un montant fictif s'arrête après ses deux décimales, des
millisecondes ont trois chiffres. Elle ne trouve plus aucun des 1 000
instants, et trouve encore chaque prix et chaque montant de l'export fictif,
où qu'il entre dans l'entrée.

**(b) Le nom d'un shift fait 30 caractères au plus.** Le champ n'en prend pas
plus ; un nom écrit, le premier shift comme un suivant, est ramené à 30
caractères (`shifts.js`, `NOM_MAX`). À la réunion de « Contrôles », un nom
tiré d'une équipe qui en ferait plus (le nom d'un shift qu'une sauvegarde
d'avant garde) prend le nom par défaut de son heure, comme un nom déjà pris.
Une sauvegarde garde toujours jusqu'à 40 caractères : un nom plus long d'une
sauvegarde d'avant se lit tel quel, sans erreur, et ne se raccourcit que si
l'utilisateur le change. Pour qu'un nom de 30 caractères tienne à 1 366 ×
768 sans défilement de côté, les cases de « Ses shifts » prennent 4 px de
côté au lieu de 6, et « Ce jour-là » descend à 6 em, où il va à la ligne
entre ses mots, jamais au milieu d'une heure : jusqu'à 237 px de texte, le
tableau tient ; un nom de capitales peut encore défiler, jamais coupé.

**(c) Les mots et les liens.** Le lien du fil d'Ariane (« Lire »,
« Régler ») est souligné comme tout lien (règle 13), l'encre du texte, un
trait fin, l'accent au survol, dans les deux thèmes (`visuel.css` : sa
feuille, `ds.css`, est un jumeau). « Détails › Vols » : quand le handling ne
charge qu'une partie des vols, la ligne du haut dit aussi combien ne sont
chargés par personne (« Vols chargés à l'heure 2 sur 4 ; 12 vols sans
handling ») ; quand il charge tout, rien ne s'ajoute, et la Synthèse ne
change pas. Deux refus disent quoi faire (règle 21) : une condition ⚡ sans
autre équipe dans le service, « Refusé : ajoutez d'abord une autre équipe à
ce service. » ; une présence illisible, sans champ où le dire, « Refusé :
présence en HH:MM ou en minutes, de 00:30 à 24:00. » (« ou en minutes »,
que le champ accepte, revient). Chaque phrase fait moins de 12 mots.

**(d) Les documents.** `decisions.md` : la barre « Journée de vols » tient
sur une ligne quand la place le permet, sinon « La période → » passe
dessous, à droite (ligne du 2026-11-25) ; la ligne du 2026-12-11 sur les ETP
perd sa parenthèse ; une ligne pour (b), une pour (c).

Code : `shifts.js`, `fiche-robot.js`, `robots-reunir.js`,
`services-page.css`, `visuel.css`, `synthese-vue.js`, `sim.js`,
`ateliers.js`, `index.html`, `accueil.html`. Contrôlé par
`tests/vols-enregistres.test.cjs`, `tests/shifts.test.cjs`,
`tests/robots-reunir.test.cjs`, `tests/synthese-vue.test.cjs`,
`tests/robot-shifts-fiche-browser.cjs`, `tests/petits-mots-browser.cjs` et
`tests/notifications-courtes.test.cjs`.

### La fiche d'une équipe et la fiche d'un service allégées (version 1, évolution 49)

Décidé par le chef de projet le 18 décembre (PROMPT 58), sur la maquette de
l'audit des champs qu'il a validée : les deux fiches de « Services et
équipes » s'allègent sans perdre un réglage utile. Le calcul ne change pas :
le résultat du jour et la période des deux unités fictives restent ceux de
la base, à l'octet. Une sauvegarde d'avant se lit toujours, et chaque valeur
qu'elle porte agit comme avant : le format ne change pas, aucune clé ne
disparaît ni ne change de nom. `moteur/`, `v2/` et les jumeaux ne changent
pas. La fiche du handling viendra après (PROMPT 59).

**(a) Un champ d'exception ne se montre qu'au besoin.** Dans la fiche d'une
équipe, la présence (`regime.presence`), les pauses (la case « Poste avec
pauses », `regime.actif`) et l'ordre des lots (`ordreSouple`) ne se montrent
que si l'équipe a sa propre valeur : une présence saisie, des pauses
coupées, un ordre choisi. Sinon une ligne : « Différent des Réglages pour
cette équipe : + sa présence · + ses pauses · + l'ordre de ses lots », trois
liens soulignés (règle 13), chacun ne nommant que ce qui n'est pas déjà
montré. Un lien montre le champ, à la valeur des Réglages, et ne change rien
(règle 23) ; le champ reste visible jusqu'à la fin de la visite de la fiche.
À côté d'un champ d'exception, « revenir aux Réglages » efface la valeur
propre (la clé d'avant, rien de plus) ; la notification porte « Annuler »
(règle 19). Des pauses coupées : la présence ne joue pas (le moteur
l'ignore), elle n'est ni montrée ni proposée (`fiche-equipe.js`, nouveau).

**(b) Les champs du banc d'essai.** La présence au contrat d'une équipe
(`presenceContrat`) et celle de l'encadrement d'un service
(`encadrement[service].presenceContrat`) ne se montrent que si la sauvegarde
leur donne une valeur, alors comme une exception de (a), avec « revenir aux
Réglages ». Dans « Réglages avancés », la présence de l'encadrement
(`encadrement[service].presence`) suit la même règle ; sans valeur propre,
une ligne : « Leur présence : comme les équipes · 8 h · changer », la durée
venant des Réglages ; « changer » montre le champ. Le calcul lit les clés
comme avant.

**(c) Un nombre de personnes, une ligne.** « Effectif » (la liste) et
« Personnes » deviennent une seule ligne, « Personnes » : la liste de choix
d'« Effectif » (mêmes choix, même clé, `effectif`) et, à côté, le nombre
(`personnes`) : un champ s'il est saisi (constant ou imposé), « calculé »,
du texte sans cadre, s'il est calculé (règle 14). Dans le tableau des
équipes, un nombre calculé reste dit sans son nombre (évolution 22 b), sauf
là où il s'affiche déjà (la fiche du Robot). Restent à part et ne changent
pas : « Effectif de ses équipes » (fiche du service), « Postes de travail »,
« Minimum pour tourner », « Personnes sur la journée » d'une mise à
disposition. Leur aide, derrière le « ? », dit en une phrase ce que chacun
règle : le service choisit pour ses équipes, l'équipe peut faire autrement,
« Postes de travail » est une limite.

**(d) Le lavage se règle dans la fiche du service.** « Comment se compte le
lavage ? » passe dans la fiche du service de lavage, onglet « Équipes », sur
une ligne comme « Effectif de ses équipes ». Choisir écrit la même clé
(`parVol`) dans chaque équipe de lavage du service, en un seul geste défait
par « Annuler » (`reglePlonge`, `ateliers.js`). Des équipes qui ne lavent
pas de la même façon (une sauvegarde d'avant) : la liste dit « les deux : à
choisir » ; le point de « Contrôles » reste le même, son bouton mène à cette
ligne. La fiche d'une équipe de plonge dit « Lavage : par vol · se règle
dans la fiche du service → » (seconde vue liée, règle 3).

**(e) Les mots.** Les heures propres d'une commande : « h sur la journée »
(l'aria-label ne change pas). « Emporte du matériel propre (trolleys,
porcelaine) » reste ; derrière le « ? », ce que fait le calcul : « Avant
chaque lot, l'équipe prend le matériel propre qu'il lui faut ; s'il en
manque, elle attend que la plonge en lave. » « Ce service… » se lit en
entier, son choix compris, à 1 366 × 768 et à 1 920 × 1 080 : la liste prend
la largeur de son choix le plus long et passe à la ligne faute de place.
Le champ « Repas prêts combien de minutes avant le départ ? » a ce nom pour
les lecteurs d'écran, « (en minutes) » au bout. La règle « ⚡ » propose la
compagnie qui a le plus de vols ce jour-là, au lieu d'un code écrit en dur
(`v2/ateliers.js` ne change pas).

**(f) Les documents.** `decisions.md` : une ligne par décision, (a) à (d),
et une pour les réglages du dessin d'« En direct » (« Part de surface »,
« partage la zone de », « Des rayonnages dans sa zone », « Poste de travail,
dans la vue en direct »), qui restent où ils sont, tels quels, en attendant
la vue en relief.

Code : `fiche-equipe.js` (nouveau), `services-page.js`,
`services-page.css`, `ateliers.js`, `controles-page.js`, `index.html`.
Contrôlé par `tests/fiche-equipe.test.cjs`, `tests/fiche-equipe-browser.cjs`,
`tests/lavage-service-browser.cjs`, `tests/fiches-mots-browser.cjs` et
`tests/fiches-budget-browser.cjs` (nouveaux), et par les tests d'avant qui
passent par ces champs (`tests/nav.cjs`, `services-page-browser`,
`calage-browser`, `plonge-vol-browser`, `plonge-equipes-browser`,
`jouent-browser`, `defilement-browser`, `dernieres-pages-charte-browser`).

### La fiche du handling (version 1, évolution 50)

Décidé par le chef de projet le 18 décembre (PROMPT 59), suite de l'audit
des champs : la fiche d'une équipe de handling se range en trois onglets et
aucun de ses tableaux ne passe 7 colonnes. Le calcul ne change pas : le
résultat du jour et la période des deux unités fictives restent ceux de la
base, à l'octet, le handling dans l'ordre des départs comme 24 h/24. Une
sauvegarde d'avant se lit toujours et chaque valeur agit comme avant : aucune
clé ne disparaît ni ne change de nom ; les classeurs ne changent pas.
`moteur/`, `v2/` et les jumeaux ne changent pas.

**(a) Trois onglets.** « Chargement », « Temps par compagnie », « Réglages
avancés », la barre de la fiche (`OrlyFichesAide.barre`) ; un onglet vide ne
se montre pas ; l'onglet choisi vaut pour la visite ; les trois corps sont
dans la page, deux cachés ; un lien venu d'ailleurs (un point de
« Contrôles », une recherche) ouvre l'onglet de son champ. « Chargement » :
le nom ; « Comment il charge », une liste qui remplace la case, sur la même
clé `handling24h` (« dans l'ordre des départs », « 24 h/24, en tournées ») ;
les compagnies chargées et les compagnies sans chargement ; « Camions et
chauffeurs » (camions, VL en 24 h/24, chauffeurs par camion en long et en
court courrier sur une ligne, « Leur nombre », les créneaux ; chauffeurs
calculés : « Pas de tournée avant que le vol soit prêt », la case « Selon
la préparation ») ; « Les tournées » en 24 h/24 (« Chargé avant le départ »,
« Au plus tôt, avant le départ », « D'un avion à l'autre »). « Réglages
avancés » : avions déchargés par tournée, déchargement après l'arrivée,
escale courte, la pause au plus tard après son seuil, les heures de début
des vacations sur une ligne, la zone d'attente et le poste de la vue en
direct (déplacés, mêmes mots), le service, le type, l'arrêt programmé,
« Supprimer l'équipe ». Les longues explications vont derrière le « ? »
(`fiche-handling.js`, nouveau).

**(b) « Durée d'une vacation ».** En 24 h/24, la présence de l'équipe fait
la durée de chaque vacation de chauffeurs calculée au plus juste : elle se
dit « Durée d'une vacation », en heures et minutes, dans « Camions et
chauffeurs », sur la même clé (`regime.presence`, en minutes). Sans valeur
propre, une ligne : « Durée d'une vacation : 8 h, comme les Réglages ·
changer » (la durée des Réglages ; 8 h pour l'exemple) ; les pauses : « Avec les pauses des
Réglages · changer ». Dans l'ordre des départs, « Présence » garde son nom.
Derrière le « ? », en une phrase, ce que fait un handling sans pauses
(`regime.actif === false`) : il n'a plus de fin de poste ; en 24 h/24, des
chauffeurs calculés gardent la durée et les pauses des Réglages.

**(c) « Temps par compagnie ».** En 24 h/24, deux vues de 7 colonnes, avec
un choix au-dessus : « Chargement » (Compagnie, « · N vols » sous le nom ;
Courrier, Véhicule, Aller, Charger, Retour, Trajet, calculé) et
« Déchargement et quai » (Compagnie, Escale, Échange, Décharger, Quai
départ, Quai retour, Vols / camion). Sous une compagnie chargée en VL
(« VL », « VL à partir de ») ou qui a une valeur en VL, une ligne « ↳ en
VL » : les vols par VL et « Charger en VL » dans la première vue,
« Décharger en VL » dans la seconde ; sous une compagnie dont une tournée
sert plusieurs vols, ou qui a une valeur, « ↳ par vol en plus » (le quai).
« Chauff. » part. Dans l'ordre des départs, une vue : Compagnie, Courrier,
Vols / camion, Aller, Charger, Retour, Trajet. Une phrase sous le choix :
« En minutes. Vide : le temps de toutes les compagnies. » ; la ligne de
toutes reste en tête ; les clés, les noms lus et le clavier ne changent pas
(`grilleHandling`, `champCompagnie`, `ateliers.js`).

**(d) « Vérifications au plus ».** `chauffeurs.iterationsMax` ne se montre
que si la sauvegarde lui donne une valeur, alors dans « Réglages avancés »
avec « revenir à la valeur par défaut ». La présence au contrat d'un
handling suit la règle de l'évolution 49 (b).

**(e) Rien de coupé.** Une liste de la fiche d'une équipe montre son choix en
entier, à 1 366 × 768 et à 1 920 × 1 080 : son champ prend deux cases de la
grille, ou toute la ligne (`listesEnEntier`, `fiche-equipe.js`). L'exemple
de la règle « ⚡ » cite la compagnie qui a le plus de vols ce jour-là, plus
un code écrit en dur (`v2/ateliers.js` ne change pas).

Code : `fiche-handling.js` (nouveau), `ateliers.js`, `fiche-equipe.js`,
`services-page.js`, `services-page.css`, `controles-page.js`, `index.html`.
Contrôlé par `tests/fiche-handling.test.cjs`, `tests/fiche-handling-browser.cjs`
et `tests/listes-equipe-browser.cjs` (nouveaux), `tests/fiche-equipe.test.cjs`,
`tests/condition-browser.cjs`, et par les tests d'avant qui passent par ces
champs (`tests/nav.cjs`, `handling-browser`, `handling-24h-browser`,
`handling-vagues-browser`, `handling-sans-chargement-browser`,
`chauffeurs-calcules-browser`, `direct-attente-browser`, `ajout-cie-browser`).

### Le robot à shifts, la passation après l'usage (version 1, évolution 51)

Décidé par le chef de projet le 18 décembre (PROMPT 60), après l'essai d'un
robot à deux shifts : deux règles de l'évolution 47 n'étaient pas celles du
terrain. Le calcul change, mais seulement pour une équipe Robot qui a
plusieurs shifts : sans robot à shifts, le résultat du jour et la période
restent ceux de la base, à l'octet. Le format de sauvegarde ne change pas.

**(a) Un shift ne commence pas un vol qu'il ne finirait pas dans sa
présence** (`moteur/production.js`, `unVol`, `suivantQuiLePrend`). Avant ses
heures sup, le shift qui tient la ligne ne commence pas un vol qu'il ne
finirait pas avant la fin de sa présence (arrêts de la ligne compris), si un
shift suivant peut le prendre : un rang plus grand, son minimum de
personnes, ni parti ni passé, arrivé au plus tard à la fin de cette
présence, et qui finirait ce vol dans la sienne en le commençant à son
arrivée. Il laisse alors la ligne à cet instant, comme à une passation : ses
pauses dues, sa grande pause si elle reste à prendre, puis il est libre
jusqu'à la fin de sa présence, et son temps libre aide (47 c). La ligne
attend ce shift, qui prend le vol à son arrivée : le vol peut finir plus
tard, du temps de l'attendre (décision du 21 décembre : dans l'exemple, le
Soir arrive à la fin de la présence du Matin ; le dernier vol finit à son
arrivée plus 75 minutes, une demi-heure plus tard qu'en heures sup du
Matin). Sans un tel shift (le dernier, un suivant sous son minimum, un
suivant qui arrive après, un vol plus long que sa présence), le shift finit
le vol en heures sup, comme avant ; en heures sup, la règle d'avant reste.
Ni l'ordre des commandes, ni « un vol entamé se finit par le shift qui l'a
commencé », ni les arrêts de la ligne ne changent.

**(b) Un shift calculé vient tous les jours** (`figerLeShift`). Un shift
calculé compte au moins le minimum pour tourner de son équipe, même sans
vol (avant : 0) ; le plafond (postes de travail) ne change pas. Un shift qui
n'a jamais tenu la ligne (finie avant son arrivée, ou qui ne lui est pas
revenue) est libre de son arrivée à la fin de sa présence ; son temps libre
aide selon « Qui peut aider qui », comme celui d'aujourd'hui (deux
passages). Un shift saisi garde son nombre, même sous le minimum ; la
première équipe du groupe (l'équipe elle-même) garde son effectif calculé
comme avant.

**(c) Ce que les pages en disent.** Les pages lisent le calcul, sans code
nouveau : « Ses shifts » (« Ce jour-là ») dit la ligne tenue jusqu'à
l'heure où le shift l'a laissée, le Planning « Reprise par Robot · soir à
… » et une part qui finit avant la fin de la présence, la Synthèse
« matin 3 · soir 4 ». Un shift sans vol montre son minimum et son aide,
jamais « 0 pers. » : « 3 pers. · pas sur la ligne », sa rangée du Planning
(sous « Sans lot ce jour ») avec sa bande d'aide, « matin 3 · soir 3 ».
Aucun mot ne disait que le shift qui part finit le vol entamé.

**(d) Trois restes de l'évolution 50.** Le tableau par compagnie des autres
services (`tableCompagnies`, la plonge par vol) : le texte d'attente
d'« Ajouter une compagnie » dit « son code », comme la grille du handling,
plus un code de compagnie. « Compagnies chargées » (onglet « Chargement »
du handling) prend la largeur de la fiche : la liste se lit en entier.
`docs/decisions.md` dit, dans sa ligne sur les réglages du dessin, que
« Poste de travail, dans la vue en direct » du handling est passé dans
« Réglages avancés », sans changer de mot.

Code : `moteur/production.js`, `ateliers.js`, `services-page.css`,
`index.html`. Contrôlé par `tests/robot-shifts-passation.test.cjs`,
`tests/robot-shifts-passation-browser.cjs` et
`tests/handling-compagnies-browser.cjs` (nouveaux). Aucun test de
l'évolution 47 ne change de valeur attendue.

### L'heure où les repas doivent être prêts, et un shift sans lot dans le Planning (version 1, évolution 52)

Décidé par le chef de projet le 21 décembre (PROMPT 61). « Repas prêts
combien de minutes avant le départ ? » (`delaiChargement`) donne l'échéance
d'une commande : le départ moins ce délai. Trois limites venaient de
l'usage : le délai s'arrêtait à 2 heures ; avec un handling 24 h/24, la
tournée seule fixait l'échéance des vols qu'il charge ; et une compagnie ne
pouvait pas avoir le sien.

**(a) Le délai des Réglages vaut pour tous les vols, jusqu'à 12 heures.**
La borne haute passe de 120 à 720 minutes partout où elle s'écrit : le
champ (`index.html`), son refus (`sim.js`, « Refusé : de 10 à 720 minutes
avant le départ. »), l'entrée `ory-horaires-vols-v1` (`horaires-vols.js`),
le moteur (`moteur/journee.js`, `delaiDe`), ce cahier et le banc d'essai.
La borne basse reste 10. Avec un handling 24 h/24, l'échéance d'un vol
d'une compagnie qu'il charge est la plus tôt de deux heures : celle que
demande sa tournée (`besoin24h`) et le départ moins le délai de sa
compagnie (`echeances24h`, `moteur/production.js`). Le handling garde les
heures de ses tournées : ses limites et l'échéance qu'il demande ne
changent pas. Hors handling 24 h/24, rien ne change. Un délai long donne
une échéance la nuit ou la veille (un départ à 06:00 et 300 minutes :
01:00) : le moteur compte en minutes depuis le jour J à 00:00, négatives la
veille, et une équipe de J-1 tient une telle échéance comme une autre ;
aucune hypothèse du moteur ne supposait un délai court.

Ce qui change au défaut (45 minutes) : en 24 h/24, un vol dont la tournée
demandait moins de 45 minutes voit son échéance avancer au départ moins
45 (l'escale courte d'EST du test du handling : 09:20 → 09:15 ; sur la
grande unité fictive, les quatre vols de SUD, chargés en VL, passent du
départ moins 40 au départ moins 45). Ses lots peuvent passer plus tôt
devant d'autres. Dans l'ordre des départs, le résultat est celui d'avant, à
l'octet.

**(b) Le délai d'une compagnie.** Le panneau d'une compagnie, dans
« Commandes » (`commandes-page.js`), porte le champ « Repas prêts combien
de minutes avant le départ ? ». Vide, la compagnie prend le délai des
Réglages, dit dans le champ (« comme les Réglages (45) », règle 14). De 0 à
720 minutes, en minutes entières ; 0 : les repas sont prêts au départ.
Autre chose est refusé sous le champ (« Refusé : de 0 à 720 minutes, ou
vide. »), l'ancienne valeur revient. Le geste se défait (« Annuler », ↶,
règle 19) et se garde dans la sauvegarde. Les gestes de la liste le
suivent : renommer une compagnie renomme son délai ; une compagnie faite
« comme une autre » prend le délai du modèle ; ôter une compagnie de la
liste garde son délai.

Le délai des Réglages garde son sens : il vaut pour toute compagnie qui n'a
pas le sien. Le calcul prend le délai de la compagnie partout où il prend
`delaiChargement`, par une table à côté du délai commun
(`delaisCompagnies : { compagnie: minutes }`, `delaiDeLaCompagnie` dans
`moteur/production.js`) : les classes de vols (`classesDeVols`) et les
cases par compagnie des services (`classesCategories`, « NOM/@service »),
les échéances du handling 24 h/24, la journée et la
période (`moteur/journee.js`, `argumentsDeLUnite`, que la période, le
calage et ses mois appris appellent), et le classeur de la période, dont le
Lisez-moi dit la table dans ses réglages (`outils/simuler-periode.cjs`).
Sans table, les arguments du calcul sont ceux d'avant, clé par clé.

« Réglages › Horaires des vols » dit, sous le champ, combien de compagnies
ont leur propre délai, avec un lien vers « Commandes » (règle 3) : « 2
compagnies ont leur propre délai, réglé dans Commandes. » ; à 0, la ligne
ne se montre pas. « Contrôles » garde son point d'un délai des Réglages
autre que 45 ; le délai d'une compagnie ne fait pas de point.

**La sauvegarde.** Une clé de plus, facultative, dans `ory-ateliers-v1` :
`delaisCompagnies`, absente quand aucune compagnie n'a son délai. Elle est
à côté de la liste, pas dans une entrée de la liste : l'import du classeur
des équipes refait les entrées de la liste et garde les autres clés de
l'état. Elle est validée (`compagnies.js`, `lireDelais`) : un objet, au plus
500 compagnies, un nom non vide sans « / », une valeur entière de 0 à 720,
un nom donné une seule fois ; sinon la sauvegarde est refusée, en disant
pourquoi. Une sauvegarde d'avant se lit comme avant, sans délai de
compagnie. Lue par le code d'avant, une sauvegarde d'après perd la clé, sans
erreur (`ateliers.js`, `valider`, ne garde que les clés qu'il connaît) : ses
compagnies prennent le délai des Réglages. Une entrée `ory-horaires-vols-v1`
dont le délai passe 120 est refusée par le code d'avant (la sauvegarde
entière, depuis un fichier ; dans le navigateur, l'entrée se retire et les
défauts reviennent).

**(c) Un shift sans lot reste à côté de son robot**
(`planning-ensemble.js`, `lignes` ; `planning-vue.js`). Un shift d'un robot
qui n'a pas de lot ce jour-là reste dans le groupe de son service, à sa
place, avec les autres shifts du même robot : ses personnes, sa bande
d'aide, et le mot « sans lot ce jour » sous son nom (« sans lot » dans la
vue de tous les jours), les mots du groupe « Sans lot ce jour (n) »
(règle 24). Ce groupe ne le compte plus. Si aucun shift du robot n'a de
lot ce jour-là, le robot entier reste sous « Sans lot ce jour », comme une
équipe ; les autres équipes sans lot ne changent pas de place.

Code : `moteur/production.js`, `moteur/journee.js`, `horaires-vols.js`,
`compagnies.js`, `compagnies-gestes.js`, `ateliers.js`, `sim.js`,
`commandes-page.js`, `commandes-page.css`, `reglages-page.css`,
`planning-ensemble.js`, `planning-vue.js`, `outils/simuler-periode.cjs`,
`index.html`. Contrôlé par `tests/delai-repas-prets.test.cjs`,
`tests/delai-repas-prets-browser.cjs`, `tests/delai-compagnie.test.cjs`,
`tests/delai-compagnie-browser.cjs`, `tests/planning-shift-sans-lot.test.cjs`
et `tests/planning-shift-sans-lot-browser.cjs` (nouveaux, avec l'unité
`tests/robot-deux-shifts-fictif.cjs`). Une valeur attendue change :
`tests/handling-24h.test.cjs`, l'échéance de l'escale courte d'EST (09:20 →
09:15).

### Deux restes : un seul onglet perdait ses réglages après une restauration ; le « ? » de « Fichiers » (version 1, évolution 53)

Décidé par le chef de projet le 21 décembre (PROMPT 62). Aucun calcul ne
change : le résultat du jour et la période des deux unités fictives restent
ceux de la base, à l'octet. Le format de la sauvegarde ne change pas.

**(a) Après une restauration, l'onglet qui l'a faite enregistre.** Le
constat : dans un seul onglet, sur un profil neuf, environ une fois sur
trois, le bandeau « Les données ont changé dans un autre onglet » s'affichait
juste après « Restaurer un fichier », et le premier réglage n'était pas
enregistré (« Repas prêts… » mis à 50 dans « Réglages › Horaires des
vols » : `ory-horaires-vols-v1` absente, `ory-revision` immobile, 45 au
rechargement).

La cause : le navigateur envoie un événement `storage` à chaque autre
document du même site, pour chaque écriture, quand le stockage la confirme.
Le document rechargé par la restauration n'est pas celui qui a écrit : si la
confirmation arrive après son ouverture, il reçoit l'événement des écritures
de la restauration. Le garde des onglets le prenait pour l'écriture d'un
autre onglet (`stockage.js`, `installer`, l'écouteur de `storage` :
`if (concerne(e.key)) g.signaler();`) : le bandeau, puis plus aucune écriture
permise, alors que la révision enregistrée était celle que le document avait
lue.

La correction : l'événement seul ne prouve plus rien ; il fait relire la
révision enregistrée (`entendre`). Différente de celle que l'onglet a lue :
le bandeau, comme avant. La même : rien. Une donnée changée ailleurs sans
changement de révision (un autre onglet dont le stockage est plein) attend
l'événement de la révision ; sans lui au bout d'une seconde
(`ATTENTE_REVISION`), elle avertit seule, comme avant. Avec deux onglets, une
restauration, une remise à zéro ou un réglage dans l'un montre toujours le
bandeau dans l'autre (correction 14).

« Remettre l'outil à zéro » recharge aussi la page après avoir tout effacé :
même course, même correction. Aucun import de classeur ne recharge la page ;
la page de secours rouvre l'outil après avoir tout écrit, couverte aussi. Le
détail, et ce qui rend la course visible dans un test : `docs/BANC_ESSAI.md`,
§ 11.

**(b) Le « ? » de « Fichiers » tient en 150 mots.** Il en faisait 395.
Il dit à quoi sert chacun des quatre boutons (« Tout sauvegarder »,
« Exporter sans les vols », « Restaurer un fichier », « Remettre l'outil à
zéro ») et les classeurs Excel, et garde l'avertissement : « Ce fichier
contient le plan réel de l'unité : ne le publiez pas. » Son lien vers
« Services et équipes » ne dit plus « L'unité › », une partie que le menu ne
montre plus. Ce qu'il disait de plus (où vivent les données, la restauration
et les autres onglets, le site et le fichier local, ce que le calcul ne sait
pas faire et les six limites connues) est dans `docs/TRACER_L_UNITE.md`,
section 9.

Code : `stockage.js`, `index.html`. Contrôlé par
`tests/restaurer-un-onglet-browser.cjs` (nouveau : vingt restaurations et
quatre remises à zéro, chacune dans un profil vide, avec les événements du
document d'avant rejoués dans le document rechargé ; la base échoue 15 fois
sur 20 et 3 fois sur 4, la correction jamais), `tests/plusieurs-onglets.test.cjs`
(quatre tests de plus), `tests/plusieurs-onglets-browser.cjs` (deux onglets,
inchangé), `tests/dernieres-pages-charte-browser.cjs` (le « ? » en 150 mots),
`tests/fichiers-page-browser.cjs` et `tests/menu-browser.cjs` (les limites ne
sont plus dans la page).

### Cinq défauts trompeurs (version 1, évolution 54)

Décidé par le chef de projet le 22 décembre (PROMPT 63), après un audit. Aucun
calcul ne change : le résultat du jour et la période des deux unités fictives
restent ceux de la base, à l'octet. Le format de la sauvegarde ne change pas ;
le bilan de la période gagne une clé, `commandesJamaisFinies`, seulement
quand il y a une commande jamais finie.

**(a) La molette ne change plus un nombre.** Dans Chrome, un champ numérique
qui avait le clavier tournait d'un cran à chaque cran de molette ou de pavé
tactile, le pointeur dessus, et la page ne défilait pas. Une seule règle, à un
seul endroit (`molette.js`, chargé juste après `champs.js`), vaut pour tous les
champs numériques de la version 1, ceux que les pages dessinent plus tard
compris : le temps d'un événement de la molette, le champ passe en lecture
seule, Chrome laisse défiler la page ; il revient à la saisie à l'image
suivante, et ce qui est tapé reste. Les flèches du clavier et du champ
marchent comme avant. Contrôlé par `tests/molette.test.cjs` et
`tests/molette-browser.cjs`.

**(b) Un mois passé dit les jours qui lui manquent.** Un mois du calage qui a
ses vols et ses heures pouvait manquer de jours sans que rien ne le dise ; un
jour sans vols vide pourtant aussi le travail des jours d'avant. La liste des
mois (`mois-appris.js`) dit chaque jour du calendrier sans aucun vol et sans
aucune heure ; un mois en cours (celui de la date du jour, ou plus tard) ne
compte que jusqu'à son dernier jour de vols ou d'heures. « Calage » le dit
(« 1 jour sans vols · 1 jour sans heures », à la couleur des cases écartées),
son panneau donne les dates, et « Contrôles » en fait un point « À corriger »
par mois, qui mène au panneau. Contrôlé par `tests/mois-appris.test.cjs`,
`tests/calage-page.test.cjs`, `tests/controles-constats.test.cjs` et
`tests/calage-jours-manquants-browser.cjs`.

**(c) Une commande jamais finie se voit.** Une commande qu'une équipe ne finit
pas de la journée (son poste, son matériel, ou inachevée) se comptait avec les
retards. Le calcul la dit à part (`moteur/reponses.js`, `jamaisFinies` : un
point par équipe, ses commandes, ses vols, les équipes d'après qui
l'attendent), et la période la garde par service et au total. « Période » la
dit dans son quatrième chiffre (« 5 en retard », « 3 jamais finies, sur
2 jours »), sans cinquième chiffre, et marque ses jours d'un losange vide, à
la couleur du retard, sur la courbe, dans le calendrier, « Jour par jour » et
« Par service ». La Synthèse sépare, dans « Vols chargés à l'heure », « N en
retard » et « N jamais chargés », à la couleur du pire des deux. « Contrôles »
en fait un point « À corriger » qui nomme l'équipe et la commande ; son bouton
ouvre la fiche de l'équipe ; son conseil dit quoi faire (plus de monde, une
autre équipe, ou un débit à vérifier) ; une équipe d'après qui attend la même
commande est citée dans ce point, sans le sien. Un mot pour une chose :
« jamais finie », « jamais chargé », « jamais prêt », partout. Contrôlé par
`tests/jamais-finies.test.cjs` et `tests/jamais-finies-browser.cjs`.

**(d) Les heures sup sont « indicatives ».** Partout où un total d'heures sup
est un chiffre principal (la Synthèse, « Période », « Comparer »), le mot
« indicatif » se lit à côté, dans l'encre secondaire, jamais dans une couleur
d'état ; leur « ? » dit : « Les heures sup sont indicatives : elles montrent
une équipe trop chargée pour sa présence. Elles ne montrent ni les absences ni
les imprévus. » Contrôlé par `tests/heures-sup-indicatives.test.cjs` et
`tests/heures-sup-indicatives-browser.cjs`.

**(e) Un robot dit ce que règle son débit, et ce que règlent ses temps.** Dans
le moteur, la durée de la ligne vaut plateaux ÷ débit ; les temps par vol du
service ne servent qu'au nombre de personnes, entre le minimum et les postes
de travail. L'onglet « Temps par vol » d'un service où ne travaillent que des
robots le dit (`robot-temps.js`) : une rangée par commande de ses robots (par
commande et par robot, avec le nom de l'équipe, s'il en a plusieurs), cinq
colonnes sous deux titres, « La ligne : combien de temps » (colonnes 2 à 4)
et « Autour : combien de personnes » (colonne 5) :

| Commande | Plateaux par vol | Débit, plateaux / h | Durée d'un vol | Temps par vol des personnes, en heures |
|---|---|---|---|---|
| NORD · Économie | 240 | *300* | 48 min | 2 |
| EST · Économie | 180 | *300* | 36 min | (le même champ) |

Au-dessus : « Le débit donne la durée de la ligne ; le temps par vol des
personnes donne leur nombre. » (décision du chef de projet, le 22 décembre).
« Plateaux par vol » et « Durée d'un vol » sont calculés, la moyenne des vols
de la journée chargée, « — » sans vol : une exception voulue à l'évolution
22 b. « Débit » écrit la même clé que la fiche du robot (`debits`) ; vide, il
reprend le débit du robot, en italique. Le temps écrit les temps par vol du
service, comme avant : « Une valeur par classe » (un seul champ couvre les
commandes de la classe) et la rangée « Autres compagnies » restent, pour lui
seul. Sous le tableau : « Débit vide : celui du robot (300). Personnes : de 3
à 5, réglé dans la fiche du robot → ». La fiche d'une commande et le récap
des temps disent la même chose avec les mêmes mots, pour un robot seulement :
« Débit, plateaux / h » et « le débit donne la durée de la ligne » à côté de
son débit, « Temps par vol des personnes, en heures » et « le temps par vol
des personnes donne leur nombre » à côté de son temps ; ailleurs, « temps par
vol » ne change pas. Un service qui mêle robots et équipes manuelles garde
l'onglet d'avant : ses temps par vol y sont aussi les heures de ses équipes.
Contrôlé par `tests/robot-temps.test.cjs` et `tests/robot-temps-browser.cjs`,
sur l'unité fictive de `tests/robot-temps-fictif.cjs`.

### Un résultat affiché en vert doit être vrai (version 1, évolution 55)

Décidé par le chef de projet le 22 décembre (PROMPT 64), après un essai fait
comme un débutant, sur une unité neuve. Le calcul du jour et de la période des
deux unités fictives reste celui de la base, à l'octet ; une sauvegarde d'avant
donne le même résultat qu'avant ; le format de la sauvegarde ne change pas.
`v2/` et les fichiers jumeaux ne changent pas.

**(a) Une unité neuve ne subit pas les mises à niveau des anciennes.** Une
unité neuve sans équipe d'armement, « Mettre en place le handling », puis un
rechargement : `migrerArmement` ajoutait l'armement aux chemins (des commandes
sans équipe, des vols en retard) ; le Robot faisait de même. Un état des
équipes jamais enregistré naît avec toutes ses marques de mise à niveau
(`MISES_A_NIVEAU`, dans `ateliers.js`, dont « cf-depart », nouvelle). Une
unité créée par la version d'aujourd'hui, ou sa sauvegarde, porte « sans-qr-dl »,
que toute unité reçoit à sa première ouverture depuis le 02/10, par une version
qui savait déjà faire le Robot et l'armement : `migrerRobot` et
`migrerArmement` la laissent. Une vraie sauvegarde d'avant ne la porte pas, et
garde sa mise à niveau. Contrôlé par `tests/unite-neuve-browser.cjs`.

**(b) Ouvrir l'outil n'écrit rien.** `reporterEffectifs` enregistrait l'effectif
calculé deux fois à chaque ouverture : la révision avançait sans geste, et un
second onglet figeait le premier. Pendant l'ouverture, l'enregistrement ne fait
que noter ; à la fin du démarrage, l'état s'écrit une fois, et seulement s'il
diffère de celui qui est gardé. L'effectif calculé se lit partout comme avant ;
`personnesSaisies` reste. Ne s'écrivent encore à l'ouverture que la mise à
niveau d'une sauvegarde d'avant (une fois), un effectif qui a vraiment changé,
et la naissance d'une unité neuve (point c). Le garde entre onglets ne change
pas. Contrôlé par `tests/ouvrir-sans-ecrire-browser.cjs`.

**(c) Les heures sup sont permises dans une unité neuve.** Une équipe finit le
lot qu'elle a commencé, dans la limite de 3 h de plus par personne. Une unité
neuve (aucune donnée du site à l'ouverture : premier lancement, ou remise à
zéro) naît avec « Une équipe qui n'a pas fini reste en heures
supplémentaires » coché, plafond 3 h, écrit dans `ory-modele-v1` ; « Réglages »
le montre. Une sauvegarde sans ce réglage, ou qui l'a décoché, se relit
décochée. Le moteur ne change pas. Contrôlé par
`tests/heures-sup-neuve-browser.cjs`.

**(d) Une commande jamais finie bloque, et la Synthèse ne reste pas verte.**
Dans « Contrôles », le point « jamais finie » est « Bloquant » (il remplace le
niveau « À corriger » de l'évolution 54 c). La phrase du niveau : « Le calcul
ne se fait pas, ou une commande n'est préparée par personne, ou n'est jamais
finie. » ; seul un calcul arrêté se dit « Calcul arrêté ». La case « Heures
supplémentaires » de la Synthèse dit « N commandes jamais finies », au ton du
retard, dès qu'il y en a une (le compte de « Période »). Une tâche que la fin
du poste arrête « s'arrête à la fin du poste, avant d'être finie ». Contrôlé
par `tests/heures-sup-neuve-browser.cjs`, `tests/jamais-finies.test.cjs` et
`tests/controles-constats.test.cjs`.

**(e) Un nom de compagnie avec un espace.** « EST JET », sans vol ce jour-là,
arrêtait tout le calcul (« compagnie × classe inconnue ») : `commandesSansVol`
refusait tout espace. Une commande s'écrit maintenant avec le nom tel que la
liste l'accepte, des espaces au milieu, aucun autour ; une commande vraiment
mal écrite reste refusée. Relus : `enClair` (`moteur/production.js`), l'import
des lots (`echanges.js`), la lecture de la liste (`compagnies.js`), les
initiales d'un nom (`unite.js`, `sim.js`, affichage seulement). Quand le
calcul s'est arrêté et que l'unité a des équipes, la Synthèse dit « Rien à
compter : le calcul est arrêté », et son bouton mène à « Contrôles ». Contrôlé
par `tests/compagnie-espace.test.cjs` et `tests/compagnie-espace-browser.cjs`.

**(f) Des repas du fichier ne disparaissent plus en silence.** Un vol importé
qui porte des repas d'une classe que sa compagnie n'a pas cochée donne un
point « À corriger » de « Contrôles », par compagnie : la classe, ses repas,
ses vols ; son bouton ouvre la fiche de la compagnie, où la classe se coche.
« C'est voulu » retire ces classes du programme : l'avis ne revient plus. Pas
de point pour des repas comptés ailleurs : des repas spéciaux réunis à leur
cabine par les règles d'import, une commande fixe, un vol fictif de l'import.
« Retirées du programme » ne range que ce que l'utilisateur a retiré. Sans
liste de compagnies, rien ne change. Contrôlé par
`tests/classes-non-cochees.test.cjs` et `tests/classes-non-cochees-browser.cjs`.

**(g) « Constant (saisi) » dit qu'il ne compte aucun temps.** À côté du choix,
dans la fiche d'une équipe et celle d'un service : « aucun temps compté » ;
leur aide nomme l'effectif imposé, pour essayer un nombre de personnes avec
les temps par vol. Dans la Synthèse, l'occupation d'un tel service est « — »,
pas « 0 % » : de l'affichage, les indicateurs ne changent pas. Contrôlé par
`tests/effectif-constant-browser.cjs`.

**(h) Un handling 24 h/24 n'a pas d'horaire de fin.** Sans créneaux de
chauffeurs, il n'a pas de fin d'horaire (`finHoraireDe`, `moteur/reponses.js`) :
ni dépassement, ni « horaire … », ni point « Le poste de … finit avant certains
vols » ; il coince encore s'il fait partir un vol en retard. Une ligne dont
l'équipe qui finit la dernière est un tel handling n'a pas d'horaire ; une
autre équipe qui dépasse se dit encore. Contrôlé par
`tests/handling-24h-horaire.test.cjs` et `tests/handling-24h-horaire-browser.cjs`.

**(i) Un nombre tapé est le nombre enregistré.** Dans Chrome en anglais, un
champ numérique ôtait la virgule sans rien dire : « 0,2 » enregistrait 2. Une
seule règle, à un seul endroit (`nombres.js`, chargé juste après
`molette.js`), vaut pour tous les champs numériques de la version 1, quelle
que soit la langue : la virgule et le point sont la virgule décimale, l'espace
sépare les milliers, tapés ou collés ; une saisie illisible est refusée sous
le champ, l'ancienne valeur reste. Dans un champ en heures, une flèche avance
d'une heure juste à partir des minutes que l'heure affichée représente :
71,5 min (1,192 h) ↑ donnent 131,5 min, et ↓ ramène à 71,5 min (et non plus 71,52). Ailleurs,
les flèches, les bornes et la molette marchent comme avant. Contrôlé par
`tests/nombres.test.cjs` et `tests/nombres-browser.cjs` (Chrome en anglais et
en français).

**(j) Un refus reste affiché.** Une confirmation part seule. Une notification
de refus reste jusqu'à ce qu'on la ferme, ou qu'une saisie au même endroit la
remplace (acceptée, elle l'efface ; refusée, son refus prend sa place) ; un
refus sans champ est remplacé par le message suivant de sa source. Les refus
se rangent à part, sous les autres notifications, qui ne les poussent pas.
`notifications.js` est commun avec la version 2 : `refus.js`, propre à la
version 1, l'enveloppe. Contrôlé par `tests/refus.test.cjs` et
`tests/refus-browser.cjs`.

## 10. Méthode et fiabilité (feuille de route d'Astra)

| # | Exigence | État | Écart |
|---|---|---|---|
| F1 | Glossaire, registre des décisions, dictionnaire des données (`REGLES_METIER.md`, `DATA_DICTIONARY.md`) | 🟡 | Couvert en partie par `MODELE_ATELIERS.md` et `FORMATS_EXCEL.md` ; pas de registre des décisions |
| F2 | Tests automatiques | ✅ | 193 tests purs, 16 parcours navigateur |
| F3 | **Calibration** sur des journées observées | 🟡 | Version 1 : la période se compare au réel par jour et par rôle (M20) et se cale ligne par ligne (M21) ; rejouée à effectif imposé, elle cale le travail de chaque ligne (M24) ; il faut encore l'étude de man-minutes et des relevés terrain |
| F4 | **Validation** sur des journées distinctes, tolérances fixées avec Basile | 🟡 | **Au fil de l'eau** (23/09) : les tolérances se fixeront à mesure que les données arrivent. Version 1 : un calage ne se valide que hors échantillon (une semaine, un mois laissés de côté), M21 |

## 11. Abandonné par décision — ne pas y revenir sans le décider

| Demande d'origine | Date | Remplacée par |
|---|---|---|
| Tables, chaînes, lignes robot sur mesure, assemblages de tables, stockage à roulettes et en trolley | 18/09 | Ateliers de travail sans emplacement (21/09) |
| Grille de 50 × 50 cm « comme Minecraft en 2D » | 19/09 | Idem |
| Curseurs d'effectifs, contenances par atelier | 17-22/09 | Effectif et horaires par équipe |
| Unité de travail par passager | 17/09 | Minutes par vol (23/09) |
| Un seul fichier HTML | 17/09 | Site GitHub Pages |
| Thème sombre | 17/09 | Un seul thème, clair (23/09) ; revenu en option, le clair par défaut (08/10) |
| Version téléphone (mise en page mobile) | 18/09 | Écrans de bureau seulement, 1 024 px et plus (23/09) |

---

## 12. Les écarts qui comptent, par ordre de priorité (révisé le 23/09)

1. **Importer l'étude de man-minutes réelle** (D3) et **calibrer au fil de
   l'eau** (F3). Tant que les chiffres sont des exemples, le site montre un
   fonctionnement, pas une réalité.
2. **Simuler plusieurs journées enchaînées** (M11, M9) — l'objectif final :
   - un programme de vols **daté**, sur plusieurs jours ;
   - des équipes qui reviennent chaque jour (ou selon le jour de la semaine) ;
   - la cuisine à J−2 et la prépa à J−1 **calculées**, plus réglées à la main ;
   - ce qui reste le soir **passe au lendemain** : matériel propre et sale,
     préparations d'avance, retards ;
   - un bilan **par jour** et **sur la période**.
3. ~~**Indicateurs de charge**, par jour et sur la période~~ : faits (banc
   d'essai, évolution 12 — K3 à K8). Reste un débit global (K5), que des
   unités différentes ne permettent pas d'additionner.
4. ~~**Lire l'export Winrest réel** (D9), avec ses règles de dossiers~~ : fait
   (banc d'essai, évolution 13), avec son rapport d'import (D11). Restent les
   retours, que l'export ne donne pas.
5. **Stocks à capacité finie** (M12) — ils prennent tout leur sens sur
   plusieurs jours.
6. **Décalage par vol** (W5), **export CSV des résultats** (W8), **loi de
   charge par lot** (M14).
7. **Couleur des services selon leur charge** (V3) : un gradient continu
   d'occupation ; l'avertissement et le critique à l'heure rejouée sont faits
   (évolution 16).
8. **Purge des `refs/pull/1..3/head`** (C3, action de Basile) et **test par des
   personnes du terrain** (E9).

~~Reporté : tout ce qui est **animation** (V2, V5)~~ : fait dans la version 1
(évolution 16, la vue en direct).

## 13. Question encore ouverte : le « vivier » de personnes (M13)

Aujourd'hui, chaque équipe a **son** effectif : « Cuisine matin, 4 personnes,
de 04:30 à 12:45 ». Ces 4 personnes ne font que de la cuisine, du début à la
fin de leur poste.

La question est de savoir si, **dans la réalité**, des personnes changent de
service en cours de journée. Par exemple, la plonge a fini à 10 h et ses 3
personnes vont aider au montage.

- **Si non** — chacun reste dans son équipe —, le modèle actuel suffit.
- **Si oui**, il faut un « vivier » : on déclare « 20 personnes présentes de
  04:00 à 12:15, dont 8 savent faire la cuisine », et la simulation les place là
  où il y a du travail. C'est plus réaliste, mais plus lourd à paramétrer.

Réponse attendue de Basile ; sans elle, le modèle actuel reste en place.

## 14. Registre des décisions

| Date | Décision | Par | Raison |
|---|---|---|---|
| 18/09 | Plan et vols réels hors du dépôt public | Basile | Confidentialité |
| 21/09 | Ateliers de travail sans emplacement ; abandon des tables, chaînes, grille | Basile | Plus simple à simuler |
| 23/09 | Temps de travail par vol, plus par passager | Basile | Le passager « ne représente rien » |
| 23/09 | Parcours en branches ; fusion avec les équipes | Basile | Deux faces d'une même chose |
| 23/09 | **Un seul moteur, en JavaScript** | Claude, délégué par Basile | Voir ci-dessous |
| 23/09 | **Objectif final : plusieurs journées enchaînées** | Basile | |
| 23/09 | Validation du modèle au fil de l'eau | Basile | Les données arrivent progressivement |
| 23/09 | Animations reportées | Basile | |
| 23/09 | « Commande » désigne une compagnie × classe pour la journée (au lieu de « repas ») | Claude, en attendant l'avis de Basile | Un non-initié lisait « 4 repas » comme 4 plateaux |
| 23/09 | Abandon du thème sombre et de la version téléphone | Basile | « Pas vraiment utile » : le site sert sur un poste de bureau |
| 23/09 | Chemins et liens dessinés en diagramme de nœuds ; les parcours deviennent des graphes (nœuds + liens) | Basile | Plus simple, plus intuitif, et un graphe se raisonne bien mathématiquement |
| 23/09 | Pages découpées en sous-onglets, une chose à la fois | Basile (proposition), Claude (découpage) | « Les pages sont beaucoup trop chargées, le cerveau s'y perd » |
| 08/10 | Refonte de l'interface (docs/REFONTE_UX.md) : plan, chemins et services refondus sans couche d'équipements ; thème clair par défaut, sombre en option ; « Annuler » à la place des confirmations ; le plan sur sa page ; palette ⌘K, clavier dans les tableaux, ↑↓ dans les nombres | Basile | « 1. Oui 2. Thème clair 3. Oui 4. Oui 5. Oui » ; et « ne change rien, toutes les valeurs doivent être les mêmes » |

**Pourquoi JavaScript plutôt que Python.**

- **Le site s'ouvre sans rien installer.** GitHub Pages ou un double-clic en
  local suffisent, y compris pour le travail confidentiel dans `plan-prive/`.
  Un moteur Python demanderait un serveur ou une installation sur chaque poste,
  et ferait perdre le calcul instantané à chaque modification.
- **Le volume est petit.** Une journée représente quelques milliers
  d'événements, une semaine quelques dizaines de milliers : quelques
  millisecondes en JavaScript. Plusieurs journées ne demandent pas Python.
- **Un seul moteur, c'est une seule vérité.** Deux moteurs divergeraient et
  doubleraient l'entretien. Celui-ci a déjà 179 tests.
- **Le calcul en série reste possible.** Le même moteur tourne sous Node en
  ligne de commande : c'est déjà le cas pour les tests. Il pourra donc enchaîner
  des centaines de scénarios pour la calibration.
- **Quand Python deviendrait utile** : pour une optimisation ou un ajustement
  statistique lourd lors de la calibration. Ce serait alors un outil
  **à côté**, qui lit et écrit les mêmes classeurs, et non un second moteur.
