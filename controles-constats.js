/* ==========================================================================
 *  « CONTRÔLES » : LE CONSTAT À L'ÉCRAN, LE CONSEIL DERRIÈRE « ? » (version 1, évolution 43 b)
 *
 *  Un point disait le constat et le conseil dans la même phrase, trop longue, et un même constat se répétait une fois par
 *  objet (une étape de chemin, une équipe, une compagnie). Ici, sans rien calculer de plus, le registre des avis (avis.js)
 *  se lit en points :
 *    - un point par constat : les avis de même sorte (`genre`, lu dans le code du calcul ou la clé du point) et de même
 *      niveau, qui ne diffèrent que par leur objet, n'en font qu'un, avec leur nombre ; un groupe d'un seul objet le nomme ;
 *    - à l'écran, le constat : une phrase de moins de douze mots, sans conseil (« 3 commandes n'ont aucun vol ce
 *      jour-là. ») ;
 *    - derrière son « ? » (controles-page.js) : le conseil, quoi faire et pourquoi, et la liste des objets, chacun avec le
 *      texte d'avant et son lien vers l'endroit qui le règle.
 *  Le registre ne change pas : les autres pages, qui le comptent, gardent leurs nombres. Les mots du calcul (moteur/, commun
 *  avec la version 2) et des jumeaux (unite.js) se corrigent ici, là où ils s'affichent.
 *
 *  Tout est pur (testé en Node : tests/controles-constats.test.cjs).
 * ==========================================================================*/
