# Charte de l'interface (version 1)

Un écran nouveau n'est accepté que s'il respecte cette charte. Un écart voulu se décide avec le chef de projet et s'écrit ici d'abord : la charte change avant l'écran, jamais après.

A. L'ordre du travail
1. Les compagnies d'abord, les vols à la fin. L'utilisateur décrit son site, puis importe les vols pour simuler. L'import ne crée jamais de compagnie : il rattache, et signale ce qu'il ne sait pas rattacher.
2. Le menu suit l'ordre du travail. « Régler » : Commandes, Services et équipes, Chemins, Programme des vols, Planche retour, Réglages, Calage, Contrôles. « Lire » vient au-dessus.
3. Une chose, un endroit. Une commande, une équipe, un temps se règlent à un seul endroit. Une seconde vue (un tableau) est permise si elle reste liée dans les deux sens.
4. Ce qui manque se dit dans « Contrôles ». Toute création incomplète, toute ligne non rattachée, toute valeur à compléter y devient un point, avec un bouton qui mène droit à l'endroit qui le règle.
5. Créer en copiant. Un objet nouveau peut partir d'un objet qui existe.

B. La page
6. Sur la page : le titre, l'objet principal, une action. Ce qui sert à chaque visite reste visible.
7. Le reste s'ouvre dans un panneau à côté. La page mère reste visible. Jamais un panneau dans un panneau. Une fenêtre par-dessus la page ne sert qu'à une question.
8. Le budget d'une page : 150 mots au plus hors tableaux et listes ; une phrase d'explication au plus, le reste derrière un « ? » ; aucune section à déplier ; 12 boutons visibles au plus, sans compter les gestes d'une rangée de tableau ou de liste ni les étapes d'un schéma ; 7 colonnes au plus par tableau. Trois exceptions décidées : la grille de tous les temps, dense par rôle ; la Synthèse, à huit colonnes ; la vue « Étapes » de « Détails › Commandes », une colonne par service.
9. Un seul bouton plein par écran. Seule exception : « Contrôles », un par point bloquant. Test : `tests/caramel-action-browser.cjs`.
10. La fenêtre ne défile pas, aucun texte sous 13 px, les colonnes prennent la largeur. Tests : `tests/pages-menu-browser.cjs`, `tests/defilement-browser.cjs`.
11. Des listes plates. Un seul cadre, des rangées séparées par un trait ; la rangée choisie sur le fond pâle de l'accent, avec un trait d'accent à gauche.

C. Le visuel
12. Toute couleur vient des jetons du visuel : aucune couleur écrite en dur dans un écran.
13. L'accent pour l'action et le choix, rien d'autre. Les liens sont en texte foncé souligné.
14. Saisi, repris, calculé. Une valeur saisie : champ au fond du saisi, en gras. Une valeur reprise : champ au fond de carte, en italique gris. Un nombre calculé : du texte, sans cadre.
15. La compagnie a sa pastille, la classe son étiquette, partout les mêmes. La couleur d'une compagnie est un réglage de l'utilisateur, parmi douze.
16. Un état, une couleur, partout. Au travail, attend, en retard, a fini : chacun son jeton. Jamais la couleur seule : toujours avec un mot ou une forme.
17. Lisible par tous. Deux thèmes ; contraste de 4,5 pour 1 ; cibles de 24 px ; tout se fait au clavier ; phrases en minuscules, sans capitales espacées. Tests : `tests/contraste.test.cjs` (contraste), `tests/finition-browser.cjs` (cibles), `tests/focus-browser.cjs` (clavier), `tests/pages-menu-browser.cjs` (deux thèmes, capitales).
18. La vue en relief d'« En direct » reste. Dans sa scène, les formes, les ombres, les personnages et le mouvement peuvent changer ; le reste de la charte s'y applique. Ce qui s'y montre sans venir du calcul est dit dans la légende.

D. Les gestes
19. Tout réglage se défait. « Annuler » et Ctrl+Z partout ; chaque saisie affiche une notification avec « Annuler ». Une question qui bloque est réservée à la perte de données.
20. La réponse en moins d'une seconde, et l'effet d'un réglage se voit.
21. Une valeur fausse est refusée avec un message qui dit quoi faire ; une valeur inhabituelle est signalée.
22. On ne perd pas son travail. L'état de sauvegarde se lit en haut de l'écran ; le navigateur prévient à la fermeture.
23. Aucun bouton n'écrit un réglage à la place de l'utilisateur sans le lui montrer.

E. Les mots
24. Un mot pour une chose : compagnie, commande, commande fixe, classe, service, équipe, chemin, temps par vol.
25. Les mots du métier, pas ceux de l'outil. L'unité s'écrit dans le champ.
