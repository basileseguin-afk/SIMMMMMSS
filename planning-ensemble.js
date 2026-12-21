/* ==========================================================================
 *  LE PLANNING, D'ABORD TOUTE L'UNITÉ (version 1, correction 18 b — README,
 *  « Lire le plan rejoué et le planning »)
 *  ------------------------------------------------------------------------
 *  Ce que le planning des équipes (planning-vue.js) montre, avant de le
 *  dessiner :
 *  — un jour de travail à la fois : les jours qui ont des lots, celui qu'on
 *    ouvre (le plus de lots), le cadre d'un jour (du premier début de lot
 *    moins 30 min à la dernière fin plus 30 min), l'échelle qui remplit la
 *    largeur (une heure fait au moins 40 px) ;
 *  — les lignes : un service par ligne, dans l'ordre des chemins, avec ses
 *    équipes qui ont des lots ce jour-là ; les services et les équipes sans
 *    lot, à part (« Sans lot ce jour ») ; un shift d'un robot sans lot reste
 *    avec les autres shifts de son robot (évolution 52 c) ;
 *  — le résumé d'un service (pic, heure du pic, présents, occupation, heures
 *    sup), lu dans les indicateurs et les réponses ;
 *  — le temps sans travail avant le premier lot d'une équipe, et ce qu'elle
 *    attendait (les réponses, correction 18 a) ;
 *  — la largeur de la colonne des noms, jusqu'à 260 px ;
 *  — pour le panneau d'une barre (évolution 29 c) : les classes de ses
 *    commandes, ce qu'il a attendu et qui, les heures supplémentaires de
 *    l'équipe.
 *  Rien n'est calculé ici : on lit le résultat du moteur, ses indicateurs
 *  (moteur/indicateurs.js) et les réponses (moteur/reponses.js). Sans
 *  navigateur : tout se teste sous Node.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const P = () => (enNode ? require('./moteur/production.js') : root.MoteurProduction);
  const SV = () => (enNode ? require('./synthese-vue.js') : root.OrlySyntheseVue);

  const JOUR = 1440, EPS = 1e-9;
  /** Le cadre d'un jour : 30 min avant le premier lot, 30 min après le dernier. */
  const MARGE = 30;
  /** « Un jour » : une heure fait au moins 40 px ; « 6 h » : 160 px par heure ; « Toute la chaîne » : jamais moins de 4 px. */
  const PX_HEURE_JOUR = 40, PX_HEURE_SIX = 160, PX_HEURE_MIN = 4;
  /** La colonne des noms : de 160 à 260 px, selon le nom le plus long. */
  const NOMS_MIN = 160, NOMS_MAX = 260;
  /** La clé du groupe des équipes sans lot (aucun service ne porte ce nom). */
  const SANS_LOT = '§sans-lot';
  /** Une équipe qui n'a pas de lot à elle : la mise à disposition, l'appui, le handling attendent autre chose que leur amont. */
  const SANS_ATTENTE = new Set(['dispo', 'appui', 'handling']);

  const fini = x => Number.isFinite(x);
  /** Un lot de l'équipe : pas le repère d'une mise à disposition, et il a commencé. */
  const estUnLot = l => !l.dispo && fini(l.debut);
  /** Le lot tel que l'équipe l'a tenu (évolution 18) : d'un lavage par vol passé en relais, ou arrêté, sa part — son début, sa fin. */
  const tenu = (l, a) => { if (!Array.isArray(l.parts)) return l; const p = l.parts.find(x => x.atelier === a.id); return p ? { ...l, debut: p.debut, fin: p.fin } : null; };
  const lotsDe = a => (a.lots || []).map(l => tenu(l, a)).filter(l => l && estUnLot(l));
  /** Le jour de travail d'une équipe (0 : le jour des vols), celui de son poste. */
  const jourDeLEquipe = a => +a.jour || 0;
  const finDe = l => (fini(l.fin) ? l.fin : l.debut);

  /** Un nombre de personnes, à la française : un chiffre après la virgule au plus. */
  const nombre = x => String(Math.round(x * 10) / 10).replace('.', ',');
  /** Le mot d'un jour de travail, pour son onglet : « J−2 », « veille », « jour des vols », « J+1 ». */
  const motDuJour = j => (j === 0 ? 'jour des vols' : j === -1 ? 'veille' : 'J' + (j > 0 ? '+' : '−') + Math.abs(j));

  /* ---- un jour à la fois ------------------------------------------------------------ */

  /** Les jours de travail qui ont des lots, du premier au dernier : [{ jour, lots, equipes }] — `equipes` : celles qui y ont un lot. */
  function joursAvecLots(r) {
    const par = new Map();
    for (const a of (r && r.ateliers) || []) {
      const n = lotsDe(a).length; if (!n) continue;
      const j = jourDeLEquipe(a), x = par.get(j) || { jour: j, lots: 0, equipes: 0 };
      x.lots += n; x.equipes++; par.set(j, x);
    }
    return [...par.values()].sort((p, q) => p.jour - q.jour);
  }
  /** Le jour à ouvrir : celui qui a le plus de lots ; à égalité, le premier. Null sans lot. */
  function jourAOuvrir(r) {
    let mieux = null;
    for (const x of joursAvecLots(r)) if (!mieux || x.lots > mieux.lots) mieux = x;
    return mieux ? mieux.jour : null;
  }
  /**
   * Le jour à montrer (correction 23 a) : celui que l'utilisateur a choisi (`voulu`), tant que la journée a des lots ce
   * jour-là ; sinon — ou sans choix — celui qui a le plus de lots. Le choix n'est pas perdu : une journée qui a de
   * nouveau des lots ce jour-là y revient.
   */
  function jourAMontrer(r, voulu) {
    return voulu != null && joursAvecLots(r).some(x => x.jour === voulu) ? voulu : jourAOuvrir(r);
  }
  /**
   * Le cadre d'un jour de travail : du premier début de lot de ses équipes moins 30 min à leur dernière fin plus 30 min (un lot
   * pas fini compte à son début). Null si ce jour n'a pas de lot.
   */
  function cadreDuJour(r, jour) {
    const lots = ((r && r.ateliers) || []).filter(a => jourDeLEquipe(a) === jour).flatMap(lotsDe);
    if (!lots.length) return null;
    return { t0: Math.min(...lots.map(l => l.debut)) - MARGE, t1: Math.max(...lots.map(finDe)) + MARGE };
  }
  /**
   * La largeur d'une heure, en pixels. « Un jour » remplit la largeur visible, sans descendre sous 40 px par heure (au-delà,
   * on fait défiler) ; « 6 h » : 160 px ; « Toute la chaîne » tient dans la largeur.
   */
  function pxParHeure(zoom, largeur, t0, t1) {
    if (zoom === 'six') return PX_HEURE_SIX;
    const heures = Math.max(1 / 60, (t1 - t0) / 60);
    return zoom === 'jour' ? Math.max(PX_HEURE_JOUR, largeur / heures) : Math.max(PX_HEURE_MIN, largeur / Math.max(1, heures));
  }

  /* ---- les lignes ------------------------------------------------------------------- */

  /**
   * Les lignes du planning pour un jour de travail (`jour` null : tous les jours, pour « Toute la chaîne »), dans l'ordre des
   * services donné (`ordre`, de l'amont vers l'aval) :
   *   services : [{ service, nom, equipes, lots }] — les services dont une équipe a un lot ce jour-là, avec ces équipes ;
   *   sansLot  : [{ service, nom, equipe }] — les équipes de ce jour sans lot (une mise à disposition, une équipe sans
   *              commande), services entiers compris ; elles se rangent en bas, sous une ligne repliée.
   * Un shift d'un robot sans lot ce jour-là (évolution 52 c) reste à sa place, avec les autres shifts du même robot, quand
   * l'un d'eux a un lot ce jour-là : dans les équipes de son service, dans l'ordre du résultat (les shifts d'un robot se
   * suivent), et non dans `sansLot`. Les autres équipes sans lot ne bougent pas.
   */
  function lignes(r, jour, ordre, nomService) {
    const nom = id => (nomService ? nomService(id) : id) || id;
    const du = ((r && r.ateliers) || []).filter(a => jour == null || jourDeLEquipe(a) === jour);
    const rang = new Map((ordre || []).map((s, i) => [s, i])), place = s => (rang.has(s) ? rang.get(s) : Infinity);
    const ids = [...new Set(du.map(a => a.service))].sort((p, q) => place(p) - place(q));
    // Les robots dont un shift a un lot ce jour-là : leurs shifts sans lot restent avec eux.
    const robots = new Set(du.filter(a => a.shift && lotsDe(a).length).map(a => a.shift.equipe));
    const aSaPlace = a => lotsDe(a).length > 0 || !!(a.shift && robots.has(a.shift.equipe));
    const services = [], sansLot = [];
    for (const s of ids) {
      const toutes = du.filter(a => a.service === s), avec = toutes.filter(aSaPlace);
      if (avec.length) services.push({ service: s, nom: nom(s), equipes: avec, lots: avec.reduce((n, a) => n + lotsDe(a).length, 0) });
      for (const a of toutes) if (!aSaPlace(a)) sansLot.push({ service: s, nom: nom(s), equipe: a });
    }
    return { services, sansLot };
  }
  /** Un shift d'un robot sans lot, à sa place parmi les shifts de son robot (évolution 52 c) : sa ligne le dit d'un mot. */
  const shiftSansLot = a => !!(a && a.shift) && !lotsDe(a).length;

  /* ---- le résumé d'un service ------------------------------------------------------- */

  /** Une heure d'un jour de travail, en clair : « 09:15 », « veille 21:00 » hors du jour affiché. */
  const heureDuJour = (t, jour, affiche) => (jour === affiche ? '' : motDuJour(jour) + ' ') + P().hhmm(((t % JOUR) + JOUR) % JOUR);

  /**
   * Le résumé d'un service pour un jour de travail, lu dans sa ligne des indicateurs (`k.services`) et dans sa fin (les
   * réponses, `rep.fins`) : { jour, pic, a, presents, occupation, heuresSup } — `a` : l'heure du pic sur l'horloge de son jour ;
   * `heuresSup` en minutes × personnes. Null si la ligne n'existe pas.
   */
  function resume(k, rep, service, jour) {
    const s = ((k && k.services) || []).find(x => x.service === service && x.jour === jour);
    if (!s) return null;
    const fin = ((rep && rep.fins && rep.fins.services) || []).find(x => x.service === service && x.jour === jour);
    const pic = s.picAuTravail && fini(s.picAuTravail.personnes) ? s.picAuTravail : null, pres = s.picPresents && fini(s.picPresents.personnes) ? s.picPresents : null;
    return { jour, pic: pic ? pic.personnes : null, a: pic && pic.personnes > 0 ? pic.debut : null, presents: pres ? pres.personnes : null,
      occupation: fini(s.occupation) ? s.occupation : null, heuresSup: fin && fin.heuresSup && fini(fin.heuresSup.total) ? fin.heuresSup.total : null };
  }
  /** « pic au travail / présents », pour la ligne repliée : « 6 / 8 » ; « — » sans mesure. */
  function motsDuPic(x) {
    if (!x || x.pic == null) return '—';
    return nombre(x.pic) + (x.presents == null ? '' : ' / ' + nombre(x.presents));
  }
  /**
   * Le résumé en une phrase, entière (au survol de la ligne du service, et dans son panneau de détail) : « pic 6 au travail
   * à 09:15, 8 présents · occupation 72 % · heures sup 1 h 20 (personnes × heures) ». `affiche` : le jour affiché (le mot du
   * jour n'est dit que pour un autre jour).
   */
  function phraseDuResume(x, affiche) {
    if (!x) return '';
    const duree = m => P().dureeLisible(m), jour = affiche == null || x.jour !== affiche ? motDuJour(x.jour) + ' — ' : '';
    const pic = x.pic == null ? 'travail sans objet' : x.pic > 0 ? 'pic ' + nombre(x.pic) + ' au travail à ' + P().hhmm(x.a) : 'personne au travail';
    return jour + [pic + (x.presents == null ? '' : ', ' + nombre(x.presents) + (x.presents >= 2 ? ' présents' : ' présent')),
      x.occupation == null ? null : 'occupation ' + Math.round(x.occupation * 100) + ' %',
      x.heuresSup == null ? null : x.heuresSup > EPS ? 'heures sup ' + duree(x.heuresSup) + ' (personnes × heures)' : 'aucune heure sup'].filter(Boolean).join(' · ');
  }

  /* ---- avant le premier lot --------------------------------------------------------- */

  /**
   * Le temps sans travail avant le premier lot, par équipe : Map id → { de, a, minutes, attendait } — de son arrivée au début
   * de son premier lot, sur l'horloge ; `attendait` : ce qu'elle attendait, en mots (« attend l'ouverture de …, à 07:00 »,
   * « attend …, jusqu'à 07:00 », « attend son matériel »), lu dans les réponses (`rep.sansTravail`), ou null. Une mise à
   * disposition, une équipe d'appui et le handling n'ont pas de bande : ils n'attendent pas un amont.
   */
  function avantLePremierLot(r, rep) {
    const attendus = new Map();
    for (const s of (rep && rep.sansTravail && rep.sansTravail.services) || []) for (const a of s.attendait || []) attendus.set(a.equipe, a);
    const out = new Map();
    for (const v of (r && r.ateliers) || []) {
      if (SANS_ATTENTE.has(v.type) || !fini(v.debutPoste)) continue;
      const l = lotsDe(v).reduce((m, x) => (!m || x.debut < m.debut - EPS ? x : m), null);
      if (!l || !(l.debut - v.debutPoste >= 1 - EPS)) continue;
      const a = attendus.get(v.id);
      out.set(v.id, { de: v.debutPoste, a: l.debut, minutes: l.debut - v.debutPoste, attendait: a && SV() && SV().motsDeLAttendu ? SV().motsDeLAttendu(a) : null });
    }
    return out;
  }
  /** L'infobulle de la bande : sa durée, et ce que l'équipe attendait. */
  function motsDAvant(x) {
    return 'Sans travail avant le premier lot : ' + P().dureeLisible(x.minutes) + ' (de ' + P().hhmm(x.de) + ' à ' + P().hhmm(x.a) + ')' + (x.attendait ? '\nL’équipe ' + x.attendait + '.' : '');
  }

  /* ---- la colonne des noms ---------------------------------------------------------- */

  /**
   * « 2 pers. », le nombre de personnes d'une équipe. Une équipe aidée par le temps libre d'un robot à shifts (évolution
   * 47 c) : « 5 pers. (6 sans le robot) » — ses personnes calculées, l'aide prévue déduite, et sans elle ; aidée par deux
   * robots ou plus : « (6 sans l'aide) ». `r` : le résultat (ses `effectifs`).
   */
  const motsDesPersonnes = (a, r) => {
    const n = +a.personnes || 0, e = r && r.effectifs && r.effectifs[a.id];
    return nombre(n) + ' pers.' + (e && Number.isInteger(e.sansAide) && e.sansAide > n ? ' (' + nombre(e.sansAide) + ' ' + motSansAide(e) + ')' : '');
  };
  /** « sans le robot » ; l'aide de deux robots ou plus : « sans l'aide » — les mots de la Synthèse. */
  const motSansAide = e => SV().motSansAide(e);

  /* ---- l'aide et les arrêts (évolution 47 d) ------------------------------------------ */

  /**
   * Les relevés de l'aide d'une équipe (le moteur les garde hors du résultat qu'on lit ou qu'on garde) : celle qu'elle a
   * reçue (`aidesRecues`), ou donnée (`donnees` : `aidesDonnees`) — une entrée par personne, { personne, de, nom, robot,
   * vers, debut, fin } ; seules celles qui ont duré. [] sans relevé (un résultat relu d'un fichier, par exemple).
   */
  const aidesDe = (v, donnees) => ((v && v[donnees ? 'aidesDonnees' : 'aidesRecues']) || []).filter(x => fini(x.debut) && fini(x.fin) && x.fin > x.debut + EPS);
  /** Les morceaux de temps que des relevés couvrent, réunis : [{ de, a }], dans l'ordre. */
  function couverts(liste) {
    const out = [];
    for (const x of liste.slice().sort((p, q) => p.debut - q.debut)) {
      const d = out[out.length - 1];
      if (d && x.debut <= d.a + EPS) d.a = Math.max(d.a, x.fin); else out.push({ de: x.debut, a: x.fin });
    }
    return out;
  }
  /** Le plus de personnes présentes en même temps parmi des relevés. */
  function auPlus(liste) {
    const pts = liste.flatMap(x => [[x.debut, 1], [x.fin, -1]]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    let n = 0, m = 0;
    for (const [, d] of pts) { n += d; m = Math.max(m, n); }
    return m;
  }
  const noms = l => [...new Set(l)];
  /**
   * L'aide qu'une équipe donne, en morceaux : [{ de, a, personnes, vers }] — `vers` : les services aidés (leurs ids), dans
   * l'ordre où l'aide y arrive. `aidees` : les vues de l'unité (le service de chaque équipe aidée).
   */
  function aideDonnee(v, aidees) {
    const x = aidesDe(v, true), service = id => ((aidees || []).find(a => a.id === id) || {}).service || id;
    return couverts(x).map(m => {
      const dans = x.filter(h => h.debut < m.a - EPS && h.fin > m.de + EPS);
      return { ...m, personnes: auPlus(dans), vers: noms(dans.slice().sort((p, q) => p.debut - q.debut).map(h => service(h.vers))) };
    });
  }
  /** L'aide qu'une équipe reçoit : { personnes (au plus en même temps), des (la première arrivée), noms, robot }, ou null. */
  function aideRecue(v) {
    const x = aidesDe(v);
    if (!x.length) return null;
    return { personnes: auPlus(x), des: Math.min(...x.map(h => h.debut)), noms: noms(x.map(h => h.nom)), robot: x.every(h => h.robot) };
  }
  /** « + 6 du robot » ; d'autres équipes : « + 6 en renfort ». */
  const motsDeLAideRecue = x => (x ? '+ ' + nombre(x.personnes) + (x.robot ? ' du robot' : ' en renfort') : '');
  /** Les renforts présents pendant un lot : { n (personnes distinctes), noms (leurs équipes) }. */
  function renfortsDuLot(l, a) {
    const x = aidesDe(a).filter(h => h.debut < finDe(l) - EPS && h.fin > l.debut + EPS);
    return { n: new Set(x.map(h => h.personne)).size, noms: noms(x.map(h => h.nom)) };
  }
  /** Les arrêts d'une ligne sous son minimum pendant un lot ou avant lui (le moteur les garde hors du résultat). */
  const arretsDuLot = l => ((l && l.arrets) || []).filter(x => fini(x.de) && fini(x.a) && x.a > x.de + EPS);
  /** « Arrêtée de 10:30 à 10:57 : 3 personnes pour un minimum de 4 ». */
  const motsDeLArret = x => 'Arrêtée de ' + P().hhmm(x.de) + ' à ' + P().hhmm(x.a) + ' : ' + personnes(x.personnes) + ' pour un minimum de ' + nombre(x.minimum);
  /**
   * L'attente de l'amont d'un lot (la bande fine) : son attente, moins ses arrêts sous le minimum, qui y sont comptés — sauf
   * sur un lot qui n'a pas pu tourner (`arretsHorsAttente`) : son attente ne les compte pas.
   */
  const attenteAmont = l => Math.max(0, (+l.attente || 0) - (l.arretsHorsAttente ? 0 : arretsDuLot(l).reduce((n, x) => n + (x.a - x.de), 0)));
  /** La ligne d'un robot à shifts a fini : l'heure, sur la ligne du shift qui a fait son dernier vol ; sinon null. */
  function ligneFinieSur(a) {
    if (!a || !a.shift || !fini(a.ligneFinie)) return null;
    const tient = (a.lots || []).some(l => (l.parts || []).some(p => p.atelier === a.id && Math.abs(p.fin - a.ligneFinie) < 1e-6));
    return tient ? a.ligneFinie : null;
  }
  /**
   * La largeur de la colonne des noms : celle du texte le plus long, de 160 à 260 px. `textes` : [{ texte, taille, marge }] —
   * `marge` : ce qui entoure le texte (retrait, pastille, personnes) ; `mesurer(texte, taille)` rend une largeur en pixels.
   */
  function largeurDesNoms(textes, mesurer) {
    const besoin = Math.max(0, ...(textes || []).map(t => Math.ceil(mesurer(t.texte, t.taille || 13)) + (t.marge || 0)));
    return Math.max(NOMS_MIN, Math.min(NOMS_MAX, besoin));
  }

  /* ---- les courbes, en petit --------------------------------------------------------- */

  /**
   * Le chemin en escalier d'une série de créneaux ({ debut, valeurs }, pas `pas`, décalée de `decalage` minutes : le jour de
   * travail) entre `t0` et `t1` : chaque créneau à plat. `x(t)` et `y(v)` rendent des pixels. '' hors du cadre.
   */
  function escalier(serie, decalage, x, y, t0, t1, pas) {
    const pts = [];
    (serie.valeurs || []).forEach((v, i) => {
      const a = Math.max(t0, serie.debut + decalage + i * pas), b = Math.min(t1, serie.debut + decalage + (i + 1) * pas);
      if (b > a) pts.push([x(a), y(v)], [x(b), y(v)]);
    });
    return pts.length ? 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') : '';
  }

  /* ---- le panneau d'une barre (évolution 29 c) ----------------------------------------- */

  /** Les classes dans l'ordre de la légende : Équipage, Économie, Premium, Business, repas spéciaux ; puis les catégories. */
  const ORDRE_CABINES = ['CREW', 'YC', 'PC', 'BC', 'SPML'];
  const rangCabine = c => { const i = ORDRE_CABINES.indexOf(c); return i < 0 ? ORDRE_CABINES.length : i; };
  function trierCabines(liste) {
    return [...new Set(liste)].sort((p, q) => rangCabine(p) - rangCabine(q) || (p < q ? -1 : p > q ? 1 : 0));
  }
  /** La classe d'une commande (« NORD/BC » : BC), lue dans le résultat (`cabines` : id → classe), sinon dans son nom. */
  const cabineDe = (id, cabines) => (cabines && cabines.get(id)) || String(id).slice(String(id).lastIndexOf('/') + 1) || null;
  /** Les classes des commandes d'un résultat : Map id → classe. */
  const cabinesDe = r => new Map(((r && r.classes) || []).filter(c => c && c.id != null && c.cabine).map(c => [c.id, c.cabine]));
  /** Les classes d'un lot, dans l'ordre de la légende ; [] sans commande (le lavage d'un vol). */
  const cabinesDuLot = (l, cabines) => trierCabines((l.classes || []).map(id => cabineDe(id, cabines)).filter(Boolean));

  /** « 2 personnes », « 1 personne ». */
  const personnes = n => nombre(+n || 0) + (+n >= 2 ? ' personnes' : ' personne');
  /**
   * « De 06:00 à 09:10, 2 personnes » : le lot tel que l'équipe l'a tenu, et ses personnes ; aidée, ses renforts nommés
   * (évolution 47 d) : « De 10:00 à 11:15, 3 personnes + 2 renforts (Robot) ».
   */
  const motsDuLot = (l, a) => {
    const R = renfortsDuLot(l, a);
    return 'De ' + P().hhmm(l.debut) + ' à ' + P().hhmm(finDe(l)) + ', ' + personnes(a.personnes)
      + (R.n ? ' + ' + nombre(R.n) + (R.n > 1 ? ' renforts' : ' renfort') + ' (' + R.noms.join(', ') + ')' : '');
  };

  /**
   * Ce qu'un lot a attendu, sa bande fine (`attente`) : de `debut − attente` à `debut`. Le service attendu : celui du lot d'un
   * autre service qui porte une de ses commandes et finit le dernier avant qu'il commence, pendant l'attente ; sinon null
   * (une lecture du résultat, comme la bande d'avant le premier lot). Le lavage d'un vol attend, lui, son tour. Null sans
   * attente.
   */
  function attenteDuLot(l, a, r) {
    // L'amont seul (évolution 47 d) : un arrêt sous le minimum se dit à part.
    const attente = attenteAmont(l);
    if (!(attente >= 0.5) || !fini(l.debut)) return null;
    const de = l.debut - l.attente, cl = new Set(l.classes || []);
    let amont = null;
    if (!l.retourVol && cl.size) for (const x of (r && r.lots) || []) {
      if (x.service === a.service || x.dispo || !fini(x.fin) || x.fin > l.debut + EPS || !(x.classes || []).some(c => cl.has(c))) continue;
      if (!amont || x.fin > amont.fin + EPS) amont = x;
    }
    return { de, a: de + attente, minutes: attente, service: amont && amont.fin > de + EPS ? amont.service : null, lavage: !!l.retourVol,
      materiel: Math.min(attente, +l.attenteMateriel || 0) };
  }
  /** « Attend Cuisine 20 min, de 07:20 à 07:40 » ; « Le retour attend 5 min avant son lavage, de … à … ». */
  function motsDeLAttente(x, nomService) {
    const d = P().dureeLisible(x.minutes), quand = ', de ' + P().hhmm(x.de) + ' à ' + P().hhmm(x.a);
    const dont = x.materiel >= 0.5 ? ', dont ' + P().dureeLisible(x.materiel) + ' pour son matériel' : '';
    if (x.lavage) return 'Le retour attend ' + d + ' avant son lavage' + quand;
    return 'Attend ' + (x.service ? ((nomService ? nomService(x.service) : x.service) || x.service) + ' ' : '') + d + quand + dont;
  }

  /**
   * Les heures supplémentaires d'une équipe : après la fin de sa présence, `heuresSup` minutes par personne ;
   * { de, a, minutes, personnes, total } — `total` en minutes × personnes. Null sans heure sup.
   */
  function heuresSupDe(a) {
    const hs = +a.heuresSup || 0;
    if (!(hs >= 0.5) || !fini(a.debutPoste) || !fini(a.presence)) return null;
    const de = a.debutPoste + a.presence, n = +a.personnes || 0;
    return { de, a: de + hs, minutes: hs, personnes: n, total: fini(a.heuresSupPersonnes) ? a.heuresSupPersonnes : hs * n };
  }
  /** « De 14:00 à 14:40, 2 personnes : 1 h 20 (personnes × heures) » ; sans heure sup, une phrase. */
  function motsDesSup(x) {
    if (!x) return 'Aucune heure supplémentaire.';
    return 'De ' + P().hhmm(x.de) + ' à ' + P().hhmm(x.a) + ', ' + personnes(x.personnes) + ' : ' + P().dureeLisible(x.total) + ' (personnes × heures)';
  }

  const api = { MARGE, PX_HEURE_JOUR, PX_HEURE_SIX, NOMS_MIN, NOMS_MAX, SANS_LOT, estUnLot, lotsDe, jourDeLEquipe, nombre, motDuJour, joursAvecLots, jourAOuvrir, jourAMontrer, cadreDuJour,
    pxParHeure, lignes, shiftSansLot, heureDuJour, resume, motsDuPic, phraseDuResume, avantLePremierLot, motsDAvant, motsDesPersonnes, largeurDesNoms, escalier,
    ORDRE_CABINES, trierCabines, cabinesDe, cabinesDuLot, personnes, motsDuLot, attenteDuLot, motsDeLAttente, heuresSupDe, motsDesSup,
    motSansAide, aidesDe, couverts, auPlus, aideDonnee, aideRecue, motsDeLAideRecue, renfortsDuLot, arretsDuLot, motsDeLArret, attenteAmont, ligneFinieSur };
  if (enNode) module.exports = api;
  else root.OrlyPlanningEnsemble = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