(function (root) {
  'use strict';

  /** Un mot, compté comme la charte le compte (tests/lire-charte.cjs, controles-page.js). */
  const MOT = /[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu;
  const nMots = t => (String(t || '').match(MOT) || []).length;
  /** Un constat tient en moins de douze mots (charte, règle 8 ; PROMPT 46a b 2). */
  const MOTS_DU_CONSTAT = 11;

  const pl = (n, un, plusieurs) => n + ' ' + (n > 1 ? plusieurs : un);
  /** Le texte d'avant, une phrase finie, s'il tient déjà en moins de douze mots ; sinon `repli`. */
  const court = (t, repli) => { const s = String(t || '').trim().replace(/\.?$/, '.'); return t && nMots(s) <= MOTS_DU_CONSTAT ? s : repli; };
  const guill = s => '« ' + s + ' »';
  const majuscule = s => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  /** « 2031-03 » → « Mars 2031 ». */
  const nomDuMois = m => (/^\d{4}-\d{2}$/.test(m) ? majuscule(MOIS[+m.slice(5, 7) - 1]) + ' ' + m.slice(0, 4) : String(m || ''));

  /** Ce que la journée montre (avis.js, `JOURNEE`) : le registre garde son code à part (`journee`). */
  /** Le champ d'une équipe sur lequel le calcul s'arrête (les codes que le calcul ne laisse pas passer). */
  const CHAMPS_BLOQUANTS = {
    id: 'l’identifiant', nom: 'le nom', service: 'le service', type: 'le type', debut: 'l’heure de début', vague: 'les vagues',
    ouverture: 'les heures d’ouverture', personnes: 'le nombre de personnes', tunnel: 'le débit des tunnels', debit: 'le débit',
    personnesMin: 'le minimum pour tourner', pause: 'les pauses', lot: 'les commandes cochées'
  };

  /** Le nom d'une équipe, quand le registre ne le porte pas : le début du texte du calcul. */
  function prefixe(titre) {
    const t = String(titre || '');
    const coupes = [' dans « ', ' : ', ' attend toujours', ' ne prépare jamais'].map(s => t.indexOf(s)).filter(k => k > 0);
    return coupes.length ? t.slice(0, Math.min(...coupes)) : '';
  }
  /** Le premier nom entre guillemets d'un texte. */
  const entreGuillemets = t => { const m = /« (.+?) »/.exec(String(t || '')); return m ? m[1] : ''; };

  /** La nature d'une alerte des liens entre services (sim.js, `lectureDuGraphe`), lue dans son texte. */
  function natureDuLien(t) {
    const s = String(t || '');
    if (/sans avoir d’équipe/.test(s)) return 'lien-sans-equipe';
    if (/n’a pas d’équipe : son travail se fait dans/.test(s)) return 'lien-salles';
    if (/une équipe est décrite mais ne prépare rien/.test(s)) return 'lien-rien';
    if (/n’est relié à personne/.test(s)) return 'lien-isole';
    if (/ne livre à personne/.test(s)) return 'lien-bout';
    if (/dans un service qui n’existe plus sur le plan/.test(s)) return 'lien-orphelines';
    if (/^Boucle sans fin/.test(s)) return 'lien-boucle';
    return 'lien';
  }

  /**
   * La sorte d'un avis : son code du calcul, sa clé, son étape… Deux avis de même sorte et de même niveau ne diffèrent que
   * par leur objet : ils font un seul point.
   */
  function genre(p) {
    if (!p) return '';
    if (p.cle) return String(p.cle).split(':')[0];
    if (p.fantome) return 'fantome';
    if (p.lien) return natureDuLien(p.titre);
    if (p.etape) return 'etape-' + p.etape;
    if (p.groupe) return 'parcours-groupe';
    if (p.code === 'parcours-trou' && p.fournisseur) return 'parcours-fournisseur';
    if (p.code) return p.code;
    if (p.journee) return p.journee;
    return 'autre';
  }

  /**
   * Les sortes de points : leur constat, nommé (`un`, un seul objet) ou compté (`compte`), ou fixe (`fixe`) ; leur
   * conseil (quoi faire et pourquoi) ; et comment nommer leur objet (`objet` : equipe, service, commandes, prefixe…).
   */
  const SORTES = {
    // ---- ce qui arrête le calcul (bloquant) -----------------------------------------------------------------------------
    liste: { fixe: () => 'Le calcul ne lit pas la liste des équipes.',
      conseil: 'Une équipe n’a pas la forme attendue : le calcul ne se fait pas. Restaurez une sauvegarde d’avant, dans « Fichiers ».' },
    atelier: { fixe: () => 'Le calcul ne lit pas une équipe.',
      conseil: 'Une équipe n’a pas la forme attendue : le calcul ne se fait pas. Restaurez une sauvegarde d’avant, dans « Fichiers ».' },
    cycle: { objet: 'chemin', un: c => 'Le chemin « ' + c + ' » revient sur ses pas.', compte: n => pl(n, 'chemin revient', 'chemins reviennent') + ' sur leurs pas.',
      conseil: 'Une commande sur un chemin qui boucle n’avance jamais : le calcul s’arrête. Dans « Chemins », retirez l’étape qui revient en arrière.' },
    // ---- ce qui rend le calcul faux pour une part (à corriger) -----------------------------------------------------------
    doublon: { objet: 'doublon', un: c => c + ' est préparée deux fois.', compte: n => pl(n, 'commande est préparée', 'commandes sont préparées') + ' deux fois.',
      conseil: 'Une commande se coche dans une seule équipe d’un même service : cochée deux fois, elle compte double. Décochez-la dans l’une des deux équipes.' },
    bareme: { objet: 'service', un: s => guill(s) + ' n’a pas de temps par vol.', compte: n => pl(n, 'service n’a', 'services n’ont') + ' pas de temps par vol.',
      conseil: 'Sans temps par vol, le travail du service dure zéro minute : le calcul est faux pour lui. Saisissez ses temps par vol dans sa fiche.' },
    'bareme-classe': { objet: 'service', un: s => guill(s) + ' n’a pas de temps pour certaines commandes.',
      compte: n => pl(n, 'service n’a', 'services n’ont') + ' pas de temps pour certaines commandes.',
      conseil: 'Ces commandes y sont préparées en temps nul : le calcul est faux pour elles. Saisissez leurs minutes dans les temps par vol du service.' },
    lots: { objet: 'equipe', un: e => e + ' ne prépare aucune commande.', compte: n => pl(n, 'équipe ne prépare', 'équipes ne préparent') + ' aucune commande.',
      conseil: 'Une équipe sans commande cochée ne travaille pour personne. Cochez ses commandes dans sa fiche, ou supprimez-la.' },
    'lot-vide': { objet: 'equipe', un: e => e + ' a une ligne de commandes vide.', compte: n => pl(n, 'équipe a', 'équipes ont') + ' une ligne de commandes vide.',
      conseil: 'Une ligne vide ne prépare rien. Cochez-y des commandes, ou retirez-la, dans la fiche de l’équipe.' },
    dispo: { objet: 'equipe', un: e => e + ' prépare dans une mise à disposition.', compte: n => pl(n, 'équipe prépare', 'équipes préparent') + ' dans une mise à disposition.',
      conseil: 'Une mise à disposition sert tout, tout de suite : ce que l’équipe y prépare n’est attendu par personne. Changez son service, ou faites-en une mise à disposition.' },
    'plonge-mixte': { objet: 'service', un: s => guill(s) + ' lave de deux façons à la fois.', compte: n => pl(n, 'service lave', 'services lavent') + ' de deux façons à la fois.',
      conseil: 'Une part de ses équipes lave par vol, l’autre au débit : le même matériel serait lavé deux fois. Choisissez la même façon pour toutes ses équipes (« Comment se compte le lavage ? »).' },
    'compagnie-inconnue': { objet: 'inconnue', un: c => 'La compagnie ' + c + ' n’apparaît nulle part ailleurs.',
      compte: n => pl(n, 'compagnie n’apparaît', 'compagnies n’apparaissent') + ' nulle part ailleurs.',
      conseil: 'Ni dans les vols, ni dans les temps par vol, ni dans une autre commande : c’est souvent une faute de frappe. Corrigez la commande cochée dans l’équipe.' },
    'tunnel-personnes': { objet: 'equipe', un: e => e + ' a des tunnels sans personne.', compte: n => pl(n, 'équipe a', 'équipes ont') + ' des tunnels sans personne.',
      conseil: 'Un tunnel sans personne pour le tenir ne tourne pas : la plonge lave moins vite. Ajoutez du monde, ou arrêtez ces tunnels.' },
    'parcours-trou': { objet: 'service', un: s => 'Aucune équipe ne prépare l’étape ' + guill(s) + '.', compte: n => pl(n, 'étape de chemin n’a', 'étapes de chemin n’ont') + ' aucune équipe.',
      conseil: 'Des commandes passent par ces étapes, mais aucune équipe ne les y prépare : l’étape est sautée et son travail n’est pas compté. Dans « Chemins », choisissez l’équipe de chaque commande à l’étape.' },
    'parcours-fournisseur': { objet: 'service', un: s => 'Le fournisseur ' + guill(s) + ' n’a aucune équipe pour certaines commandes.',
      compte: n => pl(n, 'fournisseur n’a', 'fournisseurs n’ont') + ' aucune équipe pour certaines commandes.',
      conseil: 'Ce service fournit des commandes sur leur chemin, mais aucune équipe n’y travaille pour elles : l’étape est sautée. Dans la fiche d’une commande, choisissez où elle se fournit, ou donnez une équipe au service.' },
    'parcours-groupe': { objet: 'commandes', un: (c, p) => c + ' n’a pas d’équipe à ' + ((p.etapes || []).length > 1 ? p.etapes.length + ' étapes.' : 'plusieurs étapes.'), compte: n => pl(n, 'commande n’a', 'commandes n’ont') + ' pas d’équipe à plusieurs étapes.',
      conseil: 'Une commande sans équipe à plusieurs étapes de son chemin suit souvent un chemin qui n’est pas le sien. Donnez-lui un autre chemin, ou choisissez son équipe à chaque étape.' },
    'hors-parcours': { objet: 'equipe', un: (e, p) => e + ((p.classes || []).length > 1 ? ' a des commandes hors de leur chemin.' : ' a une commande hors de son chemin.'),
      compte: n => pl(n, 'équipe a', 'équipes ont') + ' des commandes hors de leur chemin.',
      conseil: 'Une commande cochée dans une équipe dont le service n’est pas sur son chemin n’y est pas préparée. Décochez-la, ou ajoutez ce service à son chemin, dans « Chemins ».' },
    'handling-duree': { objet: 'equipe', un: e => e + ' n’a pas de durée pour certaines compagnies.', compte: n => pl(n, 'handling n’a', 'handlings n’ont') + ' pas de durée pour certaines compagnies.',
      conseil: 'Leurs vols sont chargés en temps nul : le calcul est faux pour eux. Donnez une durée à la compagnie, ou une durée pour toutes, dans la fiche du handling.' },
    'handling-sans': { objet: 'voulu', un: c => 'Aucun handling ne charge la compagnie ' + c + '.', compte: n => 'Aucun handling ne charge ' + pl(n, 'compagnie', 'compagnies') + '.',
      conseil: 'Leurs vols ne sont chargés par personne : leur chargement n’est pas compté. Ajoutez la compagnie à un handling, ou videz sa liste de compagnies. Si c’est voulu, dites-le : l’avis ne revient plus.' },
    'plonge-duree': { objet: 'equipe', un: e => e + ' n’a pas de temps de lavage pour certaines compagnies.',
      compte: n => pl(n, 'plonge n’a', 'plonges n’ont') + ' pas de temps de lavage pour certaines compagnies.',
      conseil: 'Ces vols sont lavés en temps nul : le calcul est faux pour eux. Donnez un temps à la compagnie, ou un temps pour toutes.' },
    'sans-personne': { objet: 'equipe', un: e => e + ' n’a personne.', compte: n => pl(n, 'équipe n’a', 'équipes n’ont') + ' personne.',
      conseil: 'Sans personne, une équipe ne prépare rien : ses commandes ne se font pas. Donnez-lui du monde dans sa fiche, ou supprimez-la.' },
    'robot-arret': { objet: 'equipe', un: e => 'Le robot ' + e + ' ne tourne pas.', compte: n => pl(n, 'robot ne tourne', 'robots ne tournent') + ' pas.',
      conseil: 'Il a moins de personnes que son minimum : il ne prépare rien. Ajoutez du monde, ou baissez son minimum.' },
    'plonge-arret': { objet: 'equipe', un: e => 'Aucun tunnel de ' + e + ' ne tourne.', compte: n => pl(n, 'plonge n’a', 'plonges n’ont') + ' aucun tunnel qui tourne.',
      conseil: 'Rien n’y est lavé. Mettez du monde sur un tunnel, ou remettez-en un en marche.' },
    personnesMax: { objet: 'equipe', un: e => e + ' a moins de postes que son minimum.', compte: n => pl(n, 'équipe a', 'équipes ont') + ' moins de postes que leur minimum.',
      conseil: 'Le plafond des postes de travail n’est pas appliqué tant qu’il est sous le minimum pour tourner. Augmentez les postes de travail, ou baissez le minimum.' },
    'chaine-minimum': { objet: 'equipe', un: e => 'La chaîne ' + e + ' n’a pas de minimum pour tourner.', compte: n => pl(n, 'chaîne n’a', 'chaînes n’ont') + ' pas de minimum pour tourner.',
      conseil: 'D’ici là, aucun minimum ne l’arrête : elle tourne avec n’importe quel effectif. Saisissez son minimum dans sa fiche.' },
    'chaine-arret': { objet: 'equipe', un: e => 'La chaîne ' + e + ' ne tourne pas.', compte: n => pl(n, 'chaîne ne tourne', 'chaînes ne tournent') + ' pas.',
      conseil: 'Elle a moins de personnes que son minimum : ses commandes ne se font pas. Ajoutez du monde, ou baissez le minimum.' },
    fantome: { objet: 'guillemets', un: s => guill(s) + ' n’existe plus mais reste cité.', compte: n => pl(n, 'service supprimé reste cité', 'services supprimés restent cités') + '.',
      conseil: 'Ses étapes sont sautées. Effacez-le partout, ou faites passer son travail dans un autre service, dans « Services et équipes ».' },
    // Évolution 54 (c) : une équipe laisse des commandes jamais finies (avis.js, `pointJamaisFini`) ; le constat nomme l'équipe,
    // la commande et ses vols ; la ligne du panneau cite ce que le calcul en dit et les équipes d'après qui l'attendent.
    'jamais-finie': { objet: 'equipe', un: (e, p) => e + ' ne finit jamais ' + ((p.nomsCommandes || []).length === 1 ? p.nomsCommandes[0] : pl((p.nomsCommandes || []).length, 'commande', 'commandes'))
      + (p.vols ? ' (' + pl(p.vols, 'vol', 'vols') + ')' : '') + '.',
    compte: n => pl(n, 'équipe ne finit', 'équipes ne finissent') + ' jamais certaines commandes.',
    conseil: 'Même avec les heures sup, la commande n’est jamais finie. Ajoutez du monde, ou confiez-la à une autre équipe. Un robot, une chaîne manuelle : vérifiez son débit.' },
    // ---- à lire (information) ------------------------------------------------------------------------------------------------
    'commande-absente': { objet: 'commandes', un: c => c + ' n’a aucun vol ce jour-là.', compte: n => pl(n, 'commande n’a', 'commandes n’ont') + ' aucun vol ce jour-là.',
      conseil: 'Rien à faire : une commande sans vol ce jour-là n’entre pas dans la journée. Elle y revient le jour où elle a un vol.' },
    // Évolution 55 (d) : le lot n'est pas fini — il ne « finit » pas après le poste : il s'arrête avec lui (« pas finie » ne se
    // dit plus, évolution 54 c). Une tâche déjà dite par un point « jamais finie » n'est pas redite ici (avis.js, `lister`).
    poste: { objet: 'prefixe', un: l => l + ' s’arrête à la fin du poste, avant d’être finie.', compte: n => pl(n, 'tâche s’arrête', 'tâches s’arrêtent') + ' à la fin du poste, avant d’être ' + (n > 1 ? 'finies.' : 'finie.'),
      conseil: 'La journée le montre : une part du travail n’est pas faite dans le poste. Commencez plus tôt, ajoutez du monde, ou confiez ce travail à une autre équipe.' },
    materiel: { objet: 'prefixe', un: l => l + ' manque de matériel propre.', compte: n => pl(n, 'tâche manque', 'tâches manquent') + ' de matériel propre.',
      conseil: 'Le matériel propre n’arrive jamais : la plonge ne le rend pas à temps, ou il n’y en a pas assez. Voyez la plonge dans la Synthèse.' },
    inacheve: { objet: 'prefixe', un: e => e + ' ne prépare jamais certaines commandes.', compte: n => pl(n, 'équipe ne prépare', 'équipes ne préparent') + ' jamais certaines commandes.',
      conseil: 'L’équipe reste bloquée, ou attend une livraison qui ne vient pas : la ligne ci-dessous dit laquelle. Voyez son service dans la Synthèse.' },
    'plonge-fermee': { fixe: () => 'Du matériel revient après la fermeture de la plonge.',
      conseil: 'Il n’est pas lavé ce jour-là. Ouvrez la plonge plus tard, ou ajoutez une équipe de plonge du soir.' },
    bouchon: { fixe: () => 'Du matériel sale attend longtemps à la plonge.',
      conseil: 'À certaines heures, les retours dépassent ce que la plonge lave : le matériel attend avant d’être lavé. Ajoutez un tunnel ou du monde à ces heures.' },
    'plonge-vol': { objet: 'prefixe', un: e => e + ' ne lave pas tous les vols à temps.', compte: n => pl(n, 'plonge ne lave', 'plonges ne lavent') + ' pas tous les vols à temps.',
      conseil: 'Des vols revenus ne sont pas lavés, ou attendent longtemps avant le tunnel. Ajoutez un tunnel ou du monde, ou allongez le poste.' },
    'handling-bloque': { objet: 'prefixe', un: e => e + ' attend toujours un vol.', compte: n => pl(n, 'handling attend', 'handlings attendent') + ' toujours un vol.',
      conseil: 'Le handling charge dans l’ordre des départs : une commande qui n’arrive jamais bloque les vols suivants. La ligne ci-dessous dit laquelle ; voyez le service qui la prépare.' },
    'handling-poste': { objet: 'prefixe', un: e => 'Le poste de ' + e + ' finit avant certains vols.', compte: n => pl(n, 'handling finit', 'handlings finissent') + ' son poste avant certains vols.',
      conseil: 'Ces vols ne sont jamais chargés. Ajoutez une équipe de handling plus tard, ou allongez sa présence.' },
    'handling-retard': { objet: 'prefixe', un: e => e + ' charge des vols en retard.', compte: n => pl(n, 'handling charge', 'handlings chargent') + ' des vols en retard.',
      conseil: 'Des vols sont chargés après leur heure limite ou leur départ. Voyez dans la Synthèse d’où vient le retard.' },
    'handling-chauffeurs': { objet: 'prefixe', un: e => e + ' manque de chauffeurs pour certains vols.', compte: n => pl(n, 'handling manque', 'handlings manquent') + ' de chauffeurs.',
      conseil: 'Ces vols ne sont jamais chargés. Ajoutez des chauffeurs dans un créneau qui couvre ces départs.' },
    // ---- les liens entre services, quand ils servent au calcul (une commande sans chemin) ---------------------------------
    'lien-sans-equipe': { objet: 'noms', un: s => s + ' fournit sans avoir d’équipe.', compte: n => pl(n, 'service fournit', 'services fournissent') + ' sans avoir d’équipe.',
      conseil: 'Rien n’en sort, et personne ne l’attend. Donnez-lui une équipe (une mise à disposition suffit pour un magasin ou des appros), ou supprimez-le s’il n’existe pas dans l’unité.' },
    'lien-salles': { objet: 'noms', un: s => 'Le travail de ' + s + ' se fait dans ses salles.', compte: n => pl(n, 'service travaille', 'services travaillent') + ' dans leurs salles.',
      conseil: 'Ses salles reprennent ses liens : rien n’est demandé. S’il n’existe plus comme salle, supprimez-le.' },
    'lien-rien': { objet: 'noms', un: s => 'L’équipe de ' + s + ' ne prépare rien.', compte: n => pl(n, 'service a', 'services ont') + ' une équipe qui ne prépare rien.',
      conseil: 'Dites ce qu’elle prépare, dans sa fiche : sinon le service ne sert à rien dans le calcul.' },
    'lien-isole': { objet: 'noms', un: s => s + ' n’est relié à aucun service.', compte: n => pl(n, 'service n’est relié', 'services ne sont reliés') + ' à aucun service.',
      conseil: 'Ce qui y est préparé ne sert à aucun autre service. Reliez-le dans « Liens entre services » s’il en livre un.' },
    'lien-bout': { objet: 'noms', un: s => s + ' ne livre aucun service.', compte: n => pl(n, 'service ne livre', 'services ne livrent') + ' aucun service.',
      conseil: 'C’est normal en fin de chemin : rien n’est demandé.' },
    'lien-orphelines': { objet: 'noms', un: e => e + ' travaille dans un service disparu du plan.', compte: n => pl(n, 'équipe travaille', 'équipes travaillent') + ' dans un service disparu du plan.',
      conseil: 'Rattachez-la à un service, dans « Services et équipes », en bas de la liste.' },
    'lien-boucle': { fixe: () => 'Les liens entre services bouclent.',
      conseil: 'Une boucle sans fin arrête le calcul. Retirez un des liens de la boucle, dans « Liens entre services ».' },
    lien: { fixe: () => 'Un lien entre services est à revoir.', conseil: 'Ouvrez « Liens entre services » : la ligne ci-dessous dit lequel.' },
    // ---- les étapes de « Prêt à simuler ? » (unite.js, commun avec la version 2) --------------------------------------------
    'etape-vols': { fixe: p => (p.niveau === 'information' ? 'La journée suit les vols d’exemple.' : 'La journée n’a aucun vol.'),
      conseil: p => (p.niveau === 'information' ? 'Ce sont des vols inventés, pour voir l’outil tourner. Importez votre programme dans « Programme des vols ».'
        : 'Sans vol, rien ne se calcule. Importez votre programme dans « Programme des vols ».') },
    'etape-flux': { fixe: () => 'Des commandes n’ont pas de chemin à elles.',
      conseil: 'Chaque commande suit un chemin ; sans lui, le calcul suit les liens entre services. Ouvrez « Chemins ».' },
    'etape-services': { objet: 'services', un: s => guill(s) + ' a un point à corriger.', compte: n => pl(n, 'service a', 'services ont') + ' un point à corriger.',
      aucun: () => 'Aucun service n’a d’équipe.',
      conseil: 'Sa fiche dit ce qui manque : une équipe, des commandes cochées, des temps par vol. Ouvrez chaque service dans « Services et équipes ».' },
    'etape-commandes': { objet: 'absentes', un: c => c + ' n’est préparée par aucune équipe.', compte: n => pl(n, 'commande n’est préparée', 'commandes ne sont préparées') + ' par aucune équipe.',
      conseil: 'Sans équipe, une commande n’entre pas dans la journée : le calcul ne la compte pas. Cochez-la dans l’équipe qui la prépare, dans « Services et équipes ».' },
    // ---- les points de la page « Calage » (calage-page.js) -------------------------------------------------------------------
    'calage-a-refaire': { fixe: p => court(p.titre, 'Le calage utilisé est à refaire.'),
      conseil: 'Ce qu’il utilise a changé depuis son calcul : son effectif prévu ne suit plus vos réglages. Refaites-le dans « Calage ».' },
    // Évolution 54 (b) : un mois aux jours sans vols ou sans heures ; le constat nomme ses dates quand elles tiennent, sinon les compte.
    'mois-jours': { objet: 'mois', un: (m, p) => court(p.titre, court(p.enComptes, m + ' a des jours sans vols ou sans heures.')),
      compte: n => pl(n, 'mois a', 'mois ont') + ' des jours sans vols ou sans heures.',
      conseil: 'Un jour sans vols vide aussi le travail des jours d’avant, qui préparent ses vols : le calage les compare à un travail trop petit. Un jour sans heures n’est pas comparé. Ajoutez ces jours au classeur, puis réimportez-le. Un jour vraiment sans activité est possible : le point reste, vérifiez-le.' },
    'mois-ecartees': { objet: 'mois', un: (m, p) => court(p.titre, m + ' a des cases écartées du relevé d’heures.'), compte: n => pl(n, 'mois a', 'mois ont') + ' des cases écartées du relevé d’heures.',
      conseil: 'Une case incohérente du relevé d’heures n’est pas comptée. Corrigez le classeur et réimportez-le pour la garder.' },
    'roles-libres': { fixe: p => String(p.titre || '').replace(/\.?$/, '.'),
      conseil: 'Leurs heures n’entrent dans aucun calage. Rangez-les dans un groupe de rôles, dans « Calage ».' },
    'mois-incomplet': { objet: 'mois', un: (m, p) => String(p.titre || '').replace(/\.?$/, '.'), compte: n => pl(n, 'mois n’a', 'mois n’ont') + ' que ses vols, ou que ses heures.',
      conseil: 'Un mois sans ses vols ou sans ses heures réelles n’entre pas dans le calcul du calage. Ajoutez ce qui manque avec « Ajouter des mois ».' },
    // ---- la liste des compagnies, l'import, le site prêt (sim.js) ---------------------------------------------------------------
    liste: { fixe: () => 'Votre liste des compagnies n’est pas encore faite.',
      conseil: 'Faites-la avec « En faire ma liste » : elle part de vos réglages (vos équipes, vos chemins, vos temps par vol). L’import des vols rattache ensuite chaque vol à une compagnie de la liste.' },
    completer: { objet: 'commande', un: c => c + ' est à compléter.', compte: n => pl(n, 'commande est', 'commandes sont') + ' à compléter.',
      conseil: 'Leur compagnie modèle n’avait pas cette classe : elles suivent le chemin habituel, sans équipe ni temps propres. Choisissez leurs équipes, puis « C’est complet ».' },
    fixe: { objet: 'commande', un: c => c + ' ne pèse sur aucun jour.', compte: n => pl(n, 'commande fixe ne pèse', 'commandes fixes ne pèsent') + ' sur aucun jour.',
      conseil: 'Une commande fixe compte les jours cochés, avec sa quantité. Donnez-lui une quantité par jour et au moins un jour coché, dans « Commandes ».' },
    import: { objet: 'import', un: c => 'La compagnie ' + c + ' de l’import n’est pas dans votre liste.',
      compte: n => pl(n, 'compagnie de l’import n’est', 'compagnies de l’import ne sont') + ' pas dans votre liste.',
      conseil: 'Leurs vols ne comptent pas tant qu’aucune compagnie de la liste ne les prend. Ajoutez la compagnie, rattachez-la à une compagnie de la liste, ou ignorez-la.' },
    // Évolution 55 (f) : les repas d'une classe que la compagnie n'a pas cochée ; le constat nomme les repas s'il tient.
    'non-cochee': { objet: 'compagnie', un: (c, p) => court(p.titre, c + ' : ' + (p.repas || 0) + ' repas hors des classes cochées ne comptent pas.'),
      compte: n => pl(n, 'compagnie a', 'compagnies ont') + ' des repas hors des classes cochées.',
      conseil: 'Un vol porte des repas d’une classe que sa compagnie n’a pas cochée : ils sortent du calcul. Cochez la classe dans la fiche de la compagnie ; si c’est voulu, dites-le : le point ne revient plus.' },
    pret: { fixe: () => 'Le site est prêt : il ne manque que les vols.',
      conseil: 'Chaque commande a son chemin, ses équipes et ses temps. Importez votre programme dans « Programme des vols ».' },
    // ---- les horaires des vols (horaires-vols.js) ------------------------------------------------------------------------------
    decalage: { fixe: p => String(p.titre || ''),
      conseil: 'Toutes les heures de départ et d’arrivée sont décalées d’autant pour le calcul. Remettez le décalage à 0 dans « Réglages › Horaires des vols » quand ce n’est plus voulu.' },
    delai: { fixe: p => String(p.titre || ''),
      conseil: 'Les commandes d’un départ doivent être prêtes autant de minutes avant lui ; 45 min par défaut. Changez-le dans « Réglages › Horaires des vols » si ce n’est plus voulu.' },
    // ---- ce qui reste de l'organisation d'avant (ateliers.js) ------------------------------------------------------------------
    'ancien-handling': { fixe: p => court(p.titre, 'Le handling se prépare encore commande par commande.'),
      conseil: 'C’est l’ancienne logique. Le handling travaille par vol : il réunit les classes de chaque vol et le charge, le jour J. Passez-y avec « Passer au handling par vol ».' },
    'ancien-dispo': { fixe: p => court(p.titre, 'Des postes de mise à disposition préparent commande par commande.'),
      conseil: 'Ces postes travaillent pour toutes les commandes à la fois, par vagues. Passez-les à une équipe par poste avec « Passer à une équipe partagée » ; leurs heures de début deviennent ses vagues.' },
    remplace: { objet: 'service', un: s => guill(s) + ' est une mise à disposition.', compte: n => pl(n, 'service est une mise', 'services sont des mises') + ' à disposition.',
      conseil: 'Une mise à disposition sert toutes les commandes à la fois, comme la légumerie. Si ce service prépare commande par commande, rendez-lui une équipe par commande.' },
    'par-vagues': { fixe: p => court(p.titre, 'Des mises à disposition servent par vagues.'),
      conseil: 'Fermées, l’étape d’après attend leur ouverture. Ouvrez-les plutôt de telle à telle heure : elles servent à l’instant où l’on vient ; leurs heures se changent ensuite dans chaque équipe.' },
    'avant-fonte': { fixe: () => 'Une copie de l’organisation d’avant la fusion est gardée.',
      conseil: 'Elle est gardée dans ce navigateur. Vous pouvez revenir à cette organisation, ou oublier la copie.' },
    // ---- deux équipes de robot sur la même ligne (robots-reunir.js, évolution 47 e) -------------------------------------------
    'robots-ligne': { objet: 'noms', un: (s, p) => String(p.titre || ''), compte: n => pl(n, 'ligne de robot a', 'lignes de robot ont') + ' des équipes réunissables.',
      conseil: 'Pour en faire une équipe à shifts, cliquez « Réunir en une équipe » : elles en deviennent les shifts, par heure d’arrivée, avec leurs personnes ; leurs commandes s’ajoutent. Rien ne se réunit tout seul ; « Annuler » ou Ctrl+Z rendent les équipes d’avant.' },
    'robots-ecart': { objet: 'noms', un: (s, p) => String(p.titre || ''), compte: n => pl(n, 'ligne de robot a', 'lignes de robot ont') + ' des équipes aux réglages différents.',
      conseil: 'Réglez-les pareil d’abord : débit, minimum pour tourner, postes de travail. Rien n’est choisi à votre place ; ensuite, elles se réunissent en une équipe à shifts.' }
  };

  /** La sorte d'un avis du calcul que le calcul ne laisse pas passer : le champ d'une équipe sur lequel il s'arrête. */
  function sorteBloquante(code) {
    const champ = CHAMPS_BLOQUANTS[code] || 'un réglage';
    return { objet: 'equipe', un: e => 'Le calcul s’arrête sur ' + champ + ' de ' + e + '.', compte: n => 'Le calcul s’arrête sur ' + champ + ' de ' + pl(n, 'équipe', 'équipes') + '.',
      conseil: 'Tant que cette valeur est fausse, le calcul ne se fait pas : aucun résultat n’est juste. Ouvrez la fiche de l’équipe et corrigez le champ : la ligne ci-dessous dit ce qui ne va pas.' };
  }
  /** Une sorte que ce module ne connaît pas : le texte d'avant, coupé à moins de douze mots, et son détail en conseil. */
  const INCONNUE = { fixe: p => couper(p.titre), conseil: p => String(p.detail || '') };

  /** La sorte d'un avis. */
  function sorte(p) {
    const g = genre(p);
    if (SORTES[g]) return SORTES[g];
    if (p && p.code && p.niveau === 'bloquant') return sorteBloquante(p.code);
    return INCONNUE;
  }

  /** `t` coupé après ses onze premiers mots, « … » au bout ; une phrase finit par un point. */
  function couper(t) {
    const s = String(t || '').trim(), re = new RegExp(MOT.source, 'gu');
    let m, k = 0, fin = 0;
    while ((m = re.exec(s))) { if (k === MOTS_DU_CONSTAT) return s.slice(0, fin).replace(/[\s.,;:!?…«»–—-]+$/u, '') + '…'; k++; fin = m.index + m[0].length; }
    return /[.!?…]$/.test(s) ? s : s + '.';
  }

  /**
   * Les noms qui comptent un avis (le nombre du point), selon sa sorte.
   * @param {object} p  un avis du registre
   * @param {{nomEquipe?:Function, nomService?:Function, libelle?:Function}} o  de quoi nommer
   * @returns {string[]}
   */
  function nomsDe(p, o = {}) {
    const s = sorte(p), equipe = o.nomEquipe || (x => x), service = o.nomService || (x => x), libelle = o.libelle || (x => x);
    const un = x => (x ? [String(x)] : []);
    switch (s.objet) {
      case 'equipe': return un(p.equipe ? equipe(p.equipe) || prefixe(p.titre) : prefixe(p.titre));
      case 'service': return un(p.service ? service(p.service) : entreGuillemets(p.titre));
      case 'services': return (p.nomsServices || []).map(String);
      case 'commandes': return (p.classes || []).map(c => String(libelle(c)));
      case 'commande': return un(p.commande ? libelle(p.commande) : '');
      case 'absentes': return (p.absentes || []).map(String);
      case 'voulu': return un(p.voulu);
      case 'import': return un(p.importCode);
      case 'compagnie': return un(p.compagnie);
      case 'prefixe': return un(prefixe(p.titre));
      case 'guillemets': return un(entreGuillemets(p.titre));
      case 'doublon': return un(String(p.titre || '').split(' est préparée deux fois')[0]);
      case 'inconnue': { const m = /compagnie jamais vue : (.+?) —/.exec(String(p.titre || '')); return un(m ? m[1] : ''); }
      case 'chemin': return un(entreGuillemets(p.titre) || prefixe(p.titre));
      case 'mois': return un(nomDuMois(String(p.cle || '').split(':')[1] || ''));
      case 'noms': return (p.noms || []).map(String);
      default: return [];
    }
  }

  /** Le constat d'un point : nommé s'il n'a qu'un objet et que la phrase tient en moins de douze mots ; sinon compté ;
   *  sans objet nommé, la phrase de la sorte pour ce cas (`aucun`), s'il y en a une. */
  function constatDe(s, p, noms, n) {
    if (s.fixe) return couper(s.fixe(p));
    if (!noms.length && s.aucun) return s.aucun(p);
    if (noms.length === 1 && s.un) { const t = s.un(noms[0], p); if (nMots(t) <= MOTS_DU_CONSTAT) return t; }
    return s.compte ? s.compte(Math.max(1, n)) : couper(p.titre);
  }

  /**
   * Les rangées de la liste du panneau, pour un avis : une par service d'une étape qui en nomme plusieurs (chacun son
   * bouton, `k`), sinon une, avec le texte d'avant (titre et détail).
   * @returns {Array<{i:number, k:number|null, nom:string, texte:string}>}  `k` : le bouton de l'avis qu'elle porte (`null` :
   *   tous ses boutons, ses gestes et « C'est voulu »).
   */
  function rangeesDe(p, i) {
    const services = p.etape ? (p.services || []).filter(x => x != null) : [];
    if (services.length) return services.map((id, k) => ({ i, k: services.length > 1 ? k : 0, nom: String((p.nomsServices || [])[p.services.indexOf(id)] || id), texte: '' }));
    const titre = String(p.titre || '').trim();
    return [{ i, k: null, nom: '', texte: p.detail ? titre + (/[.!?…]$/.test(titre) ? ' ' : '. ') + p.detail : titre }];
  }

  /**
   * Le registre en points, du bloquant à l'information, dans l'ordre de leur premier avis.
   * @param {Array} liste  le registre (`OrlyAvis.lister`)
   * @param {{nomEquipe?:Function, nomService?:Function, libelle?:Function}} [o]
   * @returns {Array<{cle:string, niveau:string, genre:string, constat:string, conseil:string, n:number, avis:number[],
   *   rangees:Array, precisions:string[]}>}
   *   avis : les rangs, dans le registre, de ses avis (le premier mène au premier objet) ; n : son nombre d'objets ;
   *   rangees : la liste du panneau ; precisions : le détail d'une étape dont la liste est faite de services.
   */
  function points(liste, o = {}) {
    const parCle = new Map(), out = [];
    (liste || []).forEach((p, i) => {
      if (!p) return;
      const cle = p.niveau + '|' + genre(p);
      if (!parCle.has(cle)) { const pt = { cle, niveau: p.niveau, genre: genre(p), avis: [], noms: [], rangees: [], precisions: [] }; parCle.set(cle, pt); out.push(pt); }
      const pt = parCle.get(cle);
      pt.avis.push(i);
      pt.noms.push(...nomsDe(p, o));
      const r = rangeesDe(p, i);
      pt.rangees.push(...r);
      if (r.length && r[0].k !== null && p.detail) pt.precisions.push(String(p.detail));
    });
    return out.map(pt => {
      const p = liste[pt.avis[0]], s = sorte(p), noms = [...new Set(pt.noms.filter(Boolean))];
      const n = noms.length || pt.avis.length;
      const conseil = typeof s.conseil === 'function' ? s.conseil(p) : String(s.conseil || '');
      return { cle: pt.cle, niveau: pt.niveau, genre: pt.genre, constat: constatDe(s, p, noms, n), conseil, n, noms, avis: pt.avis, rangees: pt.rangees, precisions: pt.precisions };
    });
  }

  /** Un point groupé : plusieurs avis, ou une étape qui nomme plusieurs services. Ses objets se règlent par la liste. */
  const estGroupe = pt => pt.avis.length > 1 || pt.rangees.length > 1;

  const api = { MOT, nMots, MOTS_DU_CONSTAT, SORTES, CHAMPS_BLOQUANTS, genre, sorte, nomsDe, rangeesDe, points, estGroupe, prefixe, natureDuLien, couper, nomDuMois };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyConstats = api;
})(typeof window !== 'undefined' ? window : globalThis);
