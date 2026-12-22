/* ==========================================================================
 *  ATELIERS DE TRAVAIL — saisie et planning
 *  ------------------------------------------------------------------------
 *  Interface du modèle décrit dans docs/MODELE_ATELIERS.md. Ne calcule rien :
 *  tout le calcul est dans moteur/production.js. Ce fichier saisit, affiche,
 *  et enregistre.
 * ==========================================================================*/
(function (root) {
  'use strict';

  // Dans Node (le banc d'essai relit une sauvegarde : moteur/journee.js), les
  // modules se chargent ; dans la page, ils sont déjà là.
  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const P = enNode ? require('./moteur/production.js') : root.MoteurProduction;
  const PC = enNode ? require('./mots/parcours.js') : root.OrlyParcours;
  // L'assemblage du calcul (moteur/journee.js), le même que celui du banc d'essai.
  // Pris à la demande : il relit lui-même ce fichier pour valider une sauvegarde.
  const J = () => (enNode ? require('./moteur/journee.js') : root.OrlyJournee);
  // Évolution 19 (a) : les messages du moteur, avec les mots de la page (le moteur, lui, ne change pas).
  const MM = () => (enNode ? require('./mots-moteur.js') : root.OrlyMotsMoteur);
  /** Les réglages qui ne jouent pas (jouent.js) : l'import d'un classeur garde ceux qu'il ne porte pas. */
  const JOUENT = () => (enNode ? require('./jouent.js') : root.OrlyJouent);
  // La liste des compagnies (évolution 26 b) : sans ce module, l'unité d'avant.
  const CO = () => root.OrlyCompagnies || (enNode ? require('./compagnies.js') : null);
  // La chaîne manuelle (évolution 42) : son genre, et son passage par le classeur des équipes.
  const CM = () => (enNode ? require('./chaine-manuelle.js') : root.OrlyChaineManuelle);
  // Les shifts d'une équipe Robot (évolution 47) : gardés dans leur propre entrée (shifts.js) ; sans ce module, aucun.
  const SH = () => (enNode ? require('./shifts.js') : root.OrlyShifts || null);
  // Réunir deux équipes de robot de la même ligne en une, à shifts (évolution 47 e) : un point de « Contrôles » et son geste.
  const RR = () => (enNode ? require('./robots-reunir.js') : root.OrlyRobotsReunir || null);
  /** Le choix « Chaîne manuelle » de la fiche : une équipe qui prépare, marquée `tapis` (décision du 10/12). */
  const CHOIX_CHAINE = 'chaine-manuelle';
  const estChaine = a => !!a && a.type === 'manuel' && a.tapis === true;
  /** L'exemple de la règle ⚡ (évolution 50 e) : avec la compagnie qui a le plus de vols ce jour-là ; sans vol, sans nom. */
  const exempleCondition = cie => (cie
    ? `Par exemple : une personne au montage ${cie} seulement les jours où ${cie} a au moins 6 vols ; sinon, elle rejoint le montage général`
    : 'Par exemple : une personne au montage d’une compagnie seulement les jours où elle a au moins 6 vols ; sinon, elle rejoint le montage général');
  /* Ce que dit le « title » de ses deux bornes : moins de douze mots chacun, ce que la borne fait à la chaîne. */
  // Évolution 45 (b) : ses renforts comptent dans son minimum (décision du 10/12).
  const AIDE_MIN_CHAINE = 'Sous ce nombre, renforts compris, la chaîne ne tourne pas.';
  const AIDE_POSTES_CHAINE = 'L’effectif calculé et les renforts s’arrêtent là ; vide : aucune limite.';
  const NOMS_DES_GENRES = { manuel: 'équipe qui prépare', [CHOIX_CHAINE]: 'chaîne manuelle', robot: 'robot', lavage: 'lavage (plonge)',
    dispo: 'mise à disposition', handling: 'handling (par vol)', appui: 'hors tunnel, hors chemin' };
  /** La notification d'un changement de genre qui entre dans la chaîne manuelle, ou qui en sort (avant le changement). */
  const direGenre = (a, v) => ('Type : ' + (NOMS_DES_GENRES[v] || v) + '. '
    + (v === CHOIX_CHAINE ? 'Son minimum pour tourner est à saisir.' : Number.isInteger(a.personnesMin) && v !== 'robot' ? 'Son minimum pour tourner est retiré.' : '')).trim();
  /** « 2 réglages hors classeur gardés. » : les réglages qui ne jouent pas ici, que le classeur ne porte pas, gardés de la
   *  page (une notification de moins de 12 mots, évolution 46 a) ; rien, si rien n'est gardé. */
  const direGardes = gardes => (!gardes.length ? '' : ' ' + gardes.length + (gardes.length > 1 ? ' réglages hors classeur gardés.' : ' réglage hors classeur gardé.'));
  /** « J », « J-1 », « J+1 » : un décalage en jours, écrit comme on le dit. */
  const jourEcrit = j => (j > 0 ? 'J+' + j : j < 0 ? 'J' + j : 'J');
  /* La plonge lave ce qui revient des vols : son jour se compte depuis
   * l'arrivée des retours (J), pas depuis le départ (retour d'usage du 05/10). */
  const JOURS_PLONGE = [[-1, 'Veille de l’arrivée (J-1)'], [0, 'Jour d’arrivée des retours (J)'], [1, 'Lendemain de l’arrivée (J+1)']];
  /** Les postes de travail d'une équipe dans la vue en direct (évolution 16 c), et leurs libellés. */
  const POSTES_DIRECT = ['tables', 'trolleys', 'machine', 'rayonnages', 'aucun'];
  const LIBELLES_POSTES = { tables: 'des tables', trolleys: 'des trolleys', machine: 'une machine', rayonnages: 'des rayonnages', aucun: 'aucun' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const uid = () => 'at-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  const clone = x => JSON.parse(JSON.stringify(x));
  /** Un pictogramme de icones.js (exporter, importer, annuler…), au lieu d'un caractère. */
  const pic = (nom, classe) => (root.OrlyIcones ? root.OrlyIcones.ico(nom, classe) : '');
  /**
   * La notification du handling mis en place (« Mettre en place le handling », « Passer au handling par vol », « L’ajouter
   * aux N chemins… ») : une phrase juste dans chaque cas, en moins de 12 mots (évolution 43, PROMPT 46a d 1). Le geste
   * « Passer au handling par vol » de « Contrôles » dit la même phrase que la carte du handling (évolution 45 d) ; avant,
   * 18 mots (« … deviennent une seule équipe Handling, qui charge les vols ; ajoutée à N autres chemins. »).
   * @param {{converties?:number, serviceCree?:boolean, cree?:boolean, chemins?:number}} r ce que rend `brancherHandling()`
   */
  function phraseDuHandling(r) {
    const n = r.chemins || 0, aux = ' à ' + n + (n > 1 ? ' chemins.' : ' chemin.');
    if (r.converties) return r.converties + (r.converties > 1 ? ' anciennes équipes deviennent' : ' ancienne équipe devient')
      + ' une équipe Handling' + (n ? ', ajoutée' + aux : ' par vol.');
    if (r.serviceCree) return 'Service et équipe Handling créés' + (n ? ', ajoutés' + aux : '.');
    if (r.cree) return 'Équipe Handling créée' + (n ? ', ajoutée' + aux : '.');
    return n ? 'Handling ajouté' + aux : 'Le handling est déjà sur chaque chemin.';
  }
  /** « Trier par », dans « Détails › Commandes » (prompt 45b b) : les clés de resultats-vue.js `trier`, dans cet ordre. */
  const TRIS_REPAS = [['marge', 'marge'], ['avant', 'prête avant'], ['a', 'prête à'], ['nom', 'commande']];
  /** Une heure en 24 h (champs.js, étape 7) : un champ texte, plus le champ natif
   *  qui s'affichait « 04:00 AM » selon la langue du navigateur. */
  const HEURE = 'type="text" data-heure inputmode="numeric" maxlength="8" placeholder="hh:mm" autocomplete="off" spellcheck="false"';
  /** Un champ et son unité, dans le champ, à droite (étape 7) : « 3 pers. », « 480 min ». */
  const avecUnite = (champ, unite) => `<span class="champ-unite">${champ}<span class="unite">${unite}</span></span>`;

  const CLE = 'ory-ateliers-v1';

  /* ----------------------------------------------------------------------
   *  Validation du fichier enregistré. Refuse en bloc plutôt que de charger
   *  à moitié : une saisie perdue est pire qu'une saisie refusée.
   * --------------------------------------------------------------------*/
  function minutesPropres(a, lots) {
    const dedans = new Set(lots.flat()), m = {};
    for (const [k, v] of Object.entries((a && a.minutes) || {}))
      if (dedans.has(k) && Number.isFinite(+v) && v !== null && v !== '' && +v >= 0) m[k] = Math.round(+v * 10) / 10;
    return Object.keys(m).length ? { minutes: m } : {};
  }

  /** Les débits propres d'un robot, commande par commande, bornés à ses commandes. */
  function debitsPropres(a, lots) {
    const siennes = new Set(lots.flat()), d = {};
    for (const [k, v] of Object.entries((a && a.debits) || {})) if (siennes.has(k) && Number.isFinite(+v) && +v > 0) d[k] = Math.min(100000, +v);
    return Object.keys(d).length ? { debits: d } : {};
  }

  /** Les heures d'une mise à disposition ouverte comme une boutique (07:00–18:00), s'il y en a. */
  function ouvertureDe(a) {
    const o = a.permanent !== false && a.ouverture;
    if (!o) return {};
    const de = String(o.de ?? ''), fin = String(o.a ?? '');
    P.minutes(de); P.minutes(fin);
    if (P.minutes(de) === P.minutes(fin)) throw new Error((a.nom || 'Équipe') + ' : ouverture et fermeture à la même heure.');
    return { ouverture: { de, a: fin } };
  }

  /** Les vagues d'une mise à disposition, triées ; sans liste, son heure seule. */
  function vaguesDe(a, jour) {
    const brut = Array.isArray(a.vagues) && a.vagues.length ? a.vagues : [{ debut: a.debut ?? '06:00', jour }];
    const vues = new Map();
    for (const v of brut.slice(0, 12)) {
      const debut = String((v && v.debut) ?? '06:00'); P.minutes(debut);
      const j = Number.isInteger(+v.jour) ? Math.max(-7, Math.min(0, +v.jour)) : 0;
      vues.set(j * 1440 + P.minutes(debut), { debut, jour: j });
    }
    return [...vues].sort((x, y) => x[0] - y[0]).map(x => x[1]);
  }

  /** Les réglages d'un handling, bornés. Sans durée saisie : 30 min par vol. */
  /** Les lignes de la planche retour : vol, compagnie, heure d'arrivée à l'unité, jour, et le détail des classes s'il est connu. */
  function plancheDe(brut) {
    return (Array.isArray(brut) ? brut : []).slice(0, 2000).map(l => {
      const heure = String((l && l.heure) ?? '').trim();
      P.minutes(heure);   // une heure illisible refuse la saisie, plutôt que d'être oubliée en silence
      const out = { vol: String((l && l.vol) ?? '').trim().slice(0, 40), cie: String((l && l.cie) ?? '').trim().toUpperCase().slice(0, 40),
        heure, jour: Number.isInteger(+l.jour) ? Math.max(-3, Math.min(0, +l.jour)) : 0 };
      for (const k of ['bc', 'pc', 'yc', 'crew', 'spml']) if (Number.isFinite(+l[k]) && +l[k] > 0 && l[k] !== '' && l[k] !== null) out[k] = Math.round(+l[k]);
      return out;
    });
  }

  /** Des durées par compagnie (« * » pour toutes), en minutes. */
  function dureesDe(a, defaut, champ = 'durees') {
    const durees = {};
    const brut = a[champ] && typeof a[champ] === 'object' && !Array.isArray(a[champ]) ? a[champ] : (defaut === undefined ? {} : { [P.TOUTES]: defaut });
    for (const [k, v] of Object.entries(brut).slice(0, 300)) {
      const cie = k === P.TOUTES ? k : String(k).trim().toUpperCase().slice(0, 40);
      if (!cie || v === '' || v === null || !Number.isFinite(+v)) continue;
      durees[cie] = Math.max(0, Math.min(1440, Math.round(+v * 10) / 10));
    }
    return durees;
  }
  const cies = l => [...new Set((Array.isArray(l) ? l : []).map(x => String(x).trim().toUpperCase().slice(0, 40)).filter(Boolean))].slice(0, 100);

  function handlingDe(a) {
    const durees = dureesDe(a, 30);
    const n = parseInt(a.simultanes, 10), av = a.avance === '' || a.avance === null || a.avance === undefined ? NaN : +a.avance;
    const ch = a.chauffeurs || {}, entier = (v, d) => { const x = parseInt(v, 10); return Number.isInteger(x) && x > 0 ? Math.min(20, x) : d; };
    // Les chauffeurs, par créneaux horaires du jour J (retour d'usage du 28/09).
    const creneaux = (Array.isArray(a.creneaux) ? a.creneaux : []).slice(0, 24).map(c => {
      const de = String((c && c.de) ?? '04:00'), fin = String((c && c.a) ?? '12:00'); P.minutes(de); P.minutes(fin);
      // Le véhicule du créneau, pour le handling 24 h/24 : un petit camion (« vl ») ; sinon un gros.
      return { de, a: fin, n: Math.max(0, Math.min(200, parseInt(c && c.n, 10) || 0)), ...(c && c.type === 'vl' ? { type: 'vl' } : {}) };
    });
    return {
      durees,
      longs: cies(a.longs),
      chauffeurs: { long: entier(ch.long, 2), court: entier(ch.court, 1), ...chauffeursCalculesDe(ch) },
      creneaux,
      // Le camion : aller jusqu'à l'avion et retour à l'unité (par compagnie,
      // « * » pour toutes), combien de vols il charge, combien il y en a.
      allers: dureesDe(a, undefined, 'allers'),
      retours: dureesDe(a, undefined, 'retours'),
      volsParCamion: entier(a.volsParCamion, 1),
      // Par compagnie (« * » : toutes) ; sans valeur propre, « vols par camion ».
      volsCamion: Object.fromEntries(Object.entries(dureesDe(a, undefined, 'volsCamion')).map(([k, v]) => [k, Math.max(1, Math.min(10, Math.round(v)))])),
      camions: Math.max(0, Math.min(200, parseInt(a.camions, 10) || 0)),
      simultanes: Number.isInteger(n) && n > 0 ? Math.min(50, n) : 1,
      avance: Number.isFinite(av) ? Math.max(0, Math.min(1440, Math.round(av))) : P.AVANCE_HANDLING,
      compagnies: cies(a.compagnies),
      ...handling24hDe(a)
    };
  }
  /** Les chauffeurs calculés au plus juste (banc d'essai, docs/BANC_ESSAI.md § 4) : le mode et
   *  ses réglages, gardés seulement saisis. Sans eux, les créneaux saisis (« saisis »). */
  function chauffeursCalculesDe(ch) {
    const out = {};
    if (ch.mode === 'calcules') out.mode = 'calcules';
    if (ch.selonPreparation === true) out.selonPreparation = true;
    const saisi = (v, min, max) => (v === '' || v === null || v === undefined || !Number.isFinite(+v) ? null : Math.max(min, Math.min(max, Math.round(+v))));
    for (const [k, min, max] of [['pasDebut', 5, 720], ['retardPauseMax', 0, 240], ['iterationsMax', 0, 20]]) {
      const x = saisi(ch[k], min, max); if (x !== null) out[k] = x;
    }
    // Des heures de début fixes (un roulement 3 × 8…) : HH:MM, dans l'ordre, sans doublon.
    if (Array.isArray(ch.debutsPossibles)) {
      const l = [...new Set(ch.debutsPossibles.slice(0, 96).map(x => String(x ?? '').trim()).filter(Boolean).map(x => { P.minutes(x); return x; }))]
        .sort((x, y) => P.minutes(x) - P.minutes(y));
      if (l.length) out.debutsPossibles = l;
    }
    return out;
  }
  /** Le handling 24 h/24 (banc d'essai, docs/BANC_ESSAI.md § 3) : des tournées
   *  qui chargent puis déchargent. Chaque réglage n'est gardé que saisi : un
   *  état d'avant se relit tel quel, le handling comme avant. */
  function handling24hDe(a) {
    const out = {};
    if (a.handling24h === true) out.handling24h = true;
    // Par compagnie (« * » : les autres) : l'escale, la préparation et le vidage au quai, le déchargement ; le quai en plus
    // par vol de plus dans une tournée, charger et décharger en VL (évolution 8).
    for (const m of ['escale', 'quaiDepart', 'dechargement', 'quaiRetour', 'quaiParVol', 'dureesVL', 'dechargementVL']) { const d = dureesDe(a, undefined, m); if (Object.keys(d).length) out[m] = d; }
    // Les vols qu'une tournée en VL sert au plus, par compagnie (évolution 8) ; sans valeur, comme en gros camion.
    const volsVL = Object.fromEntries(Object.entries(dureesDe(a, undefined, 'volsVL')).map(([k, v]) => [k, Math.max(1, Math.min(20, Math.round(v)))]));
    if (Object.keys(volsVL).length) out.volsVL = volsVL;
    // Les compagnies servies en petit camion (VL) ; les autres vont en gros camion.
    const vl = cies(a.vl); if (vl.length) out.vl = vl;
    // Les compagnies dont chaque avion est déchargé puis chargé dans la même visite (évolution 8).
    const echange = cies(a.echange); if (echange.length) out.echange = echange;
    // Une compagnie en VL à partir d'une heure (HH:MM, l'heure du départ) : avant, en gros camion.
    const des = {};
    for (const [k, v] of Object.entries(a.vlDes && typeof a.vlDes === 'object' && !Array.isArray(a.vlDes) ? a.vlDes : {}).slice(0, 100)) {
      const cie = String(k).trim().toUpperCase().slice(0, 40), h = String(v ?? '').trim();
      if (!cie || cie === P.TOUTES || !h) continue;
      const m = P.minutes(h);   // une heure illisible est refusée
      if (m < 0 || m >= 1440) throw new Error('VL à partir de : une heure de 00:00 à 23:59');
      des[cie] = P.hhmm(m);
    }
    if (Object.keys(des).length) out.vlDes = des;
    const saisi = (v, min, max) => (v === '' || v === null || v === undefined || !Number.isFinite(+v) ? null : Math.max(min, Math.min(max, Math.round(+v))));
    for (const [k, min, max] of [['entreAvions', 0, 240], ['dechargementsParTournee', 1, 10], ['margeDepart', 0, 720], ['margeEscaleCourte', 0, 720], ['delaiArrivee', 0, 240]]) {
      const x = saisi(a[k], min, max); if (x !== null) out[k] = x;
    }
    // La flotte de petits camions (celle des gros : `camions`) ; 0, sans limite, ne se garde pas.
    const vlx = saisi(a.camionsVL, 0, 200); if (vlx) out.camionsVL = vlx;
    return out;
  }

  /* La nature d'une case change : ce qui n'a plus de sens s'efface. */
  function typer(a, v) {
    // La chaîne manuelle (évolution 42) : une équipe qui prépare, marquée. La choisir pose la marque, sans minimum pour
    // tourner — il se saisit, jamais un défaut ; la quitter retire la marque et son minimum, qui n'a de sens que pour elle.
    const chaine = v === CHOIX_CHAINE, etait = estChaine(a);
    if (chaine) v = 'manuel';
    if (chaine !== etait) delete a.personnesMin;
    if (chaine) a.tapis = true; else delete a.tapis;
    a.type = v;
    // Les postes de travail (renforts, évolution 5) : à la main ou au robot seulement.
    if (v !== 'manuel' && v !== 'robot') { delete a.personnesMax; delete a.ordreSouple; }
    // La condition sur le sale (évolution 6) ou sur le retard ne vaut que pour une plonge ; la règle ⚡, que pour une équipe qui prépare.
    if (a.condition && conditionDePlonge(a.condition) !== (v === 'lavage')) delete a.condition;
    if (v === 'handling') { a.jour = 0; delete a.debit; delete a.personnesMin; delete a.tunnels; delete a.minutes; delete a.materiel; a.lots = []; Object.assign(a, handlingDe(a)); return; }
    delete a.durees; delete a.simultanes; delete a.avance; delete a.compagnies;
    if (v === 'robot') { a.debit = a.debit || 320; a.personnesMin = a.personnesMin === undefined ? 1 : a.personnesMin; }
    else if (v === 'lavage') { delete a.debit; delete a.personnesMin; a.lots = []; }
    // Hors tunnel, hors flux : ni commandes, ni tunnels ; des heures par vol (06/10), gardées en minutes.
    else if (v === 'appui') { delete a.debit; delete a.personnesMin; delete a.tunnels; delete a.minutes; delete a.fusion; delete a.condition; a.lots = []; a.minutesVol = a.minutesVol || {}; }
    // Une mise à disposition ne fabrique rien : ses lignes, son
    // effectif et ses arrêts n'ont plus de sens, on les efface.
    else if (v === 'dispo') {
      delete a.debit; delete a.personnesMin; delete a.tunnels;
      a.lots = []; a.pauses = []; a.personnes = 0;
      if (a.permanent === undefined) a.permanent = true;
    }
    else { delete a.debit; if (!chaine) delete a.personnesMin; }
  }

  /** Les catégories propres à un service (l'armement : trolleys bar, thé/café…),
   *  avec leurs minutes par vol selon la compagnie (« * » : toutes ; saisies en heures). Bornées. */
  function categoriesDe(brut) {
    const out = {};
    if (!brut || typeof brut !== 'object' || Array.isArray(brut)) return out;
    for (const [service, liste] of Object.entries(brut).slice(0, 100)) {
      if (!Array.isArray(liste)) continue;
      const vus = new Set();
      // Une seule case par compagnie : un seul réglage par service.
      out[String(service).slice(0, 160)] = liste.slice(0, 1).filter(k => k && typeof k === 'object').map(k => {
        const id = String(k.id ?? '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40);
        const minutes = {};
        for (const [cie, v] of Object.entries(k.minutes && typeof k.minutes === 'object' ? k.minutes : {}).slice(0, 300)) {
          const c = cie === '*' ? '*' : String(cie).trim().toUpperCase().slice(0, 40);
          if (c && v !== null && v !== '' && Number.isFinite(+v) && +v >= 0) minutes[c] = Math.round(+v * 10) / 10;
        }
        // Une compagnie sans armement n'a rien à régler (08/10) : ni chemin, ni équipe, pas de case.
        return { id, nom: String(k.nom ?? id).slice(0, 80) || id, minutes };
      }).filter(k => k.id && !vus.has(k.id) && vus.add(k.id));
    }
    return out;
  }

  /** Une condition de plonge : sur le sale à une heure (évolution 6), ou sur le retard que le matin n'absorbe pas. */
  const conditionDePlonge = k => !!k && (k.mesure === 'sale' || k.mesure === 'absorbable');

  /** La règle ⚡ d'une équipe (voir moteur : appliquerConditions), bornée. Seules
   *  les équipes qui préparent des commandes (à la main ou au robot) en portent une. */
  function conditionDe(a, type) {
    const k = a.condition;
    if (!k || typeof k !== 'object') return {};
    // Une plonge qui ne vient que s'il reste du sale (banc d'essai, évolution 6) : à l'heure `a` (sans
    // elle, son début), au moins `seuil` unités en attente (sans lui, 1). Gardés une fois saisis.
    // Ou que si l'équipe du matin ne peut pas absorber le retard (correction du banc d'essai) :
    // `equipe`, celle qui doit l'absorber ; sans elle, la plonge du service qui commence le plus tôt.
    if (type === 'lavage') {
      if (k.mesure === 'absorbable') return { condition: { mesure: 'absorbable', ...(typeof k.equipe === 'string' && k.equipe ? { equipe: k.equipe } : {}) } };
      if (k.mesure !== 'sale') return {};
      let heure = null;
      try { if (typeof k.a === 'string' && k.a.trim()) { P.minutes(k.a.trim()); heure = k.a.trim(); } } catch (e) { heure = null; }
      const seuil = +k.seuil, saisi = k.seuil !== undefined && k.seuil !== null && k.seuil !== '' && Number.isFinite(seuil) && seuil >= 0;
      return { condition: { mesure: 'sale', ...(heure ? { a: heure } : {}), ...(saisi ? { seuil: Math.min(999999, Math.round(seuil * 100) / 100) } : {}) } };
    }
    if (type !== 'manuel' && type !== 'robot') return {};
    const seuil = Math.round(+k.seuil);
    if (!(seuil >= 1)) return {};
    const cie = String(k.cie ?? '*').trim().toUpperCase().slice(0, 40) || '*';
    return { condition: { cie, seuil: Math.min(seuil, 99999), mesure: k.mesure === 'repas' ? 'repas' : 'vols',
      sinon: typeof k.sinon === 'string' ? k.sinon : '',
      // Ses personnes : vers l'équipe qui reprend (rien), une autre (`renfort`), ou nulle part (`absorbe`).
      ...(k.absorbe ? { absorbe: true } : typeof k.renfort === 'string' && k.renfort && k.renfort !== k.sinon ? { renfort: k.renfort } : {}) } };
  }

  /** Une présence : des minutes (de 30 à 1 440, en nombre ou en chiffres), ou « HH:MM » ; sinon NaN. */
  function minutesDePresence(v) {
    if (v === null || v === undefined || v === '') return NaN;
    const s = typeof v === 'string' ? v.trim() : null, m = s !== null ? /^(\d{1,2})[:hH]([0-5]\d)$/.exec(s) : null;
    const n = m ? +m[1] * 60 + +m[2] : s !== null && /^\d+$/.test(s) ? +s : typeof v === 'number' ? Math.round(v) : NaN;
    return Number.isFinite(n) && n >= 30 && n <= 1440 ? n : NaN;
  }
  /** Une présence lue d'un fichier : absente (vide), ou lisible ; illisible, le fichier est refusé en la nommant. */
  function presenceLue(v, ou) {
    if (v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v))) return NaN;
    const n = minutesDePresence(v);
    if (!Number.isFinite(n)) throw new Error(ou + ' : « ' + v + ' » n’est pas une présence (HH:MM ou des minutes, de 00:30 à 24:00).');
    return n;
  }
  /** « 07:30 », « 24:00 » : une présence, en heures (pas « J+1 00:00 »). */
  const heureDePresence = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  /** L'encadrement saisi d'un service : un nombre de personnes (l'ancienne forme, gardée telle quelle), ou { personnes, presence, presenceContrat }. */
  function encadrementValide(x, ou = 'encadrement') {
    const objet = !!x && typeof x === 'object' && !Array.isArray(x), n = Math.round(+(objet ? x.personnes : x));
    if (!(Number.isFinite(n) && n > 0)) return null;
    const personnes = Math.min(99, n), presence = objet ? presenceLue(x.presence, ou + ', présence') : NaN;
    const contrat = objet ? presenceLue(x.presenceContrat, ou + ', présence au contrat') : NaN;
    if (!Number.isFinite(presence) && !Number.isFinite(contrat)) return personnes;
    return { personnes, ...(Number.isFinite(presence) ? { presence } : {}), ...(Number.isFinite(contrat) ? { presenceContrat: contrat } : {}) };
  }

  function valider(brut) {
    if (!brut || brut.schema !== 'ory-ateliers' || brut.version !== 1 || !Array.isArray(brut.ateliers))
      throw new Error('Fichier d’équipes v1 attendu.');
    // Une case par service et par commande : plusieurs milliers pour une grosse unité.
    if (brut.ateliers.length > 5000) throw new Error('Maximum 5000 équipes.');
    const ids = new Set();
    const ateliers = brut.ateliers.map(a => {
      if (!a || typeof a !== 'object') throw new Error('Équipe invalide.');
      const id = typeof a.id === 'string' && a.id ? a.id : uid();
      if (ids.has(id)) throw new Error('Identifiant d’équipe en double.');
      ids.add(id);
      const nom = String(a.nom ?? '').slice(0, 160);
      const service = String(a.service ?? '').slice(0, 160);
      const type = ['robot', 'lavage', 'dispo', 'handling', 'appui'].includes(a.type) ? a.type : 'manuel';
      P.minutes(a.debut ?? '06:00');
      // Le handling travaille le jour J des vols : jamais la veille. La plonge
      // se règle sur l'arrivée des retours (05/10) : la veille, le jour même ou
      // le lendemain de leur arrivée (J-1, J, J+1).
      const jour = type === 'handling' ? 0 : !Number.isInteger(a.jour) ? 0
        : type === 'lavage' ? Math.max(-1, Math.min(1, a.jour)) : type === 'appui' ? Math.max(-7, Math.min(1, a.jour)) : Math.max(-7, Math.min(0, a.jour));
      const personnes = Number.isInteger(a.personnes) ? Math.max(0, Math.min(999, a.personnes)) : 1;
      const pauses = (Array.isArray(a.pauses) ? a.pauses : []).slice(0, 12).map(p => {
        P.minutes(p.de); P.minutes(p.a); return { de: String(p.de), a: String(p.a) };
      });
      // Le handling charge des vols : il n'a pas de liste de commandes.
      const lots = (Array.isArray(a.lots) && type !== 'handling' ? a.lots : []).slice(0, 200)
        .map(l => (Array.isArray(l) ? l : l && l.classes) || [])
        .map(l => [...new Set(l.map(String))].slice(0, 200));
      return {
        id, nom, service, type, debut: String(a.debut ?? '06:00'), jour, personnes, pauses, lots,
        // Un poste : pauses automatiques et durée de présence. Désactivable
        // pour une équipe qui ne suit pas la règle commune. La présence n'est
        // retenue QUE si on l'a fixée : sans elle, l'atelier suit le réglage
        // général, et changer la règle commune déplace tout le monde.
        regime: { actif: a.regime ? a.regime.actif !== false : true,
                  ...(Number.isFinite(+(a.regime || {}).presence) ? { presence: +a.regime.presence } : {}) },
        // Sa présence au contrat (banc d'essai, évolution 11 e) : au-delà, chaque personne fait des heures sup d'office, chaque jour.
        ...(Number.isFinite(presenceLue(a.presenceContrat, 'Équipe « ' + nom + ' », présence au contrat')) ? { presenceContrat: presenceLue(a.presenceContrat, '') } : {}),
        ...(a.materiel === 'consomme' ? { materiel: 'consomme' } : {}),
        // Son poste de travail dans la vue en direct (évolution 16 c) : des tables, des trolleys, une machine, des
        // rayonnages, ou aucun. Un réglage d'affichage : il ne change aucun calcul. Sans lui, le défaut de la vue.
        ...(POSTES_DIRECT.includes(a.poste) ? { poste: a.poste } : {}),
        // L'effectif saisi à la main avant que le calcul ne le remplace (05/10) :
        // cocher « Effectif constant » le retrouve.
        // L'atelier unique d'un service, pour certaines compagnies (07/10).
        ...(type === 'manuel' && a.parCompagnie ? { parCompagnie: true,
          compagnies: [...new Set((Array.isArray(a.compagnies) ? a.compagnies : []).map(c => String(c).trim().toUpperCase().slice(0, 40)).filter(Boolean))].slice(0, 200) } : {}),
        // Son effectif, autrement que son service (06/10) : 'fixe' ou 'calcule' ; absent, comme le service.
        ...((type === 'manuel' || type === 'appui') && ['fixe', 'calcule', 'impose'].includes(a.effectif) ? { effectif: a.effectif } : {}),
        // Un robot (banc d'essai, évolution 9) : calculé d'après le barème de son service, ou constant (saisi).
        ...(type === 'robot' && ['fixe', 'calcule'].includes(a.effectif) ? { effectif: a.effectif } : {}),
        ...((type === 'manuel' || type === 'appui' || type === 'robot') && Number.isInteger(a.personnesSaisies) ? { personnesSaisies: Math.max(0, Math.min(999, a.personnesSaisies)) } : {}),
        // Fait aussi l'étape d'avant, à la chaîne (retour d'usage du 29/09) : le
        // service de cette étape. Une équipe qui prépare seulement, et pas le sien.
        ...(type === 'manuel' && typeof a.fusion === 'string' && a.fusion && a.fusion.length <= 160 && a.fusion !== service ? { fusion: a.fusion } : {}),
        // Les homme-minutes fixées dans la case, commande par commande ; sans
        // elles, celles du barème importé. Seules les commandes qu'elle prépare.
        ...minutesPropres(a, lots),
        // Ne travaille que si une compagnie a assez de vols ce jour-là (règle ⚡).
        ...conditionDe(a, type),
        // Ses postes de travail (banc d'essai, évolution 5) : elle ne reçoit pas de renfort au-delà. Gardés une fois saisis.
        ...((type === 'manuel' || type === 'robot') && Number.isInteger(a.personnesMax) && a.personnesMax > 0 ? { personnesMax: Math.min(999, a.personnesMax) } : {}),
        // L'ordre de ses lots (correction 6) : souple (true) ou strict (false) pour elle ; sans lui, la règle du modèle.
        ...((type === 'manuel' || type === 'robot') && typeof a.ordreSouple === 'boolean' ? { ordreSouple: a.ordreSouple } : {}),
        // Une chaîne manuelle (évolution 42) : une équipe qui prépare, marquée `tapis`, et son minimum pour tourner tel
        // que l'utilisateur l'a saisi — jamais un défaut : sans lui, elle reste à compléter (un point de « Contrôles »).
        ...(type === 'manuel' && a.tapis === true ? { tapis: true, ...(Number.isInteger(a.personnesMin) ? { personnesMin: Math.max(0, a.personnesMin) } : {}) } : {}),
        ...(type === 'robot' ? {
          debit: Number.isFinite(a.debit) ? Math.max(1, a.debit) : 320,
          personnesMin: Number.isInteger(a.personnesMin) ? Math.max(0, a.personnesMin) : 1,
          // La ligne robot est partagée par les cases Robot du service ; une case
          // « ligne propre » a sa machine. Les arrêts de la ligne (12:15–13:00…).
          ...(a.lignePropre ? { lignePropre: true } : {}),
          ...(Array.isArray(a.arretsLigne) && a.arretsLigne.length ? { arretsLigne: a.arretsLigne.slice(0, 12).map(x => {
            P.minutes(x.de); P.minutes(x.a); return { de: String(x.de), a: String(x.a) };
          }) } : {}),
          // Le débit de chaque commande sur le robot (plateaux/h) ; sans lui, celui du robot.
          ...debitsPropres(a, lots)
        } : {}),
        ...(type === 'lavage' ? {
          // Le débit de l'ENSEMBLE : ce qui est partagé entre les lignes les
          // bride toutes. Zéro ou absent = aucun plafond.
          plafond: Number.isFinite(+a.plafond) ? Math.max(0, +a.plafond) : 0,
          // Par vol (retour d'usage du 28/09) : un tunnel lave un vol en la durée de sa compagnie.
          // Au débit, ces durées ne jouent pas : elles sont gardées, pas effacées (évolution 19 b) — le calcul ne les lit pas.
          ...(a.parVol ? { parVol: true, durees: dureesDe(a, 30) } : Object.keys(dureesDe(a)).length ? { durees: dureesDe(a) } : {}),
          // Le débit d'une plonge est la somme de ses tunnels : on garde la
          // liste, pas le total, sinon on ne saurait plus d'où il vient.
          tunnels: (Array.isArray(a.tunnels) ? a.tunnels : [{ nom: 'Tunnel 1', debit: 300 }])
            .slice(0, 20).map((t, i) => ({
              nom: String(t.nom ?? ('Tunnel ' + (i + 1))).slice(0, 80),
              debit: Number.isFinite(+t.debit) ? Math.max(0, +t.debit) : 300,
              // Un tunnel que personne ne tient ne tourne pas : l'effectif de
              // l'équipe décide combien tournent vraiment.
              personnes: Number.isInteger(+t.personnes) ? Math.max(0, Math.min(99, +t.personnes)) : 1,
              actif: t.actif !== false,
              // Plonge par vol : combien de fois plus vite qu'un tunnel normal (1 : pas retenu).
              ...(Number.isFinite(+t.vitesse) && +t.vitesse > 0 && +t.vitesse !== 1 ? { vitesse: Math.min(10, Math.round(+t.vitesse * 100) / 100) } : {})
            }))
        } : {}),
        // L'équipe hors tunnel : ses minutes par vol, par compagnie (« * » : toutes).
        ...(type === 'appui' ? { minutesVol: Object.fromEntries(Object.entries(a.minutesVol && typeof a.minutesVol === 'object' ? a.minutesVol : {})
          .map(([k, x]) => [String(k).trim().toUpperCase().slice(0, 40), +x]).filter(([k, x]) => k && Number.isFinite(x) && x >= 0).map(([k, x]) => [k, Math.min(1440, x)]).slice(0, 200)) } : {}),
        // Une mise à disposition est permanente sauf si on lui donne une heure.
        ...(type === 'dispo' ? { permanent: a.permanent !== false, vagues: vaguesDe(a, jour), ...ouvertureDe(a) } : {}),
        // Le handling : une durée par vol et par compagnie, combien de vols à la
        // fois, et pas plus de `avance` minutes avant le départ.
        ...(type === 'handling' ? handlingDe(a) : {})
      };
    }).map(a => (a.type === 'dispo' && a.vagues.length ? { ...a, debut: a.vagues[0].debut, jour: a.vagues[0].jour } : a));
    // Une règle ⚡ renvoie vers une équipe du même service qui existe ; sinon elle ne tient pas.
    const parId = new Map(ateliers.map(a => [a.id, a]));
    for (const a of ateliers) {
      if (!a.condition || a.condition.mesure === 'sale') continue;
      // L'équipe qui doit absorber le retard : une autre plonge du même service ; sinon, celle par défaut.
      if (a.condition.mesure === 'absorbable') {
        const d = parId.get(a.condition.equipe);
        if ('equipe' in a.condition && (!d || d.id === a.id || d.type !== 'lavage' || d.service !== a.service)) delete a.condition.equipe;
        continue;
      }
      const vers = parId.get(a.condition.sinon);
      if (!vers || vers.id === a.id || vers.service !== a.service) { delete a.condition; continue; }
      if (a.condition.renfort && (!parId.has(a.condition.renfort) || a.condition.renfort === a.id)) delete a.condition.renfort;
    }
    // Ce que l'utilisateur retire du programme, et ce qu'il y ajoute. Le
    // programme de vols reste la source ; ces deux listes le corrigent.
    const exclues = [...new Set((Array.isArray(brut.exclues) ? brut.exclues : []).map(String))].slice(0, 500);
    // Une compagnie × classe déclarée à la main ne porte QUE son identité.
    // Les passagers, le nombre de vols et l'échéance viennent du programme de
    // vols importé : les ressaisir serait ouvrir la porte à deux vérités.
    const ajoutees = (Array.isArray(brut.ajoutees) ? brut.ajoutees : []).slice(0, 500).map(c => {
      const cie = String(c.cie ?? '').trim().toUpperCase().slice(0, 40);
      const cabine = P.CABINES.includes(c.cabine) ? c.cabine : 'YC';
      if (!cie) throw new Error('Une compagnie × classe ajoutée doit nommer sa compagnie.');
      return { cie, cabine };
    });
    const m = brut.materiel || {};
    const materiel = {
      actif: m.actif === true,
      // Par classe, en unités PAR VOL. `unitesDe` convertit aussi l'ancienne
      // saisie, qui comptait par passager.
      unites: P.unitesDe(m),
      stockInitial: Number.isFinite(+m.stockInitial) ? Math.max(0, Math.round(+m.stockInitial)) : 0,
      delaiRetour: Number.isFinite(+m.delaiRetour) ? Math.max(0, Math.round(+m.delaiRetour)) : 30,
      // D'où viennent les retours à la plonge : les lignes RET du programme, les
      // départs de la veille (J+1), ou la planche retour du handling (Vols › Planche retour).
      retours: P.sourceRetours(m),
      planche: plancheDe(m.planche),
      // Le sale de la veille (banc d'essai, évolution 6) : un nombre d'unités, ou les vols que la journée
      // d'avant n'a pas lavés ({ vol, cie, unites }). Gardé une fois saisi.
      ...saleInitialDe(m.saleInitial)
    };
    // Le chemin de chaque classe. Une sauvegarde d'avant les parcours reçoit
    // les parcours types ; une liste vidée exprès reste vide.
    const { parcours, parcoursCabine, parcoursClasse } = PC.validerParcours(brut);
    // Les changements d'organisation déjà faits une fois (ex. « robot-eco ») :
    // ils ne se refont pas à chaque ouverture.
    const migrations = [...new Set((Array.isArray(brut.migrations) ? brut.migrations : []).map(String))].slice(0, 50);
    const categories = categoriesDe(brut.categories);
    // L'effectif de chaque service : constant (« fixe ») ou calculé d'après les
    // homme-minutes (« calcule »). Absent : le choix par défaut (effectifConstant).
    const effectifs = Object.fromEntries(Object.entries(brut.effectifs && typeof brut.effectifs === 'object' ? brut.effectifs : {})
      .filter(([k, x]) => k && k.length <= 160 && (x === 'fixe' || x === 'calcule' || x === 'impose')).slice(0, 500));
    // Les superviseurs / coordinateurs de chaque service (06/10) : hors production,
    // ils serviront à relier l'unité au budget quotidien.
    // Avec leur présence et leur présence au contrat (banc d'essai, évolution 11 e) : { personnes, presence, presenceContrat }.
    const encadrement = Object.fromEntries(Object.entries(brut.encadrement && typeof brut.encadrement === 'object' ? brut.encadrement : {})
      .map(([k, x]) => [String(k).slice(0, 160), encadrementValide(x, 'Encadrement de « ' + String(k).slice(0, 160) + ' »')]).filter(([k, x]) => k && x !== null).slice(0, 500));
    // Les services qui travaillent en même temps qu'un autre (08/10) : { cuisine chaude: cuisine }.
    const paralleles = Object.fromEntries(Object.entries(brut.paralleles && typeof brut.paralleles === 'object' ? brut.paralleles : {})
      .map(([k, x]) => [String(k).slice(0, 160), String(x ?? '').slice(0, 160)]).filter(([k, x]) => k && x && k !== x).slice(0, 100));
    const polyvalence = polyvalenceDe(brut.polyvalence);
    // Les cabines dont un service prépare les repas spéciaux (banc d'essai, évolution 7) : { service: ['BC', 'PC'] } ;
    // un service absent les prépare toutes. Gardées une fois réglées.
    const spmlCabines = Object.fromEntries(Object.entries(brut.spmlCabines && typeof brut.spmlCabines === 'object' && !Array.isArray(brut.spmlCabines) ? brut.spmlCabines : {})
      .filter(([k, x]) => k && k.length <= 160 && Array.isArray(x)).slice(0, 300).map(([k, x]) => [k, ['BC', 'PC', 'YC'].filter(c => x.includes(c))]));
    // La part de surface de chaque service dans la vue en direct (évolution 16 a), en % : { service: part }. Un réglage
    // d'affichage : il ne change aucun calcul. Sans lui (une sauvegarde d'avant), la vue prend ses défauts.
    const surfaces = Object.fromEntries(Object.entries(brut.surfaces && typeof brut.surfaces === 'object' && !Array.isArray(brut.surfaces) ? brut.surfaces : {})
      .filter(([k, x]) => k && k.length <= 160 && (typeof x === 'number' || (typeof x === 'string' && x.trim() !== '')) && Number.isFinite(+x) && +x > 0 && +x <= 100).slice(0, 500)
      .map(([k, x]) => [k, Math.round(+x * 10) / 10]).filter(([, x]) => x > 0));
    // Le service dont un service partage la zone, dans la vue en direct (évolution 20 a) : { service: service }. Un réglage
    // d'affichage : il ne change aucun calcul. Sans lui (une sauvegarde d'avant), chaque service a sa zone. Une boucle se
    // relit telle quelle : le site ne la joue pas, et la nomme (moteur/site.js).
    const partages = Object.fromEntries(Object.entries(brut.partages && typeof brut.partages === 'object' && !Array.isArray(brut.partages) ? brut.partages : {})
      .filter(([k, x]) => k && k.length <= 160 && typeof x === 'string' && x !== '' && x.length <= 160 && x !== k).slice(0, 500));
    // Où se range ce qui attend le chargement, dans la vue en direct (évolution 20 c) : { service du handling: service } —
    // la zone du service choisi, au lieu du quai. Un réglage d'affichage : il ne change aucun calcul. Sans lui (une
    // sauvegarde d'avant), au quai. Il ne joue que pour un service qui a une équipe de handling (moteur/site.js).
    const attentes = Object.fromEntries(Object.entries(brut.attentes && typeof brut.attentes === 'object' && !Array.isArray(brut.attentes) ? brut.attentes : {})
      .filter(([k, x]) => k && k.length <= 160 && typeof x === 'string' && x !== '' && x.length <= 160 && x !== k).slice(0, 500));
    // Le poste de travail que chaque service donne à ses équipes, dans la vue en direct (correction 21 c) : { service:
    // poste }. Il vaut pour les équipes du service qui n'ont pas leur propre réglage. Un réglage d'affichage : il ne
    // change aucun calcul. Sans lui (une sauvegarde d'avant), chaque équipe a le sien ou le défaut.
    const postes = Object.fromEntries(Object.entries(brut.postes && typeof brut.postes === 'object' && !Array.isArray(brut.postes) ? brut.postes : {})
      .filter(([k, x]) => k && k.length <= 160 && POSTES_DIRECT.includes(x)).slice(0, 500));
    // Les services qui ont des rayonnages dans leur zone, dans la vue en direct (évolution 20 d) : { service: true }. Un
    // réglage d'affichage : il ne change aucun calcul. Sans lui (une sauvegarde d'avant), seul le magasin en a — il en a
    // toujours : rien à garder pour lui.
    const rayonnages = Object.fromEntries(Object.entries(brut.rayonnages && typeof brut.rayonnages === 'object' && !Array.isArray(brut.rayonnages) ? brut.rayonnages : {})
      .filter(([k, x]) => k && k.length <= 160 && k !== 'magasin' && x === true).slice(0, 500));
    // La disposition du site dans la vue en direct (évolution 20 b) : des colonnes de zones et des rangées du bas, que
    // l'utilisateur règle dans « Disposer les zones ». Un réglage d'affichage : il ne change aucun calcul. Sans elle (une
    // sauvegarde d'avant), ou vide : la disposition automatique. Sa forme est remise au propre par moteur/disposition.js.
    const DISPOSITION = root.OrlyDisposition || (typeof require === 'function' ? require('./moteur/disposition.js') : null);
    const disposition = DISPOSITION ? DISPOSITION.lire(brut.disposition) : null;
    // La liste des compagnies de l'unité (évolution 26 b) : quand elle existe, elle fait foi. Sans elle (une unité
    // d'avant), rien ne change : les commandes viennent du programme de vols.
    const compagnies = CO() ? CO().lire(brut.compagnies) : null;
    // Les compagnies sans chargement par camion, et c'est voulu (évolution 21 e) : une liste de codes, vide par défaut.
    // Elles ne lèvent plus l'avis « aucun handling ne charge cette compagnie » ; le calcul ne change pas. Évolution 28 (c) :
    // c'est aussi « Part en camion » décochée d'une compagnie « Fixe, sans vol » — un seul réglage ; une sauvegarde d'avant
    // qui le dit dans la liste (`camion: false`) y met la compagnie.
    const decoches = CO() ? CO().camionsDecoches(brut.compagnies) : [];
    const sansChargement = sansChargementDe((Array.isArray(brut.sansChargement) ? brut.sansChargement : []).concat(decoches), ateliers, fixesDe(compagnies));
    // Les clients de chaque fournisseur, cochés une fois pour toute l'unité (évolution 24 a) : { fournisseur: [clients] }.
    // Le calcul ne la lit pas : il lit les liens des chemins. Depuis l'évolution 33, plus aucun geste ne l'écrit (le
    // tableau « Qui se fournit où » est retiré) ; une sauvegarde qui l'a la garde telle quelle. Sans elle, rien ne change.
    const FOURNISSEURS = fournisseursModule();
    const fournisseurs = FOURNISSEURS ? FOURNISSEURS.lire(brut.fournisseurs) : {};
    // Les fournisseurs propres à une commande (évolution 33) : { commande: { étape: { fournisseur: vrai | faux } } }, ce qui
    // s'écarte de son chemin, réglé dans sa fiche. Le calcul le lit en assemblant ses arguments (moteur/journee.js). Ce qui
    // ne change plus rien part : une commande sans chemin, une étape sortie du sien, un choix redevenu celui du chemin.
    const fournisseursCommandes = FOURNISSEURS && FOURNISSEURS.lireCommandes ? FOURNISSEURS.lireCommandes(brut.fournisseursCommandes, { parcours, parcoursCabine, parcoursClasse }) : {};
    // Les shifts des équipes Robot (évolution 47) : gardés à part (« ory-shifts-v1 », shifts.js), tenus ici le temps de la
    // page pour qu'un geste se défasse avec le reste ; seules les équipes Robot qui existent les gardent. Sans eux, rien.
    const shifts = SH() ? SH().desEquipes(brut.shifts, ateliers) : {};
    // Le délai propre de chaque compagnie qui en a un (évolution 52 b) : { NORD: 300, EST: 0 } ; le calcul le prend à la
    // place du délai des Réglages (moteur/journee.js). Une valeur fausse refuse l'état en disant quoi corriger. Sans lui,
    // rien ne change.
    const delaisCompagnies = CO() ? CO().lireDelais(brut.delaisCompagnies) : {};
    return { schema: 'ory-ateliers', version: 1, ateliers, exclues, ajoutees, materiel,
      parcours, parcoursCabine, parcoursClasse, ...(Object.keys(categories).length ? { categories } : {}),
      ...(Object.keys(effectifs).length ? { effectifs } : {}), ...(Object.keys(encadrement).length ? { encadrement } : {}),
      ...(Object.keys(paralleles).length ? { paralleles } : {}), ...(migrations.length ? { migrations } : {}),
      ...(Object.keys(polyvalence).length ? { polyvalence } : {}), ...(Object.keys(spmlCabines).length ? { spmlCabines } : {}),
      ...(Object.keys(surfaces).length ? { surfaces } : {}), ...(Object.keys(partages).length ? { partages } : {}), ...(disposition ? { disposition } : {}),
      ...(Object.keys(attentes).length ? { attentes } : {}), ...(Object.keys(rayonnages).length ? { rayonnages } : {}),
      ...(Object.keys(postes).length ? { postes } : {}), ...(sansChargement.length ? { sansChargement } : {}),
      ...(Object.keys(fournisseurs).length ? { fournisseurs } : {}),
      ...(Object.keys(fournisseursCommandes).length ? { fournisseursCommandes } : {}), ...(compagnies ? { compagnies } : {}),
      ...(Object.keys(shifts).length ? { shifts } : {}), ...(Object.keys(delaisCompagnies).length ? { delaisCompagnies } : {}) };
  }
  /** Les fournisseurs et leurs clients (fournisseurs.js, évolution 24 a) ; sans ce module, la page d'avant. */
  function fournisseursModule() { return root.OrlyFournisseurs || (enNode ? require('./fournisseurs.js') : null); }
  /**
   * Les compagnies sans chargement (évolution 21 e), mises au propre : des codes de compagnie, une fois chacun, dans
   * l'ordre. Une compagnie qu'un handling charge en sort d'elle-même : elle est dans sa liste de compagnies, ou un
   * handling charge toutes les compagnies (sa liste est vide). Une compagnie « Fixe, sans vol » (`fixes`) y reste : c'est
   * sa case « Part en camion », décochée (évolution 28 c), que le handling pourrait charger ou non.
   */
  function sansChargementDe(liste, ateliers, fixes) {
    const listes = (ateliers || []).filter(a => a && a.type === 'handling').map(a => cies(a.compagnies));
    const toutes = listes.some(l => !l.length), chargees = new Set(listes.flat()), gardees = new Set(fixes || []);
    // Un code de compagnie s'écrit comme dans la liste d'un handling : sans espaces autour, en majuscules, 40 caractères au plus.
    return cies((Array.isArray(liste) ? liste : []).filter(c => typeof c === 'string')).filter(c => gardees.has(c) || (!toutes && !chargees.has(c))).sort();
  }
  /** Les compagnies « Fixe, sans vol » d'une liste lue (ou aucune). */
  function fixesDe(compagnies) { return (compagnies || []).filter(c => c && c.fixe).map(c => c.nom); }

  /** La durée restante d'un lavage arrêté, au plus : une journée, en minutes. */
  const RESTE_MAX = 1440;
  function saleInitialDe(v) {
    if (Array.isArray(v)) return { saleInitial: v.slice(0, 5000).filter(x => x && typeof x === 'object' && Number.isFinite(+x.unites) && +x.unites > 0)
      // `reste` (évolution 18) : la durée restante d'un vol dont le lavage s'est arrêté à une fin de présence, en minutes —
      // au centième, d'un centième au moins (un reste ne s'arrondit pas à rien), d'une journée au plus.
      .map(x => ({ vol: String(x.vol ?? '').slice(0, 80), cie: String(x.cie ?? '*').trim().toUpperCase().slice(0, 40) || '*', unites: Math.round(+x.unites * 100) / 100,
        ...(Number.isFinite(+x.reste) && +x.reste > 0 ? { reste: Math.min(RESTE_MAX, Math.max(0.01, Math.round(+x.reste * 100) / 100)) } : {}) })) };
    const n = +v;
    return v !== undefined && v !== null && v !== '' && Number.isFinite(n) && n >= 0 ? { saleInitial: Math.round(n * 100) / 100 } : {};
  }

  /** La polyvalence (renforts, évolution 5) : pour un service, les services qu'il peut aider.
   *  Une liste vide est un choix (il n'aide personne) ; un service absent suit le défaut. */
  function polyvalenceDe(brut) {
    if (!brut || typeof brut !== 'object' || Array.isArray(brut)) return {};
    return Object.fromEntries(Object.entries(brut).filter(([k, x]) => k && k.length <= 160 && Array.isArray(x)).slice(0, 300)
      .map(([k, x]) => [k, [...new Set(x.filter(v => typeof v === 'string' && v && v.length <= 160))].slice(0, 300)]));
  }

  /** Un objet écrit clés triées : deux états égaux à l'ordre des clés près s'écrivent pareil (évolution 55 b). */
  const canonique = x => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(c => [c, v[c]])) : v));

  /** 420 → « 7 h », 60 → « 1 h », 15 → « 15 min », 495 → « 8 h 15 ». */
  const dureeLue = m => { m = Math.round(m || 0); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''); };

  /**
   * Les mises à niveau des sauvegardes d'avant que la page fait à l'ouverture (sim.js : `migrerRobot`, `migrerArmement`,
   * `migrerSansQrDl`, `migrerCfDepart`). Évolution 55 (a) : une unité neuve — premier lancement, ou remise à zéro — naît
   * avec elles toutes déjà faites ; elle n'a rien d'ancien à reprendre. « cf-depart » n'est écrit que là : une
   * sauvegarde d'avant ne le porte jamais, sa mise à niveau se décide comme avant, sur son plan et ses équipes.
   */
  const MISES_A_NIVEAU = Object.freeze(['robot-eco', 'armement-handling', 'handling-seul', 'sans-qr-dl', 'cf-depart']);
  const vide = () => ({ schema: 'ory-ateliers', version: 1, ateliers: [], exclues: [], ajoutees: [],
    materiel: { actif: false, unites: P.UNITES_DEFAUT, stockInitial: 0, delaiRetour: 30 },
    ...PC.parcoursTypes(), migrations: [...MISES_A_NIVEAU] });

  /* ======================================================================
   *  Le panneau
   * ====================================================================*/

  /* « Étapes de chaque commande » (évolution 22 c2) n'est plus une page de réglage : le tableau — qui prépare chaque
   * commande, service par service, et quand — se lit dans « Détails › Commandes », sa vue « Étapes » (prompt 45b b). C'est le
   * tableau d'avant (sectionTableau, parcours.js, commun avec la version 2). L'éditeur de chemin de cette classe, lui,
   * n'est jamais dessiné : un seul éditeur de chemin dans l'application, celui de « Chemins ». */
  class EtapesCommandes extends PC.EditeurParcours {
    rendre() {
      const boite = this.a.boite(); if (!boite) return;
      boite.innerHTML = this.sectionTableau(this.a.etat(), this.a.classes()).replace(/data-sous="at-grille"/g, 'data-sous="at-repas"');
      this.filtrer();
    }
    /** Une cellule mène au chemin de sa commande, sur son service : dans « Chemins ». */
    ouvrir(cmd, service) { this.a.chemin(cmd, service); }
    placeTiroir() { /* pas de fenêtre : seul le tableau est dessiné */ }
  }

  class CentreAteliers {
    /**
     * @param {object} a adaptateur
     *   hote()      — élément où vivre
     *   services()  — [{id, nom}] où l'on peut poser un atelier
     *   classes()   — compagnies × classes du programme courant
     *   liaisons()  — [{from,to}] entre services
     *   reglages()  — {rendement, delaiChargement, bareme}
     *   notify(msg) — message passager
     */
    constructor(a) {
      this.a = a;
      // Évolution 55 (b) : pendant l'ouverture de la page (`a.ouverture`), rien ne s'écrit — ni l'effectif calculé reporté
      // sur des données encore partielles, ni les mises à niveau ; `finirOuverture` écrit une fois, à la fin, et seulement
      // si l'état diffère vraiment de celui qui est gardé.
      this.ouverture = !!a.ouverture;
      this.aEnregistrer = false;
      this.state = vide();
      this.ouvert = null;         // atelier en cours d'édition
      this.resultat = null;
      this.undo = []; this.redo = [];
      // Chaque état a son numéro : la notification d'un geste ne l'annule que
      // s'il est encore le dernier (notifications.js).
      this.version = 0;
      if (root.OrlyNotif) root.OrlyNotif.inscrire('cases', { version: () => this.version, defaire: () => this.histoire(false) });
      let alerte = '';
      try {
        const brut = localStorage.getItem(CLE);
        if (brut) {
          const lu = JSON.parse(brut);
          // Les shifts des équipes Robot (évolution 47), dans leur entrée : relus avec les équipes. Abîmée, l'entrée est
          // laissée de côté, et on le dit.
          const sh = SH() ? SH().lire(localStorage) : null;
          if (sh && Object.keys(sh.equipes).length) lu.shifts = sh.equipes;
          if (sh && sh.abimee) alerte = 'Shifts non chargés : ' + sh.erreur;
          this.state = valider(lu);
          if (lu && lu.parcours === undefined) {
            // (Évolution 46 a : une notification fait moins de 12 mots ; « Chemins » montre à quelles classes ils servent.)
            alerte = 'Modèles de chemin créés : « Complet » et « Sans cuisine ».';
            this.enregistrer();
          }
          // La prépa (24/09) s'insère une fois entre la cuisine et le montage
          // des chemins déjà dessinés. Les autres liens vers le montage restent.
          const insere = PC.insererPrepa ? PC.insererPrepa(this.state) : 0;
          if (insere) {
            alerte = 'Service « Prépa » inséré entre Cuisine et Montage dans '
              + (insere > 1 ? insere + ' chemins' : '1 chemin') + '.';
            this.enregistrer();
          }
        }
      }
      catch (e) { alerte = 'Équipes enregistrées non chargées : ' + e.message + ' La copie reste en place.'; }
      // Un chemin de commande dessiné avant le 24/09 n'avait pas ses cases :
      // chaque service reçoit la sienne, une fois, pour qu'on puisse la régler.
      try {
        const nomDe = id => (this.a.services().find(x => x.id === id) || {}).nom || id;
        const n = PC.completerCases ? PC.completerCases(this.state, nomDe, this.classes) : 0;
        if (n) {
          this.state = valider(this.state); this.enregistrer();
          alerte = (n > 1 ? n + ' équipes créées' : '1 équipe créée') + ' : chaque service des chemins a la sienne.';
        }
      } catch (e) { /* un état illisible est déjà signalé plus haut */ }
      // La légumerie, le magasin, la réception : une seule case par poste
      // (28/09). Les cases d'avant, une par commande, se fondent d'elles-mêmes à
      // l'ouverture — « Annuler » revient en arrière.
      try {
        const avant = clone(this.state);
        const r = this.fondreDispos(this.state);
        if (r.converties) {
          // Une copie de l'organisation d'avant, gardée dans ce navigateur :
          // « Annuler » ne survit pas à un rechargement de la page.
          try { localStorage.setItem(CLE + '-avant-fonte', JSON.stringify({ le: new Date().toISOString(), etat: avant })); } catch (e) { /* plein */ }
          this.state = valider(this.state); this.undo.push(avant); this.version++; this.enregistrer();
          // (La notification porte « Annuler » : la phrase ne le redit pas, évolution 46 a.)
          alerte = this.messageFonte(r);
        }
      } catch (e) { /* un état illisible est déjà signalé plus haut */ }
      this.construire();
      this.lier();
      // (Évolution 22 c : « Chemin d'une commande » et « Étapes de chaque commande » ont rejoint « Chemins » ; leur éditeur
      // — EditeurParcours, parcours.js, commun avec la version 2 — n'y est plus dessiné : un seul éditeur de chemin.
      // Le tableau qui suit chaque commande, étape par étape, se lit dans « Détails › Commandes » : EtapesCommandes.)
      this.etapes = new EtapesCommandes({
        boite: () => document.getElementById('at-etapes-corps'),
        etat: () => this.state,
        changer: () => {},
        services: () => this.a.services(),
        classes: () => this.classes,
        resultat: () => this.resultat,
        chemin: (cmd, service) => { if (this.a.chemin) this.a.chemin(cmd, service); }
      });
      this.rendre(alerte);
    }

    /* ---- données ----------------------------------------------------- */

    /* Le programme de vols reste la source. L'utilisateur en retire ce qu'il ne
     * fabrique pas et y ajoute ce que le programme ne porte pas encore : une
     * compagnie à venir, une prestation hors vol. Un ajout qui porte le même
     * identifiant qu'une classe du programme la remplace — c'est la façon de
     * corriger un volume sans toucher au fichier de vols. (moteur/journee.js) */
    get classes() {
      const calculees = J().classesDuProgramme(this.a.classes() || [], this.etatPourLeCalcul());
      // Une classe de la liste qu'aucun vol ne porte ne se calcule pas (retouche 40.1 a) : elle est proposée quand même,
      // dans les équipes, les chemins, le tableau des temps et « Commandes », comme une classe ajoutée sans vol, marquée
      // `calcul: false`. Sans liste, aucune : les commandes du calcul.
      const sv = Array.isArray(this.state.compagnies) && CO() ? CO().sansVol(this.state, this.idsDuProgramme()) : [];
      if (!sv.length) return calculees;
      const proposees = J().classesDuProgramme([], { ajoutees: sv }).map(c => ({ ...c, calcul: false }));
      return [...calculees, ...proposees].sort((a, b) => a.echeance - b.echeance || a.id.localeCompare(b.id));
    }

    /** Les commandes du calcul seulement : sans les classes de la liste qu'aucun vol ne porte (retouche 40.1 a). */
    get classesCalculees() {
      return this.classes.filter(c => c.calcul !== false);
    }

    /* Les classes du programme que l'utilisateur a retirées, pour pouvoir les
     * rétablir : un retrait qu'on ne peut pas défaire est un piège. Avec la liste
     * des compagnies, celles du programme qui n'y sont pas.
     * Évolution 41 (PROMPT 45g a) : une commande retirée qui reste déclarée à la main se lit aussi les jours où aucun vol
     * ne la porte. Elle s'y lisait, déclarée, avant d'être retirée : sans cela, ce jour-là, elle disparaîtrait sans trace. */
    get retirees() {
      // Évolution 55 (f) : avec la liste, seulement celles que l'utilisateur a retirées (ou dites voulues) : une classe que
      // sa compagnie n'a jamais cochée n'est pas retirée — « Contrôles » dit ses repas (sim.js, `pointsDesCompagnies`).
      const eff = this.etatPourLeCalcul(), retirees = new Set(this.state.exclues || []);
      const exclues = new Set(eff === this.state ? eff.exclues || [] : (eff.exclues || []).filter(x => retirees.has(x)));
      const duJour = (this.a.classes() || []).filter(c => exclues.has(c.id)), vues = new Set(duJour.map(c => c.id));
      const declarees = (this.state.ajoutees || []).filter(c => { const id = P.idClasse(c.cie, c.cabine); return exclues.has(id) && !vues.has(id); });
      return declarees.length ? [...duJour, ...J().classesDuProgramme([], { ajoutees: declarees })] : duJour;
    }

    /**
     * L'état que le calcul lit (évolution 26 b) : sans liste des compagnies, l'état lui-même ; avec elle, ses classes
     * retirées et ajoutées tirées de la liste et des commandes du programme entier (`idsDuProgramme`, tous ses jours).
     */
    etatPourLeCalcul() {
      if (!Array.isArray(this.state.compagnies) || !CO()) return this.state;
      return CO().etatEffectif(this.state, this.idsDuProgramme());
    }

    /** Les commandes que porte le programme de vols entier (tous ses jours) : « NORD/BC »… */
    idsDuProgramme() {
      return this.a.idsDuProgramme ? this.a.idsDuProgramme() : (this.a.classes() || []).map(c => c.id);
    }

    /** La liste des compagnies de l'unité, ou `null` (une unité d'avant, dont les compagnies viennent des vols). */
    get compagnies() { return Array.isArray(this.state.compagnies) ? this.state.compagnies : null; }

    /** Les commandes d'un service qui travaille par catégories, ou null pour un autre. */
    classesDe(service) {
      const cats = (this.state.categories || {})[service]; if (!cats) return null;
      const r = this.a.reglages ? this.a.reglages() : {};
      // Une case par compagnie dont un chemin passe par ce service, ou qu'une de ses
      // équipes a cochée, avec ou sans vol. Les autres n'ont pas d'armement (08/10).
      // Sans départ ce jour-là, la case se propose aux équipes ; le calcul la laisse (évolution 27 a).
      const base = this.classes;
      // Le délai propre d'une compagnie (évolution 52 b), comme dans le calcul.
      const delais = this.state.delaisCompagnies ? { delaisCompagnies: this.state.delaisCompagnies } : {};
      return P.classesCategories(this.a.vols(), { [service]: cats }, { delaiChargement: r.delaiChargement, ...delais, toutes: true,
        compagnies: P.compagniesParService(base, P.routesDesClasses(base, this.state), this.state.ateliers) });
    }

    /* Le calcul de la journée. Ses arguments s'assemblent dans moteur/journee.js,
     * comme pour le banc d'essai qui rejoue une sauvegarde hors du navigateur :
     * un seul chemin de calcul. La page y passe son état : les cases, le plan,
     * les liens et le barème (`unite`), et le délai de chargement. */
    calculer() {
      this.synchroniserAteliers();
      this.jouerLaJournee();
      // À 0 vol (évolution 30 c), l'effectif calculé ne se reporte pas : l'équipe garde celui que la sauvegarde disait,
      // calculé sur ses vols — une sauvegarde restaurée dans un navigateur vide se réexporte à l'identique. Le calcul,
      // lui, prend toujours l'effectif qu'il calcule.
      if (this.sansVols()) return this.resultat;
      // Le report écrit l'effectif calculé dans l'équipe ; le moteur venait de lire celui d'avant (le champ `saisi` de
      // son résultat). La journée se rejoue alors sur l'état enregistré : le résultat est celui de cet état, et le
      // calcul suivant — ouvrir « Planning » le relance — rend le même, champ par champ (correction 24 a).
      if (this.reporterEffectifs()) { this.jouerLaJournee(); this.reporterEffectifs(); }
      return this.resultat;
    }
    /** Aucun vol n'est chargé (évolution 30 b) : la page le dit (`aucunVol`) ; sans elle, il y a toujours des vols. */
    sansVols() { return !!(this.a.aucunVol && this.a.aucunVol()); }

    /** La journée, jouée par le moteur sur l'état du moment : ses arguments et son résultat, sans rien écrire. */
    jouerLaJournee() {
      try {
        const unite = { ...(this.a.unite ? this.a.unite() : {}), etat: this.etatPourLeCalcul() };
        const delaiChargement = this.a.delaiChargement ? this.a.delaiChargement() : undefined;
        // Une journée d'une période simulée et à jour : elle part de ce que la veille lui a laissé dans la période (évolution 10).
        const entree = this.a.journeePeriode ? this.a.journeePeriode() : null;
        // Ses arguments restent : la vue « Charge » les lit avec le résultat (banc d'essai, évolution 12 c).
        const j = entree ? root.OrlyPeriode.jouerAvecEntree(unite, this.a.vols(), entree, { delaiChargement }) : null;
        this.args = j ? j.args : J().argumentsDeLUnite(unite, this.a.vols(), { delaiChargement });
        this.resultat = j ? j.resultat : J().jouer(this.args);
      } catch (e) {
        this.args = null;
        this.resultat = { ok: false, anomalies: [{ code: 'moteur', message: e.message }], lots: [], ateliers: [], classes: [], parClasse: {} };
      }
      // Ce que la page affiche : les messages du moteur avec ses mots (« équipe », « temps par vol ») ; sans ancien mot, le même objet.
      this.resultat = MM().avecLesMotsDeLaPage(this.resultat);
    }

    /** Une plonge qui ne vient que s'il reste du sale (banc d'essai, évolution 6) — à une heure, ou que si
     *  l'équipe du matin ne peut pas absorber le retard (correction du banc d'essai) —, et ce qu'elle a fait ce jour. */
    blocConditionSale(a) {
      const k = a.condition && (a.condition.mesure === 'sale' || a.condition.mesure === 'absorbable') ? a.condition : null;
      const vue = k && this.resultat && this.resultat.ok ? (this.resultat.ateliers || []).find(v => v.id === a.id) : null, cs = vue && vue.conditionSale;
      const u = x => Math.round(x) + ' u', retard = !!k && k.mesure === 'absorbable';
      const opt = (v, lib, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(lib)}</option>`;
      // L'équipe qui doit absorber le retard : par défaut, la plonge du service qui commence le plus tôt dans la journée.
      const autres = this.equipesDePlonge(a).filter(x => x !== a), debut = x => { try { return P.minutes(x.debut) + (x.jour || 0) / 10; } catch (e) { return Infinity; } };
      const premiere = autres.reduce((m, x) => (!m || debut(x) < debut(m) ? x : m), null);
      return `<div class="at-condition-sale">
        <label class="chk chk-mini"><input type="checkbox" data-at-champ="sale-condition" ${k ? 'checked' : ''}>
          <span>Ne vient que s’il reste du sale (un shift de nuit, par exemple)</span></label>
        ${k ? `<div class="at-champs">
          <label>Elle vient<select data-at-champ="sale-mesure" aria-label="Quand elle vient">${opt('sale', 's’il attend du sale à une heure', !retard)}${
            opt('absorbable', 'si le matin ne peut pas absorber le retard', retard)}</select></label>
          ${retard ? `<label>Le retard, pour<select data-at-champ="sale-equipe" aria-label="L’équipe qui doit absorber le retard le lendemain">${
            opt('', premiere ? 'la première du matin (« ' + premiere.nom + ' »)' : 'la première du matin', !k.equipe)}${autres.map(x => opt(x.id, x.nom, x.id === k.equipe)).join('')}</select></label>` : `
          <label>Regarde à<input ${HEURE} value="${esc(k.a || a.debut)}" data-at-champ="sale-a" aria-label="Heure où elle regarde le sale en attente"></label>
          ${k.a ? '<button class="btn btn-sm" data-at-action="sale-a-debut">À son début</button>' : ''}
          <label>Vient s’il attend au moins${avecUnite(`<input type="number" min="0" step="1" value="${k.seuil ?? ''}" placeholder="1" data-at-champ="sale-seuil" aria-label="Sale en attente, en unités, à partir duquel elle vient">`, 'u')}</label>`}
        </div>
        ${retard && cs && cs.mesure === 'absorbable' ? this.bilanRetard(cs) : cs && cs.mesure === 'sale' ? `<p class="mini-note at-bilan-sale"><b>${cs.ouverte ? 'Ouverte ce jour' : 'Fermée ce jour'}</b> : ${u(cs.sale)} de sale en attente à ${P.hhmm(cs.heure)} (seuil ${cs.seuil} u)${
          cs.ouverte ? ' ; elle a lavé ' + u(cs.lavees) : ' ; ses personnes ne viennent pas'}${cs.reste != null ? ' ; reste ' + u(cs.reste) + ' à ' + P.hhmm(cs.fin) : ''}.</p>` : ''}` : ''}
      </div>`;
    }

    /** Ce que la plonge sur le retard a décidé ce jour : le retard sans elle, et si l'équipe du matin l'absorbe. */
    bilanRetard(cs) {
      const u = x => Math.round(x) + ' u', nom = id => '« ' + esc((this.state.ateliers.find(x => x.id === id) || {}).nom || id || '?') + ' »';
      const vols = cs.retard.vols + (cs.retard.vols > 1 ? ' vols' : ' vol') + ' (' + u(cs.retard.unites) + ')', le = cs.retard.vols > 1 ? 'les ' : 'l’';
      const pourquoi = !cs.retard.vols ? 'sans elle, tout est lavé à la fin de la journée'
        : cs.absorbe ? 'sans elle, il reste ' + vols + ' à la fin de la journée ; ' + nom(cs.equipe) + ' ' + le + 'absorbe le lendemain : seule, elle ' + le + 'lave avec ses propres retours avant la fin de sa présence'
        : 'sans elle, il resterait ' + vols + ' à la fin de la journée ; ' + (!cs.equipe ? 'aucune autre équipe de la plonge pour ' + le + 'absorber le lendemain'
          : nom(cs.equipe) + ' ne ' + le + 'absorberait pas : ' + (cs.depassement == null ? 'elle ne lave rien ce jour-là'
            : 'seule, elle dépasserait sa présence de ' + P.dureeLisible(cs.depassement)));
      return `<p class="mini-note at-bilan-sale"><b>${cs.ouverte ? 'Ouverte ce jour' : 'Fermée ce jour'}</b> : ${pourquoi}${
        cs.ouverte ? ' ; elle a lavé ' + u(cs.lavees) : ' ; ses personnes ne viennent pas'}${cs.reste != null ? ' ; reste ' + u(cs.reste) + ' à ' + P.hhmm(cs.fin) : ''}.</p>`;
    }

    /** Le sale de la veille (évolution 6) : un nombre d'unités, ou les vols que la journée d'avant n'a pas lavés. */
    champSaleVeille(m) {
      const liste = Array.isArray(m.saleInitial) ? m.saleInitial : null, total = liste ? liste.reduce((n, x) => n + x.unites, 0) : +m.saleInitial || 0;
      return `<label class="at-inline-champ" title="Le sale que la journée d’avant n’a pas lavé : présent au début de la journée">Sale de la veille (u)<input type="number" min="0" step="1"
        value="${total || ''}" placeholder="0" data-at-champ="mat-sale"></label>${liste && liste.length ? `
  <p class="mini-note"><span data-rs-coupe="6">${liste.length} vol${liste.length > 1 ? 's' : ''} de la journée d’avant (${Math.round(total)} u), chacun lavé à la durée de sa compagnie.</span> Une saisie les remplace par un nombre.</p>` : ''}`;
    }

    /** L'ordre de ses lots (banc d'essai, correction 6) : la règle générale, ou la sienne. */
    champOrdre(a) {
      const u = this.a.unite ? this.a.unite() : {}, general = !!(u.modele && u.modele.ordreSouple && u.modele.ordreSouple.actif);
      const v = a.ordreSouple === true ? 'souple' : a.ordreSouple === false ? 'strict' : '';
      const opt = (x, lib) => `<option value="${x}"${x === v ? ' selected' : ''}>${lib}</option>`;
      return `<label title="Souple : quand le lot suivant n’est pas prêt, elle prend le premier lot prêt de sa liste. Strict : dans l’ordre de la liste">Ordre de ses lots<select data-at-champ="ordreSouple">
        ${opt('', 'le réglage général (' + (general ? 'souple' : 'strict') + ')')}${opt('souple', 'souple : un lot prêt d’abord')}${opt('strict', 'strict : l’ordre de la liste')}</select></label>`;
    }

    /**
     * Le poste de travail d'une équipe dans la vue en direct (évolution 16 c) : ce sur quoi elle travaille — des tables,
     * des trolleys, une machine, des rayonnages, ou rien. Vide : le défaut de la vue, dit dans la liste. Il ne change aucun calcul.
     */
    champPoste(a) {
      const D = root.OrlyDirectScene, defaut = D ? D.posteParDefaut(a) : 'tables', v = POSTES_DIRECT.includes(a.poste) ? a.poste : '';
      const opt = (x, lib) => `<option value="${x}"${x === v ? ' selected' : ''}>${lib}</option>`;
      // Sans réglage à elle : le poste que son service donne à ses équipes (correction 21 c), sinon le défaut.
      const duService = this.posteDuService(a.service), sinon = duService ? 'celui de son service (' + LIBELLES_POSTES[duService] + ')' : 'par défaut (' + LIBELLES_POSTES[defaut] + ')';
      return `<label title="Ce sur quoi l’équipe travaille, dans la vue en direct. Ce réglage ne change aucun calcul">Poste de travail, dans la vue en direct<select data-at-champ="poste">
        ${opt('', sinon)}${POSTES_DIRECT.map(p => opt(p, LIBELLES_POSTES[p])).join('')}</select></label>`;
    }
    /** Les postes de travail qu'on peut choisir, avec leur nom : [{ id, nom }] — les mêmes mots dans la fiche d'une équipe et dans celle d'un service. */
    postesPossibles() { return POSTES_DIRECT.map(p => ({ id: p, nom: LIBELLES_POSTES[p] })); }
    /** Le poste de travail que `service` donne à ses équipes, dans la vue en direct (correction 21 c) ; null : chaque équipe a le sien, ou le défaut. */
    posteDuService(service) { const x = (this.state.postes || {})[service]; return POSTES_DIRECT.includes(x) ? x : null; }
    /**
     * Règle le poste de travail des équipes de `service` (correction 21 c) ; `poste` vide : laisser à chaque équipe. Il vaut
     * pour ses équipes qui n'ont pas leur propre réglage. Un réglage d'affichage : il ne change aucun calcul.
     */
    reglePosteDuService(service, poste) {
      const p = POSTES_DIRECT.includes(poste) ? poste : null, nom = (this.a.services().find(x => x.id === service) || {}).nom || service;
      if (p === this.posteDuService(service)) return false;
      this.changer(() => {
        const e = { ...(this.state.postes || {}) };
        if (p) e[service] = p; else delete e[service];
        if (Object.keys(e).length) this.state.postes = e; else delete this.state.postes;
      }, nom + ' : ' + (p ? 'ses équipes travaillent sur ' + (p === 'aucun' ? 'aucun poste' : LIBELLES_POSTES[p]) + ', dans « En direct ».' : 'le poste de travail est laissé à chaque équipe.'));
      return true;
    }
    /** Les équipes telles que la vue en direct les dessine : chacune avec son poste, le sien ou celui de son service (direct-scene.js). */
    ateliersDeLaVue() {
      const D = root.OrlyDirectScene || (typeof require === 'function' ? require('./direct-scene.js') : null);
      return D && D.avecPostes ? D.avecPostes(this.state.ateliers, this.state.postes) : this.state.ateliers;
    }

    /** Les renforts (banc d'essai, évolution 5) sont-ils actifs ? Ils montrent les postes de travail des équipes. */
    renfortsActifs() {
      const u = this.a.unite ? this.a.unite() : {};
      return !!(u.modele && u.modele.renforts && u.modele.renforts.actif);
    }

    /* L'effectif d'un service (retour d'usage du 05/10) : constant, saisi équipe
     * par équipe, ou calculé d'après les homme-minutes de ses équipes. */
    effectifConstant(service) { return J().effectifConstant(this.state, service, this.a.services()); }

    /* Un service qui travaille par compagnie (l'armement) dépend toujours des
     * vols (retour d'usage du 07/10 : « l'armement dépend du nombre de vols de la
     * compagnie ») : minutes par vol × départs de chaque compagnie. Ni lui ni ses
     * équipes ne peuvent être constants. */
    parVols(service) { return J().parVols(this.state, service); }

    /** Effectif imposé (essai) : les minutes par vol s'appliquent, l'effectif est celui saisi. */
    effectifImpose(service) { return J().effectifImpose(this.state, service); }

    /** Les services dont l'effectif se calcule (une équipe peut faire autrement : `effectif`). */
    servicesCalcules() { return J().servicesCalcules(this.state, this.a.services()); }

    /** Les services à effectif imposé (essai). */
    servicesImposes() { return J().servicesImposes(this.state); }

    /** Un robot dont l'effectif peut se calculer d'après le barème de son service (banc d'essai, évolution 9) :
     *  il le demande, ou il suit son service, un service de robots (une annexe où ne travaillent que des robots,
     *  moteur/journee.js) ni constant ni imposé. Sans minutes au barème propre de son service pour ses commandes,
     *  le calcul lui laisse son effectif saisi (moteur/production.js). */
    robotCalcule(a) {
      if (!a || a.type !== 'robot' || a.effectif === 'fixe') return false;
      return a.effectif === 'calcule' || this.robotSuitSonService(a);
    }
    /** « Comme le service », ce robot se calcule-t-il ? */
    robotSuitSonService(a) {
      const zones = (this.a.unite ? this.a.unite() : {}).zones || [];
      return !this.effectifConstant(a.service) && !this.effectifImpose(a.service) && J().servicesDeRobots(this.state, zones).includes(a.service);
    }

    /** L'effectif de cette équipe est-il imposé (essai) ? */
    impose(a) { return !!a && (a.effectif === 'impose' || (!a.effectif && this.effectifImpose(a.service))); }

    regleImpose(service, oui) {
      const nom = (this.a.services().find(x => x.id === service) || {}).nom || service;
      this.changer(() => {
        this.state.effectifs = { ...(this.state.effectifs || {}), [service]: oui ? 'impose' : 'calcule' };
        if (oui) for (const a of this.state.ateliers) {
          if (a.service !== service || a.effectif || !Number.isInteger(a.personnesSaisies)) continue;
          a.personnes = a.personnesSaisies; delete a.personnesSaisies;
        }
      }, oui ? nom + ' : l’effectif saisi est imposé (essai) aux temps par vol.' : nom + ' : effectif calculé.');
    }

    /** Le poste de cette équipe dépend-il des vols ? Son choix à elle, sinon celui du service. */
    dependDesVols(a) {
      if (!a || !(a.type === 'manuel' || a.type === 'appui')) return false;
      if (this.parVols(a.service)) return true;
      if (['calcule', 'fixe', 'impose'].includes(a.effectif)) return a.effectif !== 'fixe';
      return !this.effectifConstant(a.service);
    }

    /* Le choix d'une équipe (06/10 : « le poste ne dépend pas forcément des vols ») :
     * comme son service, ou à part. Constant, elle retrouve l'effectif saisi. */
    regleEffectifEquipe(a, v) {
      if (v === 'fixe' || v === 'calcule' || v === 'impose') a.effectif = v; else delete a.effectif;
      // Un robot (évolution 9) retrouve son effectif saisi quand il ne se calcule plus.
      const saisi = a.type === 'robot' ? !this.robotCalcule(a) : !this.dependDesVols(a) || this.impose(a);
      if (saisi && Number.isInteger(a.personnesSaisies)) { a.personnes = a.personnesSaisies; delete a.personnesSaisies; }
    }

    /* Le petit choix « Effectif » dans la fiche d'une équipe. */
    choixEffectifEquipe(a, classe) {
      if (a && a.type === 'robot') {
        // Un robot : calculé d'après le barème de son service (évolution 9), ou constant (saisi).
        const svc = this.robotSuitSonService(a) ? 'calculé s’il a des temps par vol' : 'saisi', v = a.effectif || '';
        const opt = (x, t) => `<option value="${x}"${x === v ? ' selected' : ''}>${t}</option>`;
        return `<label class="${classe || 'at-eff-equipe'}" title="Le travail autour de la ligne (chargement, montage, runner) se compte en temps par vol du service : l’effectif suit alors les vols. La ligne, elle, va toujours à son débit.">Effectif
        <select data-at-champ="effectif">${opt('', 'Comme le service (' + svc + ')')}${opt('calcule', 'Calculé d’après les temps par vol')}${opt('fixe', 'Constant (saisi)')}</select></label>`;
      }
      if (!a || !(a.type === 'manuel' || a.type === 'appui')) return '';
      const svc = this.effectifConstant(a.service) ? 'constant' : this.effectifImpose(a.service) ? 'effectif imposé' : 'dépend des vols', v = a.effectif || '';
      const opt = (x, t) => `<option value="${x}"${x === v ? ' selected' : ''}>${t}</option>`;
      return `<label class="${classe || 'at-eff-equipe'}" title="Le poste de cette équipe dépend-il du nombre de vols ? Par défaut, comme son service (option « Effectif constant »).">Effectif
        <select data-at-champ="effectif">${opt('', 'Comme le service (' + svc + ')')}${opt('calcule', 'Dépend des vols')}${opt('impose', 'Dépend des vols, effectif imposé (essai)')}${this.parVols(a.service) ? '' : opt('fixe', 'Constant (saisi)')}</select></label>`;
    }

    regleEffectif(service, constant) {
      const nom = (this.a.services().find(x => x.id === service) || {}).nom || service;
      this.changer(() => {
        this.state.effectifs = { ...(this.state.effectifs || {}), [service]: constant ? 'fixe' : 'calcule' };
        // Constant : chaque équipe qui suit le service retrouve l'effectif saisi avant le calcul.
        if (constant) for (const a of this.state.ateliers) {
          if (a.service !== service || a.effectif || !Number.isInteger(a.personnesSaisies)) continue;
          a.personnes = a.personnesSaisies; delete a.personnesSaisies;
        }
      },
        constant ? nom + ' : effectif constant, ses équipes gardent le nombre de personnes saisi.'
          : nom + ' : effectif calculé, d’après les temps par vol et les vols.');
    }

    /** L'effectif calculé d'une équipe ({ personnes, hommeMinutes, poste, rendement }), ou null. */
    effectifCalcule(a) {
      // Un robot calculé (évolution 9) : seulement si le calcul l'a fait (des minutes au barème pour ses commandes).
      if (a && a.type === 'robot') return this.robotCalcule(a) ? ((this.resultat && this.resultat.effectifs) || {})[a.id] || null : null;
      if (!this.dependDesVols(a) || this.impose(a)) return null;
      return ((this.resultat && this.resultat.effectifs) || {})[a.id] || null;
    }

    /**
     * L'effectif de cette équipe est-il calculé (d'après ses temps par vol et les vols), plutôt que saisi ? Vrai quand le
     * calcul lui en a donné un — comme pour la fiche d'avant, qui montrait alors le nombre calculé à la place du champ.
     * Sinon son effectif saisi vaut, et il se saisit : un service à effectif constant ou imposé, un robot sans temps par
     * vol propres à son service, un calcul qui s'arrête.
     */
    effectifSeCalcule(a) { return !!a && !!this.effectifCalcule(a); }

    /**
     * Les deux bornes d'une chaîne manuelle (évolution 42), avec les mots du robot : « Minimum pour tourner » —
     * obligatoire, 1 au moins, vide et marqué « à saisir » tant qu'il ne l'est pas — et « Postes de travail », facultatifs.
     * Un minimum de 0 venu d'une sauvegarde (évolution 45 a) se montre tel quel, marqué « à saisir » : il reste à compléter.
     */
    bornesDeLaChaine(a) {
      const min = Number.isInteger(a.personnesMin) ? a.personnesMin : null;
      return `<label title="${AIDE_MIN_CHAINE}">Minimum pour tourner${avecUnite(`<input type="number" min="1" max="999" step="1" value="${min ?? ''}"
            placeholder="à saisir" data-at-champ="personnesMin"${min === null || min < 1 ? ' class="at-a-saisir"' : ''}>`, 'pers.')}</label>
          <label title="${AIDE_POSTES_CHAINE}">Postes de travail${avecUnite(`<input type="number" min="1" max="999" step="1" value="${Number.isInteger(a.personnesMax) ? a.personnesMax : ''}" placeholder="sans limite" data-at-champ="personnesMax">`, 'pers.')}</label>`;
    }

    /* Le champ « Personnes » d'une équipe : à saisir, ou calculé (en lecture). */
    champPersonnes(a, classe) {
      // Dans « Services et équipes » (évolution 22 b), aucun résultat : un effectif calculé le dit, sans donner son nombre.
      if (this.pageServices && this.effectifSeCalcule(a)) return `<span class="${classe ? classe + ' ' : ''}at-pers-calc"
        title="Le nombre de personnes se calcule : temps par vol × vols de chaque compagnie ÷ heures de son poste. Il se lit dans les résultats. Pour le saisir à la main, cochez « Effectif constant » dans la fiche du service.">Personnes
        <output>calculé</output><small>d’après ses temps par vol et les vols</small></span>`;
      const e = this.effectifCalcule(a), cls = classe ? ` class="${classe}"` : '';
      if (!e) return `<label${cls}>Personnes${avecUnite(`<input type="number" min="0" max="999" value="${a.personnes}" data-at-champ="personnes">`, 'pers.')}</label>`;
      const h = m => (m >= 60 ? Math.floor(m / 60) + ' h ' + String(Math.round(m % 60)).padStart(2, '0') : Math.round(m) + ' min');
      const pourquoi = h(e.hommeMinutes) + ' de travail (heures par vol × vols de chaque compagnie) ÷ ' + h(e.poste)
        + ' travaillées par personne pendant son poste' + (e.rendement !== 1 ? ' × rendement ' + Math.round(e.rendement * 100) + ' %' : '')
        + ', arrondi au-dessus' + (e.plafond ? ', sans dépasser ses ' + e.plafond + ' postes de travail' : '')
        + '. Pour le saisir à la main, cochez « Effectif constant » dans la fiche du service.';
      return `<span${cls ? ` class="${classe} at-pers-calc"` : ' class="at-pers-calc"'} title="${esc(pourquoi)}">Personnes
        <output data-at-calcule="${esc(a.id)}">${e.personnes}</output><small>calculé · ${esc(h(e.hommeMinutes))} ÷ ${esc(h(e.poste))}${e.plafond ? ' · au plus ' + e.plafond + ' postes' : ''}</small></span>`;
    }

    /* Une mise à disposition a des gens qui y travaillent (retour d'usage du
     * 06/10 : « même si c'est une zone, les gens y travaillent, en quantité
     * constante : 2 personnes aux appros, ce sont 2 personnes en tout sur la
     * journée »). Ils ne changent pas le calcul (on vient s'y servir), mais
     * comptent dans l'effectif et les heures de la journée : une présence
     * chacun. */
    champPersonnesJournee(a) {
      const r = this.a.reglages ? this.a.reglages() : {};
      const reg = P.normaliserRegime(a.regime, r.regime);
      const presence = reg.actif ? reg.presence : P.normaliserRegime(null, r.regime).presence;
      // Le travail d'une présence : la présence moins ses pauses (8 h dont 1 h de pause : 7 h).
      const travail = P.minutesDuPoste({ debut: '06:00', jour: 0, pauses: [], regime: a.regime }, r.regime);
      const h = dureeLue;
      const n = Math.max(0, +a.personnes || 0);
      return `<label class="at-pers-jour">Personnes sur la journée${avecUnite(`<input type="number" min="0" max="999" value="${n}" data-at-champ="personnes"
        title="En tout, sur la journée : chacune fait une présence (${esc(h(presence))}, dont ${esc(h(presence - travail))} de pause)">`, 'pers.')}</label>
        <span class="mini-note">${n ? `${n} × ${esc(h(presence))} de présence (dont ${esc(h(presence - travail))} de pause) = <b>${esc(h(n * presence))}</b> de présence,
          ${esc(h(n * travail))} de travail sur la journée. ` : ''}Constant : ne dépend pas du nombre de vols, ne change pas les heures de service.</span>`;
    }

    /** Les superviseurs / coordinateurs d'un service (0 sans). Hors production. */
    encadrement(service) { return this.encadrementDe(service).personnes; }
    /** L'encadrement d'un service : { personnes, presence, presenceContrat } (banc d'essai, évolution 11 e). */
    encadrementDe(service) {
      const x = (this.state.encadrement || {})[service];
      return x && typeof x === 'object' ? { presence: null, presenceContrat: null, ...x } : { personnes: x || 0, presence: null, presenceContrat: null };
    }

    /** La part de surface réglée d'un service dans la vue en direct, en % (évolution 16 a) ; null : la part par défaut. */
    surface(service) { const x = (this.state.surfaces || {})[service]; return Number.isFinite(+x) && +x > 0 ? +x : null; }
    /**
     * Règle la part de surface d'un service (de 1 à 100 %, au dixième) ; vide, nulle ou illisible : la part par défaut.
     * Un réglage d'affichage : il ne change aucun calcul.
     */
    regleSurface(service, valeur) {
      const v = valeur === null || valeur === undefined || String(valeur).trim() === '' ? null : +String(valeur).replace(',', '.');
      const p = v !== null && Number.isFinite(v) && v > 0 ? Math.min(100, Math.max(0.1, Math.round(v * 10) / 10)) : null;
      if (p === this.surface(service)) return;
      const nom = (this.a.services().find(x => x.id === service) || {}).nom || service;
      this.changer(() => {
        const e = { ...(this.state.surfaces || {}) };
        if (p === null) delete e[service]; else e[service] = p;
        if (Object.keys(e).length) this.state.surfaces = e; else delete this.state.surfaces;
      }, nom + ' : ' + (p === null ? 'la part de surface par défaut.' : String(p).replace('.', ',') + ' % de la surface, dans la vue en direct.'));
    }
    /** Le service dont `service` partage la zone dans la vue en direct (évolution 20 a) ; null : aucun. */
    partage(service) { const x = (this.state.partages || {})[service]; return typeof x === 'string' && x !== '' ? x : null; }
    /** Les annexes rattachées à un service, d'après le plan : { annexe: service } — elles sont dans la zone de leur parent. */
    parentsDuSite() {
      const S = root.OrlySite || (typeof require === 'function' ? require('./moteur/site.js') : null), u = this.a.unite ? this.a.unite() : null;
      return S && u ? S.parentsDuPlan(u.zones, u.base) : {};
    }
    /**
     * Règle « `service` partage la zone de `hote` », dans la vue en direct ; `hote` vide : aucun. Une boucle (A partage la
     * zone de B, B celle de A) est refusée en la nommant : rend { refus: la phrase }, sans rien changer. Sinon { ok: true }.
     * Un réglage d'affichage : il ne change aucun calcul.
     */
    reglePartage(service, hote) {
      const S = root.OrlySite || (typeof require === 'function' ? require('./moteur/site.js') : null);
      const h = hote === null || hote === undefined || String(hote) === '' ? null : String(hote);
      const services = this.a.services(), nomDe = id => (services.find(x => x.id === id) || {}).nom || id;
      if (h !== null) {
        // Le service choisi est un service de l'unité ; un réglage resté sur un service supprimé ne compte pas dans la boucle.
        const parents = this.parentsDuSite(), connus = new Set([...services.map(x => x.id), ...Object.keys(parents), ...Object.values(parents)]);
        if (h !== service && !services.some(x => x.id === h)) return { refus: 'Refusé : ce service n’existe plus.' };
        const tour = S ? S.boucle({ partages: this.state.partages, parents }, service, h, x => connus.has(x)) : (h === service ? [service, h] : null);
        if (tour) return { refus: h === service ? 'Refusé : un service ne partage pas sa propre zone.'
          : 'Refusé : ' + nomDe(h) + ' est déjà dans la zone de ' + nomDe(service) + ' — ce serait une boucle : ' + tour.map(nomDe).join(' → ') + '.' };
      }
      if (h === this.partage(service)) return { ok: true };
      this.changer(() => {
        const e = { ...(this.state.partages || {}) };
        if (h === null) delete e[service]; else e[service] = h;
        if (Object.keys(e).length) this.state.partages = e; else delete this.state.partages;
      }, nomDe(service) + ' : ' + (h === null ? 'sa propre zone, dans la vue en direct.' : 'dans la zone de ' + nomDe(h) + ', dans la vue en direct.'));
      return { ok: true };
    }
    /**
     * Règle la disposition du site dans la vue en direct (évolution 20 b) : { colonnes, rangees } ; vide ou null : la
     * disposition automatique. `dit` : ce que le geste a fait, pour « Annuler ». Un réglage d'affichage : aucun calcul ne change.
     */
    regleDisposition(disposition, dit) {
      const D = root.OrlyDisposition || (typeof require === 'function' ? require('./moteur/disposition.js') : null), d = D ? D.lire(disposition) : null;
      if (JSON.stringify(d) === JSON.stringify(this.state.disposition || null)) return false;
      this.changer(() => { if (d) this.state.disposition = d; else delete this.state.disposition; }, dit || (d ? 'La disposition des zones est réglée.' : 'La disposition des zones redevient automatique.'));
      return true;
    }
    /**
     * Où se range ce qui attend le chargement du handling de `service`, dans la vue en direct (évolution 20 c) : la zone
     * choisie (son identifiant), ou null — le quai. C'est ce que la vue montre : un choix qui ne joue plus (un service
     * supprimé, la zone du quai lui-même) rend null.
     */
    attente(service) { const s = this.site(); return (s && s.attentes && Object.prototype.hasOwnProperty.call(s.attentes, service) ? s.attentes[service] : null) || null; }
    /** Les zones où ce qui attend le chargement de `service` peut se ranger : [{ id, nom }] — celles du site, sauf la sienne (le quai). */
    zonesDAttente(service) { const s = this.site(); return s ? s.zones.filter(z => !z.services.includes(service)).map(z => ({ id: z.id, nom: z.nom })) : []; }
    /**
     * Règle « ce qui attend le chargement se range dans la zone de `zone` », pour le handling de `service` ; `zone` vide :
     * le quai. À appeler dans un changement (`changer`). Un réglage d'affichage : il ne change aucun calcul.
     */
    regleAttente(service, zone) {
      const z = zone === null || zone === undefined ? '' : String(zone), e = { ...(this.state.attentes || {}) };
      if (z !== '' && !this.zonesDAttente(service).some(x => x.id === z)) throw new Error('cette zone n’existe plus : choisissez-en une autre.');
      if (z === '') delete e[service]; else e[service] = z;
      if (Object.keys(e).length) this.state.attentes = e; else delete this.state.attentes;
    }
    /** `service` a-t-il des rayonnages dans sa zone, dans la vue en direct (évolution 20 d) ? Le magasin en a toujours. */
    rayonnages(service) { return service === 'magasin' || (this.state.rayonnages || {})[service] === true; }
    /** Les compagnies sans chargement par camion, et c'est voulu (évolution 21 e) : elles ne lèvent plus l'avis. */
    sansChargement() { return Array.isArray(this.state.sansChargement) ? this.state.sansChargement.slice() : []; }
    /** Dit qu'une compagnie n'a pas de chargement, et que c'est voulu (`voulu`), ou le défait : l'avis revient. */
    regleSansChargement(compagnie, voulu) {
      const cie = String(compagnie || '').trim().toUpperCase().slice(0, 40), oui = voulu === true, avant = this.sansChargement();
      // La liste d'après ; une compagnie qu'un handling charge n'y entre pas : rien ne change, rien à annuler.
      const fixes = fixesDe(this.state.compagnies), fixe = fixes.includes(cie);
      const apres = sansChargementDe(avant.filter(c => c !== cie).concat(oui ? [cie] : []), this.state.ateliers, fixes);
      if (!cie || JSON.stringify(apres) === JSON.stringify(avant)) return false;
      // Une compagnie « Fixe, sans vol » : c'est sa case « Part en camion » (évolution 28 c), dite comme dans « Commandes ».
      const phrase = fixe ? (oui ? 'ses départs ne partent pas en camion, sans handling.' : 'ses départs partent en camion (handling, camion).')
        : oui ? 'pas de chargement par camion, c’est voulu ; plus d’avis.' : 'de nouveau à charger, l’avis revient sans handling.';
      return this.changer(() => { if (apres.length) this.state.sansChargement = apres; else delete this.state.sansChargement; }, cie + ' : ' + phrase);
    }
    /**
     * Règle « des rayonnages dans sa zone », pour `service` : ils se rangent au fond, les postes de ses équipes devant. Le
     * magasin en a toujours : rien à régler. Un réglage d'affichage : il ne change aucun calcul.
     */
    regleRayonnages(service, oui) {
      const o = oui === true, nom = (this.a.services().find(x => x.id === service) || {}).nom || service;
      if (service === 'magasin' || o === this.rayonnages(service)) return false;
      this.changer(() => {
        const e = { ...(this.state.rayonnages || {}) };
        if (o) e[service] = true; else delete e[service];
        if (Object.keys(e).length) this.state.rayonnages = e; else delete this.state.rayonnages;
      }, nom + ' : ' + (o ? 'des rayonnages au fond de sa zone, dans « En direct ».' : 'plus de rayonnages dans sa zone, dans « En direct ».'));
      return true;
    }
    /** Le site de la vue en direct, généré à partir des réglages (moteur/site.js) ; `regime` : la règle de poste générale. */
    site(regime) {
      const S = root.OrlySite || (typeof require === 'function' ? require('./moteur/site.js') : null);
      if (!S) return null;
      return S.generer({ ateliers: this.state.ateliers, parcours: this.state.parcours, surfaces: this.state.surfaces, regime,
        noms: Object.fromEntries(this.a.services().map(x => [x.id, x.nom])), parents: this.parentsDuSite(), partages: this.state.partages,
        disposition: this.state.disposition, attentes: this.state.attentes, rayonnages: this.state.rayonnages });
    }

    regleEncadrement(service, n) {
      const k = Math.max(0, Math.min(99, Math.round(+n) || 0));
      const nom = (this.a.services().find(x => x.id === service) || {}).nom || service;
      this.changer(() => {
        const e = { ...(this.state.encadrement || {}) }, d = this.encadrementDe(service);
        if (k) e[service] = encadrementValide({ ...d, personnes: k }); else delete e[service];
        this.state.encadrement = e;
      }, nom + ' : ' + (k ? k + (k > 1 ? ' superviseurs ou coordinateurs.' : ' superviseur ou coordinateur.') : 'aucun superviseur.'));
    }
    /**
     * La présence et la présence au contrat de l'encadrement d'un service (« HH:MM » ou des minutes ; vide : aucune).
     * Refusée, rien ne change et le refus se lit sous `champ` ; rend false. `message` (facultatif) : la notification du
     * geste, à la place de celle qui redit les deux valeurs (« revenir aux Réglages », évolution 49 b).
     */
    regleEncadrementHoraires(service, presence, contrat, champ, message) {
      const d = this.encadrementDe(service), nom = (this.a.services().find(x => x.id === service) || {}).nom || service;
      if (!d.personnes) return false;
      const p = minutesDePresence(presence), c = minutesDePresence(contrat);
      if ((String(presence ?? '').trim() && !Number.isFinite(p)) || (String(contrat ?? '').trim() && !Number.isFinite(c))) {
        const raison = 'Une présence s’écrit HH:MM ou en minutes, de 00:30 à 24:00.';
        // Sans champ où le dire, une notification de moins de 12 mots, qui garde « ou en minutes » (évolution 48 c).
        if (champ) this.refuserAuChamp(champ, raison); else this.rendre('Refusé : présence en HH:MM ou en minutes, de 00:30 à 24:00.');
        return false;
      }
      this.changer(() => {
        this.state.encadrement = { ...(this.state.encadrement || {}), [service]: encadrementValide({ personnes: d.personnes, presence: p, presenceContrat: c }) };
      }, message || nom + ' : présence de l’encadrement ' + (Number.isFinite(p) ? heureDePresence(p) : 'générale') + (Number.isFinite(c) ? ', contrat ' + heureDePresence(c) : '') + '.');
      return true;
    }

    /** Les équipes à la main dont le poste ne dépend pas des vols : pas d'heures par vol. */
    constantes() { return this.state.ateliers.filter(a => a.type === 'manuel' && !this.dependDesVols(a)).map(a => a.id); }

    /** Ce service lave-t-il (une équipe de plonge, des tunnels) ? */
    serviceLave(service) { return this.state.ateliers.some(x => x.service === service && x.type === 'lavage'); }
    /** Les équipes aux tunnels d'une même plonge, celle-ci comprise (15/10). */
    equipesDePlonge(a) { return this.state.ateliers.filter(x => x.service === a.service && x.type === 'lavage'); }
    /** Comment se compte le lavage, pour ces équipes d'une plonge : par vol (`vol`) ou au débit — la clé `parVol` de chacune. */
    lavagePar(equipes, v) {
      for (const x of equipes) {
        if (v === 'vol') { x.parVol = true; if (!x.durees || !Object.keys(x.durees).length) x.durees = { [P.TOUTES]: 30 }; }
        // Au débit, les durées par compagnie ne jouent plus : elles restent, pour le jour où la plonge relave par vol (évolution 19 b).
        else delete x.parVol;
      }
    }
    /** Comment lave la plonge du service `service` : 'vol', 'debit', 'mixte' (ses équipes ne lavent pas de la même façon), ou null. */
    lavageDuService(service) {
      const eq = this.state.ateliers.filter(x => x.service === service && x.type === 'lavage');
      if (!eq.length) return null;
      const vol = eq.filter(x => x.parVol).length;
      return vol === eq.length ? 'vol' : vol ? 'mixte' : 'debit';
    }
    /**
     * « Comment se compte le lavage ? », dans la fiche du service (évolution 49 d) : la même clé (`parVol`) dans chaque
     * équipe de lavage du service, en un seul geste, qui s'annule.
     */
    reglePlonge(service, v) {
      const de = () => this.state.ateliers.filter(x => x.service === service && x.type === 'lavage'), n = de().length;
      if (!n || (v !== 'vol' && v !== 'debit')) return false;
      const nom = (this.a.services().find(x => x.id === service) || {}).nom || service;
      return this.changer(() => this.lavagePar(de(), v),
        '« ' + nom + ' » : ' + (n > 1 ? 'ses ' + n + ' équipes lavent' : 'son équipe lave') + ' maintenant ' + (v === 'vol' ? 'par vol' : 'au débit') + '.');
    }
    /* Plusieurs équipes se relaient à la plonge (15/10) : ce qu'elles partagent. */
    notePlongeRelais(a) {
      const autres = this.equipesDePlonge(a).filter(x => x !== a);
      if (!autres.length) return '';
      const noms = autres.map(x => '« ' + esc(x.nom) + ' »').join(', ');
      return `<p class="mini-note at-relais">${a.parVol
        ? `Les tunnels du même nom que ceux de ${noms} sont <b>les mêmes machines</b> : quand les équipes sont là en même temps, chacun ne lave qu’un vol à la fois. Un autre nom, c’est un autre tunnel.`
        : `Au débit, ${noms} et cette équipe additionnent leurs débits quand elles sont là en même temps : faites-les se suivre, ou lavez par vol.`}</p>`;
    }

    /* L'équipe hors tunnel, hors flux (retour d'usage du 06/10 : « des équipes qui
     * ne dépendent pas du tunnel, comme pour les autres, avec le choix si cela
     * dépend des vols ou non »). Ses heures par vol, par compagnie ; ce qu'elle
     * en tire dépend de la case « Effectif constant » du service. */
    ficheAppui(a) {
      const lave = this.serviceLave(a.service), constant = !this.dependDesVols(a);
      const e = this.effectifCalcule(a), m = a.minutesVol || {};
      const cies = [...new Set((this.a.vols() || []).filter(x => lave ? true : (x.sens || 'DEP') === 'DEP').map(x => String(x.cie || '').toUpperCase()).filter(Boolean))].sort();
      // Gardées en minutes, saisies et lues en heures par vol (08/10).
      const ligne = (cie, nom) => `<tr><th scope="row">${esc(nom)}</th><td><input type="number" min="0" step="any" value="${P.versHeures(m[cie]) ?? ''}"
        placeholder="${cie === P.TOUTES ? '—' : (P.heuresFr(m[P.TOUTES]) || '—')}" data-at-champ="appui-h" data-cie="${esc(cie)}" aria-label="Heures par vol : ${esc(nom)}"></td></tr>`;
      return `<p class="mini-note at-regle">Une équipe <b>hors ${lave ? 'tunnel' : 'chemin'}</b> : elle est là à ses heures, ne prépare pas de commande${lave ? ', ne tient pas de tunnel' : ''}
        et ne fait rien attendre. ${constant
          ? 'Son effectif est <b>constant</b> : celui saisi plus haut.'
          : 'Son effectif <b>dépend des vols</b> : heures par vol × ' + (lave ? 'vols qui reviennent à la plonge' : 'départs du jour') + ' de chaque compagnie ÷ son poste.'}
        Le choix se fait plus haut (« Effectif »), ou pour tout le service : « Effectif constant ».</p>
        ${constant ? '' : `<div class="at-sous-titre">Temps par vol, pour une personne
          <span class="mini-note">${lave ? 'pour chaque vol qui revient' : 'pour chaque départ'} ; vide : celle de toutes les compagnies</span></div>
        <table class="at-appui-cies" data-clavier><tbody>${ligne(P.TOUTES, 'Toutes les compagnies')}${cies.map(c => ligne(c, c)).join('')}</tbody></table>
        <p class="mini-note at-appui-note">${e ? `${e.vols} vol${e.vols > 1 ? 's' : ''} · ${dureeLue(e.hommeMinutes)} de travail ÷ ${dureeLue(e.poste)} par personne : <b>${e.personnes} ${e.personnes > 1 ? 'personnes' : 'personne'}</b>.`
          : 'Renseignez ses heures par vol : sans elles, son effectif reste celui saisi.'}</p>`}`;
    }

    /* L'atelier unique (07/10) : ses commandes sont celles de ses compagnies, toutes
     * classes, dans l'ordre des départs — de nouveaux vols, de nouvelles commandes. */
    lotsAtelier(a) { return J().lotsAtelier(a, this.classes); }
    /* Les cases d'accord avec le programme : l'armement jamais constant, les
     * ateliers uniques avec les commandes de leurs compagnies (moteur/journee.js). */
    synchroniserAteliers() {
      // À 0 vol (évolution 30 c), les cases ne suivent pas un programme vide : une équipe « par compagnie » garde celles
      // que la sauvegarde disait, et reçoit seulement les commandes qui partent sans vol (une commande fixe).
      if (this.sansVols()) { if (this.completerSansVols()) this.enregistrer(); return; }
      if (J().synchroniser(this.state, this.classes)) this.enregistrer();
    }
    /** À 0 vol : les commandes du moment qui manquent aux équipes « par compagnie » ; rend le nombre de cases ajoutées. */
    completerSansVols() {
      let n = 0;
      for (const a of this.state.ateliers) {
        if (!a.parCompagnie) continue;
        const la = new Set((a.lots || []).map(l => JSON.stringify(l)));
        for (const l of J().lotsAtelier(a, this.classes)) if (!la.has(JSON.stringify(l))) { (a.lots = a.lots || []).push(l); n++; }
      }
      return n;
    }

    /* L'effectif calculé devient celui de l'équipe : le planning, le budget, les
     * exports et les fiches lisent tous le même nombre. Rend le nombre d'équipes changées. */
    reporterEffectifs() {
      const eff = (this.resultat && this.resultat.effectifs) || {};
      let n = 0;
      for (const a of this.state.ateliers) {
        const e = eff[a.id];
        if (!e || a.personnes === e.personnes) continue;
        // La première fois, on garde ce qui avait été saisi : rien ne se perd.
        if (!Number.isInteger(a.personnesSaisies)) a.personnesSaisies = a.personnes;
        a.personnes = e.personnes; n++;
      }
      // Un robot que le calcul ne fait plus (constant, ou plus de minutes au barème) retrouve son effectif saisi.
      if (this.resultat && this.resultat.ok) for (const a of this.state.ateliers) {
        if (a.type !== 'robot' || eff[a.id] || !Number.isInteger(a.personnesSaisies)) continue;
        a.personnes = a.personnesSaisies; delete a.personnesSaisies; n++;
      }
      if (n) this.enregistrer();
      return n;
    }

    /** Changer l'état d'un geste ; refusé, il reste tel quel. Le refus d'une
     *  saisie se lit sous son `champ` (étape 7) ; celui d'un autre geste, en
     *  notification. */
    changer(fn, message, champ) {
      const avant = clone(this.state), unite = this.state;
      try {
        fn();
        // Un geste sur les chemins ne change pas les clients d'un fournisseur (évolution 24 a) : après le geste, chaque
        // client garde l'état qu'il avait — un client reçoit son lien dans le chemin où il vient d'entrer. Depuis
        // l'évolution 33, les fournisseurs se règlent commande par commande, dans sa fiche (fournisseurs.js). Un état remplacé
        // en entier (un import, une organisation rétablie) n'est pas un geste sur les chemins : il est pris tel quel.
        const F = fournisseursModule();
        if (F && !this.telQuel && this.state === unite) {
          const services = this.a.services();
          F.suivre(avant, this.state, { services: services.map(x => x.id), nom: id => (services.find(x => x.id === id) || {}).nom || id });
        }
        this.state = valider(this.state);
      }
      catch (e) {
        this.state = avant;
        if (champ) { this.rendre(); this.refuserAuChamp(champ, e.message); }
        else this.rendre('Refusé : ' + e.message);
        return false;
      }
      if (JSON.stringify(avant) !== JSON.stringify(this.state)) {
        this.undo.push(avant); if (this.undo.length > 80) this.undo.shift(); this.redo = [];
        this.version++; if (root.OrlyNotif) root.OrlyNotif.marquer('cases');
      }
      this.enregistrer(); this.rendre(message); return true;
    }

    /**
     * Un changement d'organisation que la page fait d'elle-même (une migration à l'ouverture d'une sauvegarde d'avant,
     * un service remplacé par un autre) : pris tel quel, comme avant l'évolution 24 — sans le suivi des fournisseurs,
     * qui ne vaut que pour les gestes de l'utilisateur.
     */
    migrer(fn, message) {
      this.telQuel = true;
      try { return this.changer(fn, message); } finally { this.telQuel = false; }
    }

    /** Sous le champ, tel qu'il est à l'écran après le rendu ; s'il n'y est plus, en notification. */
    refuserAuChamp(el, raison) {
      const C = root.OrlyChamps, ici = C && C.retrouver(el);
      if (ici) C.refuser(ici, raison); else PC.annoncer('Refusé : ' + raison);
    }

    enregistrer() {
      if (this.ouverture) { this.aEnregistrer = true; return; }
      // Les shifts des équipes Robot (évolution 47) ont leur entrée (shifts.js) : l'entrée des équipes reste celle d'avant.
      try {
        const { shifts, ...equipes } = this.state;
        localStorage.setItem(CLE, JSON.stringify(equipes));
        if (SH()) SH().ecrire(localStorage, shifts || {});
      }
      catch { this.a.notify('Enregistrement impossible : exportez vos équipes.'); }
    }

    /**
     * La fin de l'ouverture de la page (évolution 55 b) : ce qu'elle a changé d'elle-même s'écrit maintenant, en une fois —
     * une mise à niveau d'une sauvegarde d'avant, un effectif calculé qui a vraiment changé. Un état égal à celui qui est
     * gardé, à l'ordre des clés près, ne s'écrit pas : la révision du stockage ne bouge pas, un autre onglet n'est pas
     * averti. Rend vrai si l'entrée des équipes a été écrite.
     */
    finirOuverture() {
      if (!this.ouverture) return false;
      this.ouverture = false;
      if (!this.aEnregistrer) return false;
      this.aEnregistrer = false;
      let garde = null;
      try { garde = JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { garde = null; }
      const { shifts, ...equipes } = this.state;
      const shiftsGardes = SH() ? SH().lire(localStorage).equipes : {};
      if (garde && canonique(garde) === canonique(JSON.parse(JSON.stringify(equipes))) && canonique(shiftsGardes) === canonique(shifts || {})) return false;
      this.enregistrer();
      return true;
    }

    /**
     * Ce que le dernier geste à annuler (ou à rétablir, `refaire`) a changé : les clés de l'état qui diffèrent d'avec
     * aujourd'hui ; null s'il n'y a rien à annuler. « Disposer les zones » ne défait ainsi que ses propres gestes.
     */
    clesDuDernierGeste(refaire) {
      const pile = refaire ? this.redo : this.undo; if (!pile.length) return null;
      const autre = pile[pile.length - 1];
      return [...new Set([...Object.keys(autre), ...Object.keys(this.state)])].filter(k => JSON.stringify(autre[k]) !== JSON.stringify(this.state[k]));
    }

    histoire(refaire) {
      const de = refaire ? this.redo : this.undo, vers = refaire ? this.undo : this.redo;
      if (!de.length) return;
      vers.push(clone(this.state)); this.state = de.pop(); this.ouvert = null;
      this.version++; if (root.OrlyNotif) root.OrlyNotif.bouger();
      this.enregistrer(); this.rendre(refaire ? 'Action rétablie.' : 'Action annulée.');
    }

    /* ---- structure --------------------------------------------------- */

    construire() {
      this.a.hote().innerHTML = `
<div class="at-tete">
  <div class="at-actions">
    <button class="btn btn-sm" id="at-undo" title="Annuler la dernière modification">${pic('annuler')}<span class="mot-outil">Annuler</span></button>
    <button class="btn btn-sm" id="at-redo" title="Rétablir ce qui a été annulé">${pic('retablir')}<span class="mot-outil">Rétablir</span></button>
    <button class="btn btn-sm" id="at-export" title="Les équipes, ce qu’elles préparent et les chemins, dans un classeur Excel">${pic('telecharger')}Équipes et chemins</button>
    <button class="btn btn-sm" id="at-export-horaires" title="L’heure de début de chaque équipe, dans un petit classeur Excel à modifier puis réimporter">${pic('telecharger')}Horaires</button>
    <button class="btn btn-sm" id="at-import-btn" title="Réimporter un classeur d’équipes et de chemins, ou d’horaires, modifié dans Excel">${pic('importer')}Importer</button>
    <input id="at-import" type="file" accept=".xlsx,.json" hidden>
    <!-- (Évolution 22 e : ces boutons sont rangés dans le tableau de « Fichiers » au démarrage ; la page garde ce lien.
         PROMPT 45c e : un lien, pas un bouton — il mène à une autre page.) -->
    <a href="#" class="lien-discret vers-fichiers" data-page="u-sauvegarde" data-lieu="classeurs">Importer ou exporter : Fichiers →</a>
    <!-- (PROMPT 45c c : « Tous les temps par vol » n'est plus une entrée de la liste des services ; un lien, en tête de page.) -->
    <a href="#" class="lien-discret se-vers-temps" data-sous="mu-services" data-page="mu-commandes" data-lieu="recap">Tous les temps par vol : Commandes →</a>
  </div>
</div>
<!-- Le dernier message, caché : il s'affiche en notification (notifications.js). -->
<p id="at-status" hidden></p>
<!-- (PROMPT 45c e : « Points à regarder ici » ne se déplie plus : une ligne ; ses points sont dans « Contrôles ».) -->
<p id="at-anomalies" class="at-anomalies at-anomalies-ligne" data-sous="mu-flux" hidden></p>
<section id="mu-commandes" class="mu mu-commandes" data-sous="mu-commandes" aria-label="Commandes"></section>
<section id="mu-pas" class="mu mu-pas" data-sous="mu-pas" aria-label="Contrôles"></section>
<section id="mu-flux" class="mu mu-flux" data-sous="mu-flux" aria-label="Les chemins de production"></section>
<section id="mu-services" class="mu mu-services" data-sous="mu-services" aria-label="Les services de l’unité"></section>
<div id="at-indicateurs" class="at-indicateurs" data-sous="hors-page"></div>
<div id="at-planning" class="at-planning" data-sous="at-planning"></div>
<section id="at-charge" class="at-charge" data-sous="at-planning" aria-label="La charge de la journée, équipe par équipe" hidden></section>

<!-- « Équipes une par une » et « Horaires des équipes » ne sont plus des pages (évolution 22 b) : une équipe se règle
     dans sa fiche, dans « Services et équipes ». Le classeur Excel des équipes reste : ses boutons rejoignent « Fichiers ». -->
<div id="rc-classeur" data-sous="hors-page">
  <button class="btn btn-sm" id="rc-export" title="Toutes les équipes dans un classeur Excel de paramétrage : jour, heure de départ, personnes, commandes dans l’ordre">${pic('telecharger')}Exporter</button>
  <button class="btn btn-sm" id="rc-import-btn" title="Réimporter le classeur des équipes modifié">${pic('importer')}Importer</button>
  <input id="rc-import" type="file" accept=".xlsx" hidden>
</div>
<h3 class="at-titre" data-sous="at-repas">Les commandes à préparer <span class="pc-sous">une par compagnie et par classe, pour la journée</span></h3>
<div id="at-repas-barre" class="at-barre at-repas-barre" data-sous="at-repas"></div>
<div id="at-classes" data-sous="at-repas"></div>
<div id="at-etapes" class="at-etapes" data-sous="at-repas"><div id="at-etapes-corps" class="pc"></div></div>`;
    }

    lier() {
      const hote = this.a.hote();
      const on = (id, ev, fn) => document.getElementById(id).addEventListener(ev, fn);
      on('at-undo', 'click', () => this.histoire(false));
      on('at-redo', 'click', () => this.histoire(true));
      on('at-export', 'click', () => this.exporter());
      on('at-export-horaires', 'click', () => this.exporterHoraires());
      on('at-import-btn', 'click', () => document.getElementById('at-import').click());
      on('at-import', 'change', e => this.importer(e));
      on('rc-export', 'click', () => this.exporterRecapCases());
      on('rc-import-btn', 'click', () => document.getElementById('rc-import').click());
      on('rc-import', 'change', e => this.importerRecapCases(e));

      // Un seul écouteur pour toute la liste : les cartes sont redessinées à
      // chaque changement, des écouteurs par carte fuiraient.
      hote.addEventListener('click', e => {
        // Prompt 45b (b) : le nom d'une commande mène à sa fiche, dans « Commandes ».
        const f = e.target.closest('[data-at-fiche]');
        if (f) { e.preventDefault(); if (this.a.commande) this.a.commande(f.dataset.atFiche); return; }
        const b = e.target.closest('[data-at-action]'); if (!b) return;
        const id = b.closest('[data-at]')?.dataset.at;
        this.action(b.dataset.atAction, id, b.dataset);
      });
      // « Trier par » (prompt 45b b) : la liste des commandes se trie, les exceptions toujours d'abord.
      hote.addEventListener('change', e => {
        const t = e.target.closest && e.target.closest('[data-at-tri]'); if (!t) return;
        this.triRepas = { cle: t.value, sens: 1 };
        this.rendreClasses(this.resultat);
        const n = document.querySelector('#at-repas-barre [data-at-tri]'); if (n) n.focus({ preventScroll: true });
      });
      // Le matériel se règle dans une autre vue (Réglages de la simulation) : on
      // l'écoute là où il est, quel que soit l'ordre de construction des vues.
      const ou = el => (el.closest('#rg-sim-materiel') ? { id: null } : hote.contains(el) ? { id: el.closest('[data-at]')?.dataset.at } : null);
      // Une heure s'enregistre quand on quitte le champ, ou sur Entrée (retour
      // d'usage du 29/09) : le champ natif annonçait « change » dès le premier
      // chiffre, et il fallait l'attendre. Le champ en 24 h (champs.js, étape 7)
      // ne l'annonce qu'une fois l'heure tapée, et au propre.
      document.addEventListener('change', e => {
        const el = e.target; if (!el.dataset || !el.dataset.atChamp) return;
        const lieu = ou(el); if (!lieu) return;
        this.saisir(el.dataset.atChamp, lieu.id, el);
      });
    }

    /* ---- actions ----------------------------------------------------- */

    /* Le handling en un geste : sa case, et au bout de chaque chemin. Il vit
     * dans son service à lui, jamais dans CF départ food (la zone « handling »
     * du plan), où des checkeurs vérifient les trolleys. */
    brancherHandling() {
      // Évolution 41 (PROMPT 45g b) : `serviceCree` dit que le geste a créé le service du handling dans le plan ; la page
      // le dit, et le défait avec le reste.
      const avant = new Set(this.a.services().map(s => s.id));
      const service = this.serviceHandling();
      const leService = this.a.services().find(s => s.id === service), nom = (leService || {}).nom || 'Handling';
      let r;
      this.changer(() => { r = PC.brancherHandling(this.state, service, nom, this.servicesHandling()); }, 'Handling en place.');
      return r && { ...r, serviceCree: !!leService && !avant.has(service) };
    }

    /* Le service du handling : celui qui en a déjà la case, sinon un service qui
     * porte ce nom, sinon un service « Handling » créé pour lui. */
    serviceHandling() {
      const aCase = (this.state.ateliers || []).find(a => a.type === 'handling');
      if (aCase) return aCase.service;
      const nomme = this.a.services().find(s => /handling|chargement/i.test(s.nom));
      if (nomme) return nomme.id;
      return (this.a.creerHandling && this.a.creerHandling()) || 'handling';
    }

    /* Les services de handling : ceux qui en ont une case, et ceux qui en portent le nom. */
    servicesHandling() {
      return [...new Set((this.state.ateliers || []).filter(a => a.type === 'handling').map(a => a.service)
        .concat(this.a.services().filter(s => /handling|chargement/i.test(s.nom)).map(s => s.id)))];
    }

    /* Les cases de handling d'avant, une par commande. */
    anciensHandlings() { return PC.anciensHandlings(this.state, this.servicesHandling()); }

    /* Un poste de mise à disposition, une case : fond les cases d'avant. */
    fondreDispos(etat) {
      return PC.partagerDispos(etat, id => (this.a.services().find(x => x.id === id) || {}).nom || id);
    }
    messageFonte(r) {
      const noms = r.services.map(id => (this.a.services().find(x => x.id === id) || {}).nom || id).join(', ');
      return noms + ' : ' + r.converties + (r.converties > 1 ? ' équipes deviennent ' : ' équipe devient ')
        + (r.services.length > 1 ? 'une par poste' : 'une seule') + ', aux mêmes heures.';
    }

    /** Changer la nature d'une case (Équipes › Services et équipes : ce que fait le service). */
    typer(a, v) { typer(a, v); }

    action(quoi, id, data) {
      const a = this.state.ateliers.find(x => x.id === id);
      switch (quoi) {
        case 'handling-convertir': {
          // Évolution 45 (d) : la phrase de la carte du handling (`phraseDuHandling`), en moins de 12 mots.
          const r = this.brancherHandling();
          if (r) this.rendre(phraseDuHandling(r));
          return;
        }
        case 'chemin': return this.a.chemin ? this.a.chemin(data.classe, a ? a.service : '') : undefined;
        // La règle ⚡ : ne travailler que si une compagnie a assez de vols ce jour-là.
        case 'cond-ajouter': {
          const autres = this.equipesSinon(a);
          // Un refus dit quoi faire (règle 21, évolution 48 c) : une autre équipe du service reprend les jours sans.
          if (!autres.length) return this.rendre('Refusé : ajoutez d’abord une autre équipe à ce service.');
          const cies = this.compagniesDuJour();
          // La compagnie qui a le plus de vols ce jour-là (évolution 49 e 5 ; avant, un code écrit en dur passait d'abord).
          const cie = cies[0] || '*';
          const seuil = Math.max(1, P.compteDuJour(this.classes, cie, 'vols'));
          // Par défaut, l'équipe qui reprend absorbe la charge avec ses propres personnes.
          return this.changer(() => { a.condition = { cie, seuil, mesure: 'vols', sinon: autres[0].id, absorbe: true }; },
            'Condition ajoutée.');
        }
        case 'cond-retirer':
          return this.changer(() => { delete a.condition; }, '« ' + a.nom + ' » travaille tous les jours.');
        // Dans la liste des cases : aller la régler dans un chemin ; faute de
        // chemin qui passe par elle, elle se déplie sur place.
        case 'ouvrir':
          this.ouvert = this.ouvert === id ? null : id; return this.rendre();
        // Rien à valider : la saisie est enregistrée à chaque frappe. Le bouton
        // referme la fiche et le dit — sans lui, on cherche un « créer »
        // qui n'existe pas et on doute que l'atelier existe.
        case 'fermer':
          this.ouvert = null;
          return this.rendre('Fiche de « ' + a.nom + ' » refermée : tout est enregistré.');
        // Supprimer se fait tout de suite : la notification porte « Annuler » (08/10).
        case 'supprimer':
          return this.changer(() => { this.state.ateliers = this.state.ateliers.filter(x => x.id !== id); },
            'Équipe « ' + a.nom + ' » supprimée : ses commandes sautent cette étape.');
        case 'dupliquer':
          return this.changer(() => {
            const c = clone(a); c.id = uid(); c.nom = (a.nom + ' (2)').slice(0, 160);
            this.state.ateliers.splice(this.state.ateliers.indexOf(a) + 1, 0, c);
          }, 'Équipe dupliquée.');
        case 'lot-ajouter':
          return this.changer(() => a.lots.push([]), 'Ligne ajoutée : choisissez ce qu’elle fabrique.');
        case 'lot-retirer':
          return this.changer(() => a.lots.splice(+data.index, 1), 'Fabrication retirée.');
        case 'lot-monter':
          return this.changer(() => { const i = +data.index; if (i > 0) a.lots.splice(i - 1, 0, a.lots.splice(i, 1)[0]); }, 'Ordre modifié.');
        case 'lot-descendre':
          return this.changer(() => { const i = +data.index; if (i < a.lots.length - 1) a.lots.splice(i + 1, 0, a.lots.splice(i, 1)[0]); }, 'Ordre modifié.');
        case 'classe-retirer':
          return this.changer(() => { a.lots[+data.index] = a.lots[+data.index].filter(c => c !== data.classe); }, 'Classe retirée.');
        case 'lot-tout':
          return this.changer(() => { a.lots = [this.classes.map(c => c.id)]; },
            'Tout sur une seule ligne : ces classes sortiront ensemble.');
        case 'lot-separer':
          return this.changer(() => { a.lots = this.classes.map(c => [c.id]); },
            'Une ligne par classe, dans l’ordre des échéances.');
        // Une compagnie sans chargement redevient à charger (évolution 21 e) : l'avis revient.
        case 'sans-chargement-oter': return this.regleSansChargement(data.cie, false);
        // Les arrêts de la ligne robot : une seule ligne, les mêmes arrêts pour
        // toutes les cases qui y travaillent.
        case 'arret-ligne-ajouter':
          return this.changer(() => { const l = this.robotsDeLigne(a); const arr = (a.arretsLigne || []).concat([{ de: '12:15', a: '13:00' }]); for (const x of l) x.arretsLigne = arr.map(y => ({ ...y })); }, 'Arrêt de la ligne ajouté.');
        case 'arret-ligne-retirer':
          return this.changer(() => { const l = this.robotsDeLigne(a); const arr = (a.arretsLigne || []).filter((_, i) => i !== +data.index); for (const x of l) { if (arr.length) x.arretsLigne = arr.map(y => ({ ...y })); else delete x.arretsLigne; } }, 'Arrêt de la ligne retiré.');
        case 'pause-ajouter':
          return this.changer(() => a.pauses.push({ de: '12:00', a: '12:45' }), 'Arrêt ajouté.');
        case 'pause-retirer':
          return this.changer(() => a.pauses.splice(+data.index, 1), 'Arrêt retiré.');
        case 'creneau-ajouter':
          return this.changer(() => {
            const d = (a.creneaux || [])[(a.creneaux || []).length - 1];
            a.creneaux = (a.creneaux || []).concat([d ? { de: d.a, a: d.a < '20:00' ? String(Math.min(23, +d.a.slice(0, 2) + 8)).padStart(2, '0') + ':00' : '23:59', n: d.n }
              : { de: a.debut || '04:00', a: '14:00', n: Math.max(2, (a.simultanes || 1) * 2) }]);
          }, 'Créneau ajouté : chaque vol attend ses chauffeurs.');
        case 'plan-en-creneaux': {
          const r = this.resultat, vue = r && r.ok ? r.ateliers.find(x => x.id === a.id) : null, pl = vue && vue.planChauffeurs;
          if (!pl) return this.rendre('Aucun plan calculé à reprendre.');
          return this.changer(() => {
            a.creneaux = pl.vacations.map(v => ({ de: v.debut, a: P.hhmm((v.de + pl.presence) % 1440), n: v.n, ...(v.vehicule === 'vl' ? { type: 'vl' } : {}) }));
            const c = { ...(a.chauffeurs || {}) }; delete c.mode; a.chauffeurs = c;
          }, 'Le plan devient des créneaux saisis : ' + pl.total + ' chauffeurs.');
        }
        case 'creneau-retirer':
          return this.changer(() => { a.creneaux.splice(+data.index, 1); },
            a.creneaux.length > 1 ? 'Créneau retiré.' : 'Dernier créneau retiré : retour à « N vols à la fois ».');
        // La plonge conditionnelle (évolution 6) regarde le sale à son début.
        case 'sale-a-debut':
          return this.changer(() => { if (a.condition) { const k = { ...a.condition }; delete k.a; a.condition = k; } }, 'Elle regarde le sale en attente à son début.');
        case 'tunnel-ajouter':
          return this.changer(() => a.tunnels.push({ nom: 'Tunnel ' + (a.tunnels.length + 1), debit: 300, personnes: 1, actif: true }),
            'Tunnel ajouté : son débit s’ajoute à celui de la plonge.');
        case 'tunnel-retirer':
          return this.changer(() => a.tunnels.splice(+data.index, 1), 'Tunnel retiré.');
        case 'vague-ajouter':
          return this.changer(() => {
            const d = a.vagues[a.vagues.length - 1] || { debut: '06:00', jour: 0 };
            const t = Math.min(23 * 60 + 59, P.minutes(d.debut) + 6 * 60);
            a.vagues.push({ debut: String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'), jour: d.jour || 0 });
          }, 'Vague ajoutée : chaque commande prend la vague qui précède son besoin.');
        case 'vague-retirer':
          return this.changer(() => { if (a.vagues.length > 1) a.vagues.splice(+data.index, 1); }, 'Vague retirée.');
        case 'separer': {
          const sv = data.service, nomSv = (this.a.services().find(x => x.id === sv) || {}).nom || sv;
          let n = 0;
          this.changer(() => { n = PC.separerParCommande(this.state, sv, nomSv, this.classes); }, '');
          return this.rendre(nomSv + ' : ' + n + (n > 1 ? ' équipes, une par commande' : ' équipe') + ', à sa première vague.');
        }
        case 'avant-fonte': {
          let copie = null;
          try { copie = JSON.parse(localStorage.getItem(CLE + '-avant-fonte') || 'null'); } catch (e) { copie = null; }
          if (!copie || !copie.etat) return this.rendre('Aucune copie d’avant la fusion.');
          this.changer(() => { this.state = valider(copie.etat); }, 'Organisation d’avant la fusion (' + String(copie.le || '').slice(0, 16).replace('T', ' ') + ') rétablie : légumerie et magasin séparés.');
          try { localStorage.removeItem(CLE + '-avant-fonte'); } catch (e) { /* rien */ }
          return this.rendre();
        }
        case 'boutiques': {
          const ids = this.state.ateliers.filter(x => x.type === 'dispo' && x.permanent === false && PC.SERVICES_DISPO.includes(x.service)).map(x => x.id);
          return this.changer(() => { for (const x of this.state.ateliers) if (ids.includes(x.id)) { x.permanent = true; x.ouverture = { de: '07:00', a: '18:00' }; } },
            ids.length + (ids.length > 1 ? ' équipes' : ' équipe') + ' en mise à disposition, de 07:00 à 18:00.');
        }
        case 'fantome-effacer':
          if (this.a.effacerService) this.a.effacerService(data.service, null);
          return;
        // Évolution 47 (e) : réunir les équipes de robot d'une ligne (`data.service` : sa clé, « service|jour ») en une à
        // shifts ; le geste passe par l'historique : « Annuler » et Ctrl+Z rendent les équipes d'avant.
        case 'robots-reunir': {
          if (!RR()) return;
          const calcule = x => this.robotCalcule(x), g = RR().lignes(this.state, calcule).find(x => x.cle === data.service);
          const message = g ? '« ' + g.nom + ' » : ' + g.equipes.length + ' équipes réunies, ' + g.shifts + ' shifts.' : '';
          return this.changer(() => { RR().reunir(this.state, data.service, calcule); }, message);
        }
        case 'oublier-copie':
          try { localStorage.removeItem(CLE + '-avant-fonte'); } catch (e) { /* rien */ }
          return this.rendre('Copie d’avant la fusion oubliée.');
        case 'dispo-partager': {
          let r;
          this.changer(() => { r = this.fondreDispos(this.state); }, '');
          if (r) this.rendre(this.messageFonte(r));
          return;
        }
        // « Vérifications au plus » : revenir à la valeur par défaut (évolution 50 d) ; le champ ne se montre plus.
        case 'ch-defaut':
          if (data.cle !== 'iterationsMax') return;
          return this.changer(() => { const c = { ...(a.chauffeurs || {}) }; delete c.iterationsMax; a.chauffeurs = c; },
            '« ' + a.nom + ' » : vérifications au plus, la valeur par défaut.');
        case 'duree-retirer':
          return this.changer(() => { for (const m of ['durees', 'allers', 'retours', 'volsCamion', 'escale', 'quaiDepart', 'dechargement', 'quaiRetour', 'volsVL', 'quaiParVol', 'dureesVL', 'dechargementVL']) if (a[m]) { const d = { ...a[m] }; delete d[data.cie]; a[m] = d; } },
            'Durée retirée : ' + data.cie + ' prend la durée de toutes les compagnies.');
        // Prompt 45b (b) : « Retirer du programme » a quitté le menu « … » de chaque rangée (il se fait dans la fiche de la
        // commande, ou dans « Chemins › Commandes exclues et ajoutées ») ; les en-têtes ne trient plus : « Trier par ».
        case 'repas-vue': return this.voirRepas(data.vue);
        case 'classe-retablir':  return this.retablirClasse(data.classe);
      }
    }

    /* Un champ qui déclenche `change` est encore en train de perdre le focus :
     * remplacer tout de suite le HTML qui le contient fait échouer le rendu.
     * On laisse le navigateur finir, puis on redessine. */
    saisir(champ, id, el) {
      // Les réglages du matériel ne vivent pas dans une carte d'atelier : les
      // chercher par identifiant d'atelier les ferait disparaître en silence.
      if (champ.startsWith('mat-')) {
        const v = el.type === 'checkbox' ? el.checked : el.value;
        const data = { cabine: el.dataset.cabine, part: el.dataset.part };
        setTimeout(() => this.appliquerMateriel(champ, v, data), 0);
        return;
      }
      if (!this.state.ateliers.some(x => x.id === id)) return;
      const v = el.value;
      // L'équipe se cherche quand la saisie s'applique, pas avant (PROMPT 64) : chaque changement remplace l'état des
      // équipes (`valider`) ; une seconde saisie arrivée avant que la première ne soit appliquée changeait l'équipe de
      // l'état d'avant, et se perdait sans rien dire.
      setTimeout(() => { const a = this.state.ateliers.find(x => x.id === id); if (a) this.appliquerSaisie(champ, a, el, v); }, 0);
    }

    appliquerMateriel(champ, v, data) {
      this.changer(() => {
        const m = this.state.materiel;
        if (champ === 'mat-actif') m.actif = !!v;
        if (champ === 'mat-unite') {
          const { cabine } = data || {};
          if (m.unites[cabine]) m.unites[cabine].parVol = Math.max(0, parseFloat(v) || 0);
        }
        if (champ === 'mat-stock') m.stockInitial = Math.max(0, parseInt(v, 10) || 0);
        if (champ === 'mat-delai') m.delaiRetour = Math.max(0, parseInt(v, 10) || 0);
        // Le sale de la veille (évolution 6) : vide ou zéro, rien.
        if (champ === 'mat-sale') { const n = parseFloat(String(v).replace(',', '.')); if (n > 0) m.saleInitial = n; else delete m.saleInitial; }
        if (champ === 'mat-retours' && P.SOURCES_RETOURS.includes(v)) m.retours = v;
      }, this.direMateriel(champ, v, data));
    }

    /** Ce qu'a changé un réglage du matériel, en moins de douze mots, dans sa notification (évolution 37, PROMPT 45e ;
     *  charte, règle 19) : avant, une saisie ne disait que « Enregistré. », une routine que notifications.js tait. */
    direMateriel(champ, v, data) {
      const entier = Math.max(0, parseInt(v, 10) || 0), nombre = x => String(x).replace('.', ',');
      switch (champ) {
        case 'mat-retours':
          return v === 'j1' ? 'Retours : le lendemain du départ, à la même heure.' : v === 'planche' ? 'Retours : la planche retour du handling.' : 'Retours : les lignes retour du programme de vols.';
        case 'mat-actif': return v ? 'Matériel en boucle : déclarez la plonge et qui en emporte.' : 'Compte du matériel abandonné.';
        case 'mat-stock': return 'Propre à l’ouverture : ' + entier + ' u.';
        case 'mat-delai': return 'Délai après atterrissage : ' + entier + ' min.';
        case 'mat-sale': { const n = parseFloat(String(v).replace(',', '.')); return n > 0 ? 'Sale de la veille : ' + nombre(n) + ' u.' : 'Sale de la veille : aucun.'; }
        case 'mat-unite': return (data && data.cabine ? data.cabine + ' : ' : '') + nombre(Math.max(0, parseFloat(v) || 0)) + ' u par vol.';
        default: return 'Enregistré.';
      }
    }

    appliquerSaisie(champ, a, el, v) {
      const ok = this.changer(() => {
        switch (champ) {
          case 'nom': {
            // Jamais vide ; unique dans son service seulement (retour d'usage du
            // 08/10 : l'équipe « CRL » de la Dotation, quand la Cuisine a aussi
            // la sienne). Dans Excel, deux équipes de même nom se distinguent
            // par leur service : « CRL · Dotation » (voir OrlyEchanges).
            const n = String(v).trim();
            if (!n) throw new Error('une équipe a besoin d’un nom : elle garde « ' + a.nom + ' ».');
            const pris = this.state.ateliers.some(x => x !== a && x.service === a.service && String(x.nom).trim().toUpperCase() === n.toUpperCase());
            if (pris) throw new Error('« ' + n + ' » est déjà le nom d’une autre équipe de ce service.');
            a.nom = n; break;
          }
          // Le travail d'une commande dans cette case, pour sa journée ; vide = celui du barème.
          // Saisi en heures (08/10), gardé en minutes.
          case 'heures': {
            const cls = el.dataset.classe, m = { ...(a.minutes || {}) }, x = P.versMinutes(v);
            if (x === null) delete m[cls]; else m[cls] = Math.max(0, x);
            if (Object.keys(m).length) a.minutes = m; else delete a.minutes;
            break;
          }
          case 'service': {
            // Un nom par défaut (« Cuisine TX BC ») suit le service ; un nom choisi reste.
            const nomDe = id => (this.a.services().find(x => x.id === id) || {}).nom || id;
            const ancien = nomDe(a.service);
            if (a.nom === ancien || a.nom.startsWith(ancien + ' ')) a.nom = PC.nomLibre(this.state, nomDe(v) + a.nom.slice(ancien.length));
            a.service = v; break;
          }
          case 'debut': a.debut = v; break;
          case 'jour': a.jour = a.type === 'handling' ? 0 : a.type === 'lavage' ? Math.max(-1, Math.min(1, parseInt(v, 10) || 0)) : Math.min(0, parseInt(v, 10) || 0); break;
          case 'personnes': a.personnes = Math.max(0, parseInt(v, 10) || 0); delete a.personnesSaisies; break;
          case 'debit': a.debit = Math.max(1, parseFloat(v) || 1); break;
          // Le débit d'une commande sur ce robot ; vide = celui du robot.
          case 'debit-cmd': {
            const cls = el.dataset.classe, d = { ...(a.debits || {}) };
            if (v === '' || !(+v > 0)) delete d[cls]; else d[cls] = +v;
            if (Object.keys(d).length) a.debits = d; else delete a.debits;
            break;
          }
          case 'personnesMin': {
            // Une chaîne manuelle (évolution 42) : son minimum est obligatoire, et saisi — ni vide, ni deviné ; 1 au moins
            // (évolution 45 a) : une chaîne qui tournerait à 0 personne n'a pas de sens.
            if (estChaine(a) && !(/^\s*\d{1,3}\s*$/.test(String(v)) && parseInt(v, 10) >= 1)) throw new Error(String(v).trim() ? 'Minimum pour tourner : un nombre entier de personnes, 1 ou plus.' : 'Minimum pour tourner : à saisir, un nombre entier de personnes.');
            const n = Math.max(0, parseInt(v, 10) || 0);
            // Entre son minimum et ses postes de travail (évolution 21 b) : le minimum ne passe pas au-dessus.
            if (Number.isInteger(a.personnesMax) && n > a.personnesMax) throw new Error('Minimum pour tourner : au plus ses postes de travail (' + a.personnesMax + '). Augmentez-les d’abord, ou videz-les.');
            a.personnesMin = n;
            break;
          }
          // Ne vient que s'il reste du sale (évolution 6) : la case, l'heure, le seuil.
          case 'sale-condition': if (el.checked) a.condition = { mesure: 'sale' }; else delete a.condition; break;
          // La règle : le sale à une heure, ou le retard que le matin n'absorbe pas ; l'une remplace l'autre.
          case 'sale-mesure': a.condition = { mesure: v === 'absorbable' ? 'absorbable' : 'sale' }; break;
          case 'sale-equipe': a.condition = { mesure: 'absorbable', ...(v ? { equipe: v } : {}) }; break;
          case 'sale-a': {
            // Son début : rien d'enregistré, l'heure suit son début.
            const k = { ...(a.condition || {}), mesure: 'sale' };
            P.minutes(v.trim());
            if (v.trim() === a.debut) delete k.a; else k.a = v.trim();
            a.condition = k; break;
          }
          case 'sale-seuil': {
            const k = { ...(a.condition || {}), mesure: 'sale' }, n = +String(v).replace(',', '.');
            if (v === '') delete k.seuil;
            else if (!Number.isFinite(n) || n < 0) throw new Error('Seuil : un nombre d’unités, positif ou nul ; vide, 1.');
            else k.seuil = n;
            a.condition = k; break;
          }
          // L'ordre de ses lots (correction 6) : le sien, ou la règle générale.
          case 'ordreSouple': if (v === 'souple') a.ordreSouple = true; else if (v === 'strict') a.ordreSouple = false; else delete a.ordreSouple; break;
          // Son poste de travail dans la vue en direct : un choix, ou le défaut de la vue.
          case 'poste': if (POSTES_DIRECT.includes(v)) a.poste = v; else delete a.poste; break;
          // Ses postes de travail (renforts) : vide, pas de limite.
          case 'personnesMax': {
            const n = +v;
            if (v === '') delete a.personnesMax;
            else if (!Number.isInteger(n) || n < 1 || n > 999) throw new Error('Postes de travail : un nombre entier de 1 à 999, ou vide.');
            // Un robot (évolution 21 b) : son effectif calculé va de son minimum à ses postes de travail.
            else if (a.type === 'robot' && n < (a.personnesMin === undefined ? 1 : a.personnesMin)) throw new Error('Postes de travail : au moins son minimum pour tourner (' + (a.personnesMin === undefined ? 1 : a.personnesMin) + '), ou vide.');
            // Une chaîne manuelle (évolution 42) : la même borne, quand son minimum est saisi.
            else if (estChaine(a) && Number.isInteger(a.personnesMin) && n < a.personnesMin) throw new Error('Postes de travail : au moins son minimum pour tourner (' + a.personnesMin + '), ou vide.');
            else a.personnesMax = n;
            break;
          }
          case 'type': typer(a, v); break;
          case 'consomme': a.materiel = el.checked ? 'consomme' : undefined; break;
          // Fait aussi l'étape d'avant, à la chaîne : ses commandes quittent les
          // cases de cette étape — la case les fait désormais (« fusion des 2 cases »).
          case 'fusion': {
            if (!v) { delete a.fusion; break; }
            a.fusion = v;
            const miennes = new Set(a.lots.flat());
            for (const x of this.state.ateliers) {
              if (x === a || x.service !== v || !(x.type === 'manuel' || x.type === 'robot')) continue;
              x.lots = x.lots.map(l => l.filter(c => !miennes.has(c))).filter(l => l.length);
            }
            break;
          }
          case 'cond-cie': if (a.condition) a.condition.cie = v || '*'; break;
          case 'cond-seuil': if (a.condition) a.condition.seuil = Math.max(1, parseInt(v, 10) || 1); break;
          case 'cond-mesure': if (a.condition) a.condition.mesure = v === 'repas' ? 'repas' : 'vols'; break;
          case 'cond-sinon': if (a.condition) a.condition.sinon = v; break;
          case 'cond-renfort': if (a.condition) {
            delete a.condition.renfort; delete a.condition.absorbe;
            if (v === '-') a.condition.absorbe = true; else if (v) a.condition.renfort = v;
          } break;
          case 'tunnel-nom': a.tunnels[+el.dataset.index].nom = v; break;
          case 'tunnel-debit': a.tunnels[+el.dataset.index].debit = Math.max(0, parseFloat(v) || 0); break;
          case 'tunnel-actif': a.tunnels[+el.dataset.index].actif = el.checked; break;
          case 'tunnel-personnes': a.tunnels[+el.dataset.index].personnes = Math.max(0, parseInt(v, 10) || 0); break;
          case 'tunnel-vitesse': {
            const x = parseFloat(String(v).replace(',', '.'));
            if (Number.isFinite(x) && x > 0 && x !== 1) a.tunnels[+el.dataset.index].vitesse = Math.min(10, x); else delete a.tunnels[+el.dataset.index].vitesse;
            break;
          }
          case 'plafond': a.plafond = Math.max(0, parseFloat(v) || 0); break;
          case 'permanent': a.permanent = el.checked; if (!el.checked) delete a.ouverture; break;
          // Quand elle sert : toujours, aux heures d'ouverture (une boutique), ou par vagues.
          case 'mode-dispo':
            if (v === 'vagues') { a.permanent = false; delete a.ouverture; }
            else { a.permanent = true; if (v === 'boutique') a.ouverture = a.ouverture || { de: '07:00', a: '18:00' }; else delete a.ouverture; }
            break;
          case 'ouverture-de': a.ouverture = { ...(a.ouverture || { a: '18:00' }), de: v }; break;
          case 'ouverture-a': a.ouverture = { ...(a.ouverture || { de: '07:00' }), a: v }; break;
          // Les vagues d'une mise à disposition : l'heure et le jour de chacune.
          case 'vague-debut': a.vagues[+el.dataset.index].debut = v; break;
          case 'vague-jour': a.vagues[+el.dataset.index].jour = parseInt(v, 10) || 0; break;
          case 'simultanes': a.simultanes = Math.max(1, Math.min(50, parseInt(v, 10) || 1)); break;
          // Saisi en heures, gardé en minutes.
          case 'avance': a.avance = Math.max(0, Math.min(1440, Math.round((parseFloat(String(v).replace(',', '.')) || 0) * 60))); break;
          // (Une compagnie qu'un handling charge sort de la liste « sans chargement » à la validation : évolution 21 e.)
          case 'compagnies': a.compagnies = [...new Set(String(v).split(/[\s,;]+/).map(x => x.trim().toUpperCase()).filter(Boolean))].slice(0, 100); break;
          // Où se range ce qui attend le chargement, dans la vue en direct (évolution 20 c) : un réglage d'affichage.
          case 'attente': this.regleAttente(a.service, v); break;
          case 'effectif': this.regleEffectifEquipe(a, v); break;
          // Saisies en heures par vol (08/10), gardées en minutes.
          case 'appui-h': {
            const cie = el.dataset.cie, d = { ...(a.minutesVol || {}) }, x = P.versMinutes(v);
            if (x === null) delete d[cie]; else d[cie] = Math.max(0, Math.min(1440, x));
            a.minutesVol = d; break;
          }
          case 'duree': {
            const cie = el.dataset.cie, d = { ...(a.durees || {}) };
            if (v === '' || !Number.isFinite(+v)) { if (cie !== P.TOUTES) delete d[cie]; } else d[cie] = Math.max(0, Math.min(1440, +v));
            a.durees = d; break;
          }
          // Le handling : long ou court courrier, chauffeurs par vol, créneaux.
          case 'categorie': {
            const l = new Set(a.longs || []); if (v === 'long') l.add(el.dataset.cie); else l.delete(el.dataset.cie);
            a.longs = [...l].sort(); break;
          }
          case 'chauffeurs-long': a.chauffeurs = { ...(a.chauffeurs || {}), long: Math.max(1, parseInt(v, 10) || 1) }; break;
          case 'chauffeurs-court': a.chauffeurs = { ...(a.chauffeurs || {}), court: Math.max(1, parseInt(v, 10) || 1) }; break;
          case 'camions': a.camions = Math.max(0, parseInt(v, 10) || 0); break;
          case 'temps': {
            const m = el.dataset.map, cie = el.dataset.cie, d = { ...(a[m] || {}) };
            if (v === '' || !Number.isFinite(+v)) delete d[cie];
            else d[cie] = m === 'volsCamion' ? Math.max(1, Math.min(10, Math.round(+v))) : m === 'volsVL' ? Math.max(1, Math.min(20, Math.round(+v))) : Math.max(0, Math.min(1440, +v));
            a[m] = d;
            // « Toutes les compagnies » : c'est aussi le nombre de vols par camion du handling.
            if (m === 'volsCamion' && cie === P.TOUTES) { a.volsParCamion = d[cie] || 1; delete d[cie]; }
            break;
          }
          case 'creneau-de': a.creneaux[+el.dataset.index].de = v; break;
          case 'creneau-a': a.creneaux[+el.dataset.index].a = v; break;
          case 'creneau-n': a.creneaux[+el.dataset.index].n = Math.max(0, parseInt(v, 10) || 0); break;
          // Le handling 24 h/24 (banc d'essai) : ses réglages ne s'enregistrent que saisis.
          // « Comment il charge » (évolution 50) : une liste de choix, sur la même clé qu'avant (la case d'une ancienne page aussi).
          case 'handling24h': if (el.type === 'checkbox' ? el.checked : v === '24h') a.handling24h = true; else delete a.handling24h; break;
          case 'h24': {
            const k = el.dataset.cle;
            if (!['entreAvions', 'dechargementsParTournee', 'margeDepart', 'margeEscaleCourte', 'delaiArrivee', 'camionsVL'].includes(k)) break;
            if (v === '' || !Number.isFinite(+v)) delete a[k]; else a[k] = Math.max(0, Math.round(+v));
            break;
          }
          // Le véhicule d'une compagnie : gros camion, VL toute la journée, ou VL à partir d'une heure (avant, gros camion).
          case 'vehicule': {
            const cie = el.dataset.cie, l = new Set(a.vl || []), des = { ...(a.vlDes || {}) };
            if (v === 'vl') l.add(cie); else l.delete(cie);
            if (v === 'des') des[cie] = des[cie] || '12:00'; else delete des[cie];
            if (l.size) a.vl = [...l].sort(); else delete a.vl;
            if (Object.keys(des).length) a.vlDes = des; else delete a.vlDes;
            break;
          }
          // L'échange sur le même avion, pour une compagnie : décharger puis charger dans la même visite.
          case 'echange': {
            const l = new Set(a.echange || []); if (el.checked) l.add(el.dataset.cie); else l.delete(el.dataset.cie);
            if (l.size) a.echange = [...l].sort(); else delete a.echange;
            break;
          }
          case 'vl-des': {
            const cie = el.dataset.cie, h = String(v).trim().replace('h', ':');
            if (!h) throw new Error('une heure, au format hh:mm (sinon, choisissez « gros camion » ou « VL »)');
            a.vlDes = { ...(a.vlDes || {}), [cie]: h }; break;
          }
          case 'creneau-type': { const c = a.creneaux[+el.dataset.index]; if (v === 'vl') c.type = 'vl'; else delete c.type; break; }
          // Les chauffeurs calculés au plus juste (banc d'essai) : le mode et ses réglages, seulement saisis.
          case 'chauffeurs-mode': { const c = { ...(a.chauffeurs || {}) }; if (v === 'calcules') c.mode = 'calcules'; else delete c.mode; a.chauffeurs = c; break; }
          case 'ch-selon': { const c = { ...(a.chauffeurs || {}) }; if (el.checked) c.selonPreparation = true; else delete c.selonPreparation; a.chauffeurs = c; break; }
          case 'ch-nombre': {
            const k = el.dataset.cle, c = { ...(a.chauffeurs || {}) };
            if (!['pasDebut', 'retardPauseMax', 'iterationsMax'].includes(k)) break;
            if (v === '' || !Number.isFinite(+v)) delete c[k]; else c[k] = Math.round(+v);
            a.chauffeurs = c; break;
          }
          case 'ch-debuts': {
            const c = { ...(a.chauffeurs || {}) }, l = String(v).split(/[\s,;]+/).map(x => x.trim().replace('h', ':')).filter(Boolean);
            for (const x of l) P.minutes(x);   // une heure illisible est refusée, sous le champ
            if (l.length) c.debutsPossibles = l; else delete c.debutsPossibles;
            a.chauffeurs = c; break;
          }
          // La plonge : par vol, ou par débit. Elle lave d'une seule façon : ses
          // équipes changent ensemble (15/10), sinon le même matériel serait lavé deux fois.
          case 'plonge-mode': this.lavagePar(this.equipesDePlonge(a), v); break;
          // Une compagnie absente des vols du jour : sa ligne, au temps de toutes.
          case 'cie-nouvelle': {
            const cie = String(v).trim().toUpperCase().slice(0, 40); if (!cie) break;
            a.durees = { ...(a.durees || {}), [cie]: (a.durees || {})[cie] ?? (a.durees || {})[P.TOUTES] ?? 30 };
            break;
          }
          case 'duree-nouvelle':
            if (v) a.durees = { ...(a.durees || {}), [v]: (a.durees || {})[P.TOUTES] ?? 30 };
            el.value = '';
            break;
          case 'regime': a.regime = { ...a.regime, actif: el.checked }; break;
          case 'presence-contrat': {
            // Banc d'essai, évolution 11 e : vide, pas de contrat ; « HH:MM » ou des minutes.
            const n = minutesDePresence(v);
            if (String(v).trim() && !Number.isFinite(n)) throw new Error('Une présence au contrat s’écrit HH:MM, de 00:30 à 24:00.');
            if (Number.isFinite(n)) a.presenceContrat = n; else delete a.presenceContrat;
            break;
          }
          case 'presence': {
            // Vider le champ, c'est revenir au réglage général. « Durée d'une vacation », en 24 h/24 (évolution 50 b),
            // s'écrit HH:MM : la même clé, en minutes.
            const hm = /[:hH]/.test(String(v));
            const n = hm ? minutesDePresence(String(v).trim()) : parseInt(v, 10);
            if (hm && !Number.isFinite(n)) throw new Error('Une durée de vacation s’écrit HH:MM, de 00:30 à 24:00.');
            const suite = { ...a.regime }; delete suite.presence;
            if (Number.isFinite(n)) suite.presence = Math.max(30, n);
            a.regime = suite;
            break;
          }

          case 'lot-ajout': {
            const i = +el.dataset.index;
            if (v && !a.lots[i].includes(v)) a.lots[i].push(v);
            break;
          }
          // Ajouter une fabrication en un seul geste : la ligne naît remplie.
          // En deux temps — créer une ligne vide, puis la garnir — on ne
          // comprenait pas à quoi servait la ligne.
          case 'lot-nouveau':
            if (v && !a.lots.some(l => l.includes(v))) a.lots.push([v]);
            el.value = '';
            break;
          case 'arret-ligne-de': case 'arret-ligne-a': {
            const arr = (a.arretsLigne || []).map(y => ({ ...y })), i = +el.dataset.index;
            if (!arr[i]) break;
            arr[i][champ === 'arret-ligne-de' ? 'de' : 'a'] = v;
            for (const x of this.robotsDeLigne(a)) x.arretsLigne = arr.map(y => ({ ...y }));
            break;
          }
          // Un second robot : sa propre ligne, ses propres arrêts.
          case 'ligne-propre':
            if (el.checked) a.lignePropre = true;
            else { delete a.lignePropre; const autre = this.robotsDeLigne(a).find(x => x !== a && x.arretsLigne); if (autre) a.arretsLigne = autre.arretsLigne.map(y => ({ ...y })); }
            break;
          case 'pause-de': a.pauses[+el.dataset.index].de = v; break;
          case 'pause-a':  a.pauses[+el.dataset.index].a = v; break;
        }
      }, champ === 'plonge-mode' && this.equipesDePlonge(a).length > 1
        ? 'Les ' + this.equipesDePlonge(a).length + ' équipes de la plonge lavent maintenant ' + (v === 'vol' ? 'par vol' : 'au débit') + '.'
        // Entrer dans le genre « Chaîne manuelle », ou en sortir (évolution 42) : la notification le dit, avec « Annuler ».
        : champ === 'type' && (v === CHOIX_CHAINE) !== estChaine(a) ? direGenre(a, v)
        // « Comment il charge » (évolution 50) : la notification dit le choix, avec « Annuler ».
        : champ === 'handling24h' ? '« ' + a.nom + ' » charge ' + ((el.type === 'checkbox' ? el.checked : v === '24h') ? '24 h/24, en tournées.' : 'dans l’ordre des départs.')
        : 'Enregistré.', el);
      // Refusé : le champ reprend la valeur enregistrée. Le rendu, identique, ne
      // le redessinerait pas, et l'écran montrerait ce qui n'est pas retenu.
      if (!ok && el && el.isConnected) {
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = el.defaultChecked;
        else if (el.tagName === 'SELECT') for (const o of el.options) o.selected = o.defaultSelected;
        else el.value = el.defaultValue;
      }
    }

    /* Retirer une compagnie × classe, c'est aussi couper tous les liens que les
     * ateliers avaient avec elle : sinon ils désigneraient un identifiant qui
     * n'existe plus, et le modèle refuserait de tourner. Un lot vidé de sa
     * dernière classe disparaît avec elle.
     * Évolution 41 (PROMPT 45g a) : une commande que le programme de vols porte, un jour ou un autre (`idsDuProgramme`),
     * est exclue (`exclues`), même déclarée à la main : sa déclaration reste telle quelle, et « La remettre au programme »
     * la ramène avec elle. Avant, déclarée, elle perdait sa déclaration sans être exclue : elle restait au calcul, sans
     * équipe, et n'avait pas de « La remettre au programme ». Seule une commande que sa déclaration fait exister (aucun vol
     * ne la porte) perd sa déclaration, comme avant. */
    supprimerClasse(id) {
      const ajoutee = (this.state.ajoutees || []).some(c => P.idClasse(c.cie, c.cabine) === id);
      const duProgramme = new Set(this.idsDuProgramme() || []).has(id);
      // Évolution 43 (PROMPT 46a d 2) : la notification dit ce qui vient d'être fait, en moins de 12 mots, par le nom de
      // la commande ; ses équipes se lisent sur la page. Avant : « ZEN/YC retirée — 3 préparations chez … ».
      const message = P.libelleClasse(id) + ' retirée du programme.';
      this.changer(() => {
        for (const a of this.state.ateliers) {
          const restants = [];
          for (const l of a.lots) {
            if (!l.includes(id)) { restants.push(l); continue; }
            const reste = l.filter(c => c !== id);
            // Un lot vidé de sa dernière classe disparaît avec elle. Un lot
            // resté vide parce qu'on vient de le créer, lui, est conservé.
            if (reste.length) restants.push(reste);
          }
          a.lots = restants;
        }
        if (ajoutee && !duProgramme) this.state.ajoutees = this.state.ajoutees.filter(c => P.idClasse(c.cie, c.cabine) !== id);
        else this.state.exclues = [...new Set([...(this.state.exclues || []), id])];
        this.classeDansLaListe(id, false);
      }, message);
    }

    /**
     * Évolution 55 (f) : « C'est voulu », dans « Contrôles » — les repas d'une classe que la compagnie n'a pas cochée
     * restent hors du calcul, et le point ne revient plus : ces classes sont retirées (`exclues`), comme par « Retirer du
     * programme » ; elles se lisent dans « Retirées du programme », et « La remettre au programme » les ramène.
     */
    classesVoulues(cie, ids) {
      const l = (ids || []).map(String).filter(id => !(this.state.exclues || []).includes(id));
      if (!l.length) return false;
      this.changer(() => { this.state.exclues = [...new Set([...(this.state.exclues || []), ...l])]; },
        cie + ' : ces repas restent hors du calcul, c’est voulu.');
      return true;
    }

    retablirClasse(id) {
      this.changer(() => { this.state.exclues = (this.state.exclues || []).filter(x => x !== id); this.classeDansLaListe(id, true); },
        id + ' rétablie. Elle est à fabriquer de nouveau.');
    }

    /**
     * Avec la liste des compagnies (évolution 26 b), retirer ou remettre une commande la retire de la liste ou l'y met
     * (sa compagnie y entre au besoin) : la liste fait foi. Les classes retirées et ajoutées d'avant suivent aussi, pour
     * qu'une sauvegarde relue sans la liste dise la même chose. À appeler dans un `changer`. Sans liste, rien.
     */
    classeDansLaListe(id, dedans) {
      const liste = this.state.compagnies; if (!Array.isArray(liste)) return;
      const i = String(id).lastIndexOf('/'), cie = String(id).slice(0, i), cab = String(id).slice(i + 1);
      if (i < 0 || !P.CABINES.includes(cab)) return;
      let c = liste.find(x => x.nom === cie);
      if (!c && dedans) { c = { nom: cie, classes: [] }; liste.push(c); }
      if (!c) return;
      c.classes = dedans ? P.CABINES.filter(x => x === cab || c.classes.includes(x)) : c.classes.filter(x => x !== cab);
    }

    /* Ajouter une compagnie, ou les classes qui lui manquent : dans « Commandes » (évolution 26 c), la première page de
     * « Régler ». Là où l'on regardait les commandes (les chemins, la liste des commandes), un lien y mène. */
    formAjout(lieu) {
      // Un lien, pas un bouton (prompt 45b b) : il mène à une autre page, et ne compte pas parmi les boutons de la page.
      return `<a href="#" class="at-vers-commandes" data-page="mu-commandes" data-lieu="${esc(lieu || '')}">Ajouter une compagnie ou une classe : Commandes →</a>`;
    }

    /* Le classeur Excel : c'est lui qu'on modifie hors du site, puis qu'on
     * réimporte. Le format est décrit dans sa feuille « Lisez-moi » et dans
     * docs/FORMATS_EXCEL.md. */
    exporter() {
      const E = root.OrlyEchanges, T = root.OrlyTableur;
      // L'état que le calcul lit : avec la liste des compagnies, la feuille « Classes » dit ce qu'elle retire et ajoute.
      // Les classes de la liste qu'aucun vol ne porte n'y sont pas (retouche 40.1 a) : relues, elles deviendraient des
      // classes ajoutées à la main, calculées. La liste les garde à l'import (`listeApresClasseur`).
      // Les équipes telles qu'elles sont réglées : une case d'une compagnie hors de la liste, que le calcul ne lit pas
      // (retouche 40.1 c), y reste.
      const eff = this.etatPourLeCalcul(), pourLeClasseur = eff === this.state ? eff : { ...this.state, exclues: eff.exclues, ajoutees: eff.ajoutees };
      // Une chaîne manuelle (évolution 42) : son genre et son minimum, que le module commun n'écrit pas.
      const octets = T.ecrireClasseur(CM().classeurAvecChaines(E.ateliersVersClasseur(pourLeClasseur,
        { services: this.a.services(), classes: this.classesCalculees, resultat: this.resultat }), pourLeClasseur.ateliers));
      T.telecharger('ory-ateliers-' + new Date().toISOString().slice(0, 10) + '.xlsx', octets);
      this.rendre('Classeur exporté : modifiez-le dans Excel, puis « Importer ».');
    }

    /** Juste les heures de début : le fichier qu'on retouche le plus souvent. */
    exporterHoraires() {
      const E = root.OrlyEchanges, T = root.OrlyTableur;
      if (!this.state.ateliers.length) return this.rendre('Aucune équipe encore : créez les chemins, les horaires suivront.');
      const octets = T.ecrireClasseur(E.horairesVersClasseur(this.state,
        { services: this.a.services(), resultat: this.resultat }));
      T.telecharger('ory-horaires-' + new Date().toISOString().slice(0, 10) + '.xlsx', octets);
      this.rendre('Horaires exportés : changez les heures dans Excel, puis « Importer ».');
    }

    async importer(e) {
      const f = e.target.files[0]; if (!f) return;
      try {
        let etat, ajouts = [], gardes = [];
        if (/\.json$/i.test(f.name)) {
          // L'ancien format d'échange reste lu : une sauvegarde d'hier s'ouvre.
          if (f.size > 4 * 1024 * 1024) throw new Error('Fichier trop grand.');
          etat = valider(JSON.parse(await f.text()));
          this.fondreDispos(etat); etat = valider(etat);
        } else {
          const E = root.OrlyEchanges, T = root.OrlyTableur;
          const feuilles = await T.lireFichier(f, 8 * 1024 * 1024);
          // Un classeur d'horaires seuls ne remplace rien : il décale des équipes.
          if (E.estClasseurHoraires(feuilles)) return this.importerHoraires(E.classeurVersHoraires(feuilles, this.state, { services: this.a.services() }));
          // Une chaîne manuelle (évolution 42) : le module commun la relit comme une équipe qui prépare ; elle reprend ensuite
          // sa marque et son minimum pour tourner.
          const chaines = CM().lireChaines(feuilles);
          // `banc` : les réglages du banc d'essai que seule la version 1 lit (une plonge qui ne vient que s'il reste du sale…).
          const r = E.classeurVersAteliers(chaines.feuilles, this.state,
            { services: this.a.services(), programme: this.a.classes() || [], banc: true });
          CM().poserChaines(r.etat.ateliers, chaines);
          // Une valeur masquée ne se perd pas par Excel : ce que le classeur ne porte pas garde la valeur de la page.
          gardes = JOUENT().garderMasques(r.etat, this.state);
          etat = valider(r.etat); ajouts = r.ajouteesAuto;
          // La feuille « Classes » dit ce qui est retiré et ajouté : la liste des compagnies la suit (évolution 26 b).
          if (etat.compagnies && T.feuille(feuilles, 'Classes')) {
            // Une classe de la liste qu'une équipe prépare sans qu'aucun vol la porte reste une classe de la liste, sans
            // vol (retouche 40.1 a) : le classeur ne l'ajoute pas « à la main ».
            const L = CO().idsDeLaListe(etat.compagnies), deLaListe = new Set(ajouts.filter(id => L.has(id)));
            if (deLaListe.size) {
              etat = valider({ ...etat, ajoutees: etat.ajoutees.filter(c => !deLaListe.has(P.idClasse(c.cie, c.cabine))) });
              ajouts = ajouts.filter(id => !deLaListe.has(id));
            }
            etat = valider({ ...etat, compagnies: CO().listeApresClasseur(etat.compagnies, this.idsDuProgramme(), etat) });
          }
          this.fondreDispos(etat); etat = valider(etat);
        }
        this.changer(() => { this.state = etat; }, etat.ateliers.length + (etat.ateliers.length > 1 ? ' équipes importées' : ' équipe importée')
          + (ajouts.length ? ', ' + ajouts.length + (ajouts.length > 1 ? ' commandes ajoutées' : ' commande ajoutée') : '') + '.' + direGardes(gardes));
      } catch (err) { this.rendre('Import refusé — ' + err.message); }
      finally { e.target.value = ''; }
    }

    importerHoraires({ etat, changes }) {
      if (!changes.length) return this.rendre('Horaires lus : aucune heure ne change.');
      const liste = changes.slice(0, 6).join(', ') + (changes.length > 6 ? '…' : '');
      this.changer(() => { this.state = valider(etat); },
        'Horaires importés : ' + changes.length + (changes.length > 1 ? ' équipes décalées' : ' équipe décalée') + ' (' + liste + ').');
    }

    /* ---- rendu ------------------------------------------------------- */

    rendre(message) {
      if (message !== undefined) PC.annoncer(message || '');
      const r = this.calculer();
      this.rendreIndicateurs(r);
      this.rendreAnomalies(r);
      this.rendreMateriel(r);
      // Seul l'onglet affiché se redessine : à deux cents commandes, la liste
      // des cases, le planning, les commandes et le tableau coûtent cher, et
      // personne ne les regarde. Les autres attendent qu'on les ouvre.
      this.aDessiner = new Set(['at-planning', 'at-repas']);
      this.surOnglet(this.ongletVisible());
      document.getElementById('at-undo').disabled = !this.undo.length;
      document.getElementById('at-redo').disabled = !this.redo.length;
      if (this.a.change) this.a.change(r);
    }

    /** L'onglet affiché de la vue, ou rien quand la vue est cachée. */
    ongletVisible() {
      const b = document.body;
      return b.dataset.vue === 'ateliers' ? b.dataset.sous || null : null;
    }

    /** Un onglet s'ouvre : on dessine ce qu'il montre, s'il a changé depuis. */
    surOnglet(id) {
      const r = this.resultat; if (!r || !this.aDessiner) return;
      if (!this.aDessiner.has(id)) return;
      this.aDessiner.delete(id);
      if (id === 'at-planning') this.rendrePlanning(r);
      if (id === 'at-repas') { this.rendreClasses(r); this.rendreEtapes(); }
    }

    /**
     * « Étapes », la seconde vue de « Détails › Commandes » (prompt 45b b) : dessinée quand elle se voit seulement (elle
     * coûte cher). Son « ? » (comment lire le tableau) rejoint celui de la page : aucune section à déplier.
     */
    rendreEtapes() {
      const corps = document.getElementById('at-etapes-corps');
      if (!corps) return;
      if (this.vueRepas !== 'etapes') { corps.innerHTML = ''; return; }
      this.etapes.rendre();
      for (const d of corps.querySelectorAll('.at-titre-aide>details.aide')) d.remove();
    }

    /** Ce que dit le « ? » du tableau des étapes (parcours.js, commun avec la version 2) : pour le « ? » de la page. */
    aideEtapes() {
      const t = root.document.createElement('template');
      t.innerHTML = this.etapes.sectionTableau({ ateliers: [], parcours: [] }, []);
      const a = t.content.querySelector('.aide-corps');
      return a ? a.innerHTML : '';
    }

    /** « Liste » ou « Étapes » : la vue de « Détails › Commandes » (prompt 45b b). */
    voirRepas(vue) {
      this.vueRepas = vue === 'etapes' ? 'etapes' : 'liste';
      const hote = this.a.hote(); if (hote) hote.dataset.repasVue = this.vueRepas;
      this.rendreBarreRepas();
      this.rendreEtapes();
      const b = hote && hote.querySelector('[data-at-action="repas-vue"][data-vue="' + this.vueRepas + '"]');
      if (b) b.focus({ preventScroll: true });
    }

    /** La vue « Étapes », amenée à l'écran (depuis « Chemins » : « Suivre ces commandes dans les résultats »). */
    ouvrirEtapes() { this.voirRepas('etapes'); }

    /* Les indicateurs vivent à un seul endroit, « La journée › Les chiffres ».
     * Ici, une phrase les résume, avec les mêmes mots et le même moment
     * (la journée entière), et un lien y mène. */
    rendreIndicateurs(r) {
      const i = r.indicateurs || {};
      const pl = (n, s, p) => n + ' ' + (n > 1 ? p : s);
      const box = document.getElementById('at-indicateurs');
      if (!r.ok || !i.classesSuivies && !i.classesAbsentes) { box.innerHTML = ''; return; }
      const retard = i.enRetard ?? ((i.classesSuivies || 0) - (i.aHeure || 0)), pasFinies = i.pasFinies || 0;
      box.innerHTML = '<p class="at-resume"><b>Sur la journée :</b> '
        + pl(i.aHeure || 0, 'commande prête', 'commandes prêtes') + ' à l’heure sur ' + (i.classesSuivies || 0)
        + (retard ? ' · <span class="at-resume-retard">' + pl(retard, 'en retard', 'en retard') + '</span>' : '')
        + (pasFinies ? ' · <span class="at-resume-retard">' + pl(pasFinies, 'jamais finie', 'jamais finies') + '</span>' : '')
        + (i.classesAbsentes ? ' · ' + pl(i.classesAbsentes, 'commande', 'commandes') + ' sans équipe' : '')
        + (Number.isFinite(i.finDerniere) ? ' · dernière prête à ' + P.hhmm(i.finDerniere) : '')
        + (i.volsSuivis ? ' · <b>' + pl(i.volsAHeure, 'vol chargé', 'vols chargés') + ' à l’heure sur ' + i.volsSuivis + '</b>'
          + (i.volsSuivis - i.volsCharges ? ' · <span class="at-resume-retard">' + pl(i.volsSuivis - i.volsCharges, 'vol non chargé', 'vols non chargés') + '</span>' : '') : '')
        + ' <button class="lien-discret" data-aller="plan" data-onglet="j-chiffres">Les chiffres de la journée →</button></p>';
    }

    /**
     * Ce qui reste de l'organisation d'avant, et ce qui se propose sans rien devoir : des points de « Contrôles »
     * (PROMPT 45c e ; ils se lisaient dans « Points à regarder ici », sur la page « Chemins »), chacun avec son geste, qui
     * se fait dans « Contrôles » (`action`, sim.js), et l'endroit qui le règle (`page`, `service`, `equipe`). Les mêmes
     * mots qu'avant.
     * @returns {Array<{niveau:string, cle:string, titre:string, detail:string, page:string, service?:string, equipe?:string,
     *   gestes:Array<{action:string, texte:string, valeur?:string}>}>}
     */
    pointsAnciens(r = this.resultat || {}) {
      const out = [], nomDe = id => (this.a.services().find(x => x.id === id) || {}).nom || id;
      // Des équipes de handling d'avant (une par commande) : le handling travaille désormais par vol.
      const vieilles = this.anciensHandlings();
      if (vieilles.length) out.push({ niveau: 'corriger', cle: 'ancien-handling', page: 'mu-flux', service: vieilles[0].service,
        titre: 'Handling : ' + vieilles.length + (vieilles.length > 1 ? ' équipes le préparent' : ' équipe le prépare') + ' commande par commande (ancienne logique).',
        detail: 'Le handling travaille par vol : il réunit les classes de chaque vol et le charge, le jour J.',
        gestes: [{ action: 'handling-convertir', texte: 'Passer au handling par vol' }] });
      // Des postes de mise à disposition qui préparent commande par commande.
      const dispos = PC.anciensDispos(this.state);
      if (dispos.length) out.push({ niveau: 'corriger', cle: 'ancien-dispo', page: 'mu-flux', service: dispos[0].service,
        titre: [...new Set(dispos.map(a => nomDe(a.service)))].join(', ') + ' : ' + dispos.length + (dispos.length > 1 ? ' équipes préparent' : ' équipe prépare') + ' commande par commande.',
        detail: 'Ces postes travaillent pour toutes les commandes à la fois, par vagues : ' + (dispos.length > 1 ? 'elles deviennent' : 'elle devient')
          + ' une seule équipe par poste, et leurs heures de début deviennent ses vagues.',
        gestes: [{ action: 'dispo-partager', texte: 'Passer à une équipe partagée' }] });
      // Un service qui prépare commande par commande (la cuisine…) remplacé par une mise à disposition.
      const remplaces = [...new Set(this.state.ateliers.filter(a => a.type === 'dispo' && !PC.SERVICES_DISPO.includes(a.service)).map(a => a.service))]
        .filter(sv => (r.classes || []).filter(c => (c.vols || []).length).some(c => {
          const p = PC.fluxDe(this.state, c);
          return p && P.servicesDuParcours(p).includes(sv);
        }));
      for (const sv of remplaces) out.push({ niveau: 'corriger', cle: 'remplace:' + sv, page: 'mu-flux', service: sv,
        titre: '« ' + nomDe(sv) + ' » est une mise à disposition : elle sert toutes les commandes à la fois, comme la légumerie.',
        detail: 'Si ce service prépare commande par commande, rendez-lui une équipe par commande.',
        gestes: [{ action: 'separer', valeur: sv, texte: 'Une équipe par commande dans ' + nomDe(sv) }] });
      // La légumerie, le magasin, la réception par vagues : plutôt des boutiques, ouvertes de telle à telle heure.
      const parVagues = this.state.ateliers.filter(a => a.type === 'dispo' && a.permanent === false && PC.SERVICES_DISPO.includes(a.service));
      if (parVagues.length) out.push({ niveau: 'information', cle: 'par-vagues', page: 'mu-services', equipe: parVagues[0].id, service: parVagues[0].service,
        titre: parVagues.map(a => a.nom).join(', ') + (parVagues.length > 1 ? ' servent' : ' sert') + ' par vagues.',
        detail: 'Ouverts de telle à telle heure, ils servent à l’instant où l’on vient ; fermés, l’étape d’après attend l’ouverture. Les heures se changent ensuite dans chaque équipe.',
        gestes: [{ action: 'boutiques', texte: 'Les ouvrir de 07:00 à 18:00' }] });
      // Une copie de l'organisation d'avant la fusion, gardée dans ce navigateur.
      let copie = null;
      try { copie = JSON.parse(localStorage.getItem(CLE + '-avant-fonte') || 'null'); } catch (e) { copie = null; }
      if (copie && copie.etat) out.push({ niveau: 'information', cle: 'avant-fonte', page: 'mu-pas',
        titre: 'Une copie de l’organisation d’avant la fusion (légumerie, magasin…) est gardée dans ce navigateur.', detail: '',
        gestes: [{ action: 'avant-fonte', texte: 'Revenir à l’organisation d’avant la fusion' }, { action: 'oublier-copie', texte: 'Oublier cette copie' }] });
      // Deux équipes de robot ou plus sur la même ligne (évolution 47 e) : réunissables en une à shifts, par un geste.
      if (RR() && SH()) for (const g of RR().lignes(this.state, x => this.robotCalcule(x))) out.push(RR().point(g, nomDe));
      return out;
    }

    /**
     * « N points à regarder sur les chemins. » et « Les voir dans Contrôles → » (PROMPT 45c e) : une ligne, sans repli. Ses
     * points — ce que dit le calcul, les étapes sans équipe des commandes commencées, les services supprimés encore cités,
     * ce qui reste de l'organisation d'avant (`pointsAnciens`) — se lisent et se règlent dans « Contrôles », chacun avec
     * son bouton. Sans point, pas de ligne.
     */
    rendreAnomalies(r) {
      const box = document.getElementById('at-anomalies');
      const fantomes = this.a.fantomes ? this.a.fantomes() : [];
      const calcul = (r.anomalies || []).filter(a => a.code !== 'parcours-trou'), anciens = this.pointsAnciens(r);
      const trous = (r.anomalies || []).some(a => a.code === 'parcours-trou') ? 1 : 0;
      const n = calcul.length + trous + fantomes.length + anciens.length;
      // Rien que des informations : la ligne prend le ton d'une information (comme la boîte d'avant).
      const AV = root.OrlyAvis, probleme = !!(trous || fantomes.length || anciens.some(p => p.niveau !== 'information')
        || calcul.some(a => !AV || AV.niveauDuCode(a.code) !== 'information'));
      box.hidden = !n;
      box.classList.toggle('at-informations', !!n && !probleme);
      const h = !n ? '' : n + (n > 1 ? ' points' : ' point') + ' à regarder sur les chemins.'
        // Un lien, pas un bouton : il mène à une autre page (comme « Ajouter une compagnie ou une classe : Commandes → »).
        + ' <a href="#" class="lien-discret" data-page="mu-pas">Les voir dans Contrôles →</a>';
      if (box.innerHTML !== h) box.innerHTML = h;
    }

    /* Les trolleys et la porcelaine ne s'achètent pas : ils reviennent. Ce bloc
     * dit ce que la boucle a fait de la journée. */
    rendreMateriel(r) {
      const m = this.state.materiel, bilan = r && r.materiel;
      const chiffre = (lab, val, note) =>
        `<div class="at-mat-chiffre"><span>${esc(lab)}</span><b>${esc(String(val))}</b>${note ? '<em>' + esc(note) + '</em>' : ''}</div>`;
      // Les retours et la boucle du matériel sont des réglages de la simulation :
      // ils vivent dans « Simulation › Réglages de la simulation » (retour d'usage du 29/09).
      const boite = document.getElementById('rg-sim-materiel') || document.getElementById('at-materiel');
      if (!boite) return;
      const src = P.sourceRetours(m), n = (m.planche || []).length;
      // « Réglages » en liste et fiche (évolution 23 e, reglages-page.js) : les réglages rares des retours sont repliés
      // sous « Réglages avancés », et le bilan du matériel — un résultat — devient un lien vers « Détails ». Sans ce
      // module, ou hors de cette page, le panneau d'avant.
      const R = boite.id === 'rg-sim-materiel' ? root.OrlyReglagesPage || null : null;
      const rares = `<label class="at-inline-champ">Délai après atterrissage (min)<input type="number" min="0" value="${m.delaiRetour}" data-at-champ="mat-delai"
    ${src === 'planche' ? 'disabled title="La planche donne déjà l’heure d’arrivée à l’unité"' : ''}></label>
  ${this.champSaleVeille(m)}`;
      const retours = `<div class="at-retours">
  <h3>Retours des vols à la plonge</h3>
  <label class="at-mode-dispo">D’où viennent les retours ?<select data-at-champ="mat-retours">
    <option value="j1" ${src === 'j1' ? 'selected' : ''}>Automatiques : le lendemain du départ, J+1 (même heure)</option>
    <option value="planche" ${src === 'planche' ? 'selected' : ''}>La planche retour du handling</option>
    <option value="programme" ${src === 'programme' ? 'selected' : ''}>Les lignes « retour » du programme de vols</option></select></label>
  <p class="mini-note">${src === 'j1' ? 'Le programme se répète d’un jour à l’autre : le matériel des vols partis la veille revient aujourd’hui à l’heure de leur départ (+ 24 h), plus le délai après atterrissage. Autant de retours que de départs.'
    : src === 'planche' ? `Chaque ligne de la planche dit quand le vol revient à l’unité (sans délai ajouté). <b>${n} ligne${n > 1 ? 's' : ''}</b>
      <button class="lien-discret" data-page="v-planche">Ouvrir la planche retour (Données) →</button>`
    : 'Les vols « RET » du programme importé, à leur heure d’arrivée, plus le délai après atterrissage.'}</p>
  <p class="mini-note at-retours-comparer">Pour choisir en connaissance de cause :
    <button class="btn btn-sm" data-comparer-retours ${n ? '' : 'disabled title="Saisissez d’abord la planche retour (Vols › Retours)"'}>${pic('echanger')}Comparer J+1 et planche retour</button></p>
  ${R ? R.avance('retours', rares) : rares}
</div>`;
      // La case qui active le compte ne doit pas être enfermée dans le bloc
      // qu'elle ouvre : elle reste visible, le reste suit.
      boite.innerHTML = retours + `
<section class="at-mat">
  <label class="chk chk-mini at-mat-tete"><input type="checkbox" data-at-champ="mat-actif" ${m.actif ? 'checked' : ''}>
    <span><strong>Matériel en boucle</strong> — ce qui part revient.<details class="aide">
      <summary aria-label="Comment la boucle du matériel fonctionne">?</summary>
      <span class="aide-corps">Un départ l’emporte, un retour le ramène sale, la plonge le rend
        propre, un départ le remporte. Un seul compte pour tout le matériel, non calibré : un
        trolley de CRL et un trolley d’AF ne s’y distinguent pas.</span></details></span></label>
  ${m.actif ? `<div class="at-mat-champs">
    <label>Propre à l'ouverture<input type="number" min="0" value="${m.stockInitial}" data-at-champ="mat-stock"></label>
  </div>
  <div class="mini-note">Ce qu’un vol emporte, classe par classe présente à bord.<details class="aide">
    <summary aria-label="Pourquoi par vol ?">?</summary>
    <span class="aide-corps">Un trolley part avec l’avion : sa quantité ne bouge pas parce que la
      cabine est à moitié vide. Un vol retour ramène la même quantité, classe par classe.</span></details></div>
  <table class="at-mat-table" data-clavier><thead><tr><th scope="col">Classe</th>
    <th scope="col">unités / vol</th></tr></thead><tbody>
    ${P.CABINES.map(c => `<tr><th scope="row" title="${esc((P.NOM_CABINE || {})[c] || c)}">${c}</th>
      <td><input type="number" min="0" step="1"
        value="${(m.unites[c] || {}).parVol || 0}" data-at-champ="mat-unite"
        data-cabine="${c}" data-part="parVol" aria-label="${c} : unités par vol"></td>
    </tr>`).join('')}
  </tbody></table>` : ''}
  ${m.actif && bilan && R ? R.versDetails() : m.actif && bilan ? `<div class="at-mat-bilan">
    ${chiffre('Revenu des vols', bilan.entrees + ' u')}
    ${chiffre('Lavé', bilan.lavees + ' u', bilan.resteSale ? bilan.resteSale + ' u sales non lavées' : '')}
    ${chiffre('Emporté', bilan.consommees + ' u')}
    ${chiffre('Reste propre', bilan.restePropre + ' u', bilan.restePropre ? 'disponible demain' : 'aucun amortisseur')}
    ${chiffre('Plus bas niveau', bilan.minPropre + ' u', bilan.minPropre === 0 ? 'passé par zéro' : '')}
    ${chiffre('Attente de matériel', Math.round(bilan.attente) + ' min', bilan.enAttente ? bilan.enAttente + (bilan.enAttente > 1 ? ' préparations jamais servies' : ' préparation jamais servie') : '')}
  </div>` : ''}
</section>`;
    }

    /* Une case. Dans la liste : son résumé, et ses commandes qui mènent à leur
     * chemin. Dans un chemin (`o.cmd`, la commande qu'on y regarde) : sa fiche
     * complète, ouverte. */
    carte(a, calcul, o = {}) {
      const dansChemin = o.cmd !== undefined;
      const ouvert = dansChemin || this.ouvert === a.id;
      const dispo = a.type === 'dispo';
      // Dans « Services et équipes » (évolution 22 b) : aucun résultat (ni heure de fin, ni lien vers le planning), et la
      // fiche repliée d'une équipe (`compact`) porte aussi ce qui ne se réglait que dans « Équipes une par une » — son
      // service, son type, ses postes de travail, son ordre, son poste.
      const sansResultat = !!this.pageServices, reduit = o.compact && !this.pageServices;
      if (sansResultat) calcul = null;
      const fin = calcul && calcul.fin != null ? P.hhmm(calcul.fin) : '—';
      // Évolution 19 (c) : plus d'attente en minutes ici (une ancienne définition, qui contredisait la Synthèse). L'heure de
      // fin simulée reste, avec un lien vers le planning des équipes, où l'on voit quand l'équipe travaille et quand elle attend.
      const versPlanning = !dispo && calcul && calcul.fin != null
        ? `<button type="button" class="lien-discret at-vers-planning" data-page="at-planning" title="Voir « ${esc(a.nom)} » dans le planning des équipes">planning →</button>` : '';
      const jour = a.jour ? ' (' + jourEcrit(a.jour) + (a.type === 'lavage' ? ' de l’arrivée' : '') + ')' : '';
      // Ses commandes dans l'ordre ; chacune ouvre son chemin sur cette case.
      const handling = a.type === 'handling';
      const nVols = handling && calcul ? calcul.lots.filter(l => l.vol).length : 0;
      const resume = dispo ? 'sert toutes les commandes à la fois'
        : a.type === 'lavage' ? 'lave pour toutes les commandes'
        : handling ? 'charge les vols dans l’ordre des départs' + (nVols ? ' · ' + nVols + ' vol' + (nVols > 1 ? 's' : '') : '')
        : a.type === 'appui' ? 'hors tunnel, hors chemin : présente à ses heures, ne fait rien attendre'
        : !a.lots.length ? 'rattachée à aucune commande'
        : a.lots.map(l => l.map(c => `<button class="at-cmd-chip" data-at-action="chemin" data-classe="${esc(c)}"
            title="Ouvrir le chemin de ${esc(P.libelleClasse(c))}">${esc(PC.etiquette(c))}</button>`).join(' + ')).join(' <span aria-hidden="true">→</span> ');
      // Une mise à disposition n'a ni effectif ni heure de fin : son en-tête
      // dirait trois fois « — ». Elle dit ce qu'elle est.
      const sous = dispo
        ? (a.permanent === false ? (a.vagues.length > 1 ? a.vagues.length + ' vagues : ' : 'une vague : ')
            + a.vagues.map(v => (v.jour ? 'J' + v.jour + ' ' : '') + v.debut).map(esc).join(' · ')
          : a.ouverture ? 'ouverte de ' + esc(a.ouverture.de) + ' à ' + esc(a.ouverture.a) : 'toujours ouverte')
          + (+a.personnes > 0 ? ' · ' + a.personnes + ' pers. sur la journée' : '')
        : esc(a.debut) + jour + (handling && (a.creneaux || []).length ? '' : ' · ' + a.personnes + ' pers.')
          + (a.type === 'robot' ? ' · robot ' + a.debit + ' pl/h' : estChaine(a) ? ' · chaîne manuelle' : a.type === 'lavage' ? (a.parVol ? ' · lave par vol' : ' · ' + P.debitLavage(a) + ' u/h')
            : handling ? ((a.creneaux || []).length ? ' · camion : ' + (a.chauffeurs || {}).long + ' chauffeurs en long courrier, ' + (a.chauffeurs || {}).court + ' en court · ' + (a.volsParCamion || 1) + ' vol' + ((a.volsParCamion || 1) > 1 ? 's' : '') + ' par camion' + (Object.keys(a.volsCamion || {}).length ? ' (sauf ' + Object.entries(a.volsCamion).map(([c, n]) => c + ' : ' + n).join(', ') + ')' : '')
              : ' · ' + a.simultanes + ' vol' + (a.simultanes > 1 ? 's' : '') + ' à la fois') : '')
          + (sansResultat ? '' : ' → fin ' + esc(fin));

      const entete = dansChemin
        ? `<div class="at-carte-tete"><div class="at-carte-nom fixe"><strong>Équipe « ${esc(a.nom)} »</strong><span>${sous}</span></div>${versPlanning}</div>`
        : `<div class="at-carte-tete">
        <button class="at-carte-nom" data-at-action="ouvrir" aria-expanded="${ouvert}" title="La régler dans le chemin d’une de ses commandes">
          <strong>${esc(a.nom)}</strong>
          <span>${sous}</span>
        </button>
        <span class="at-resume">${resume}</span>
        ${versPlanning}
      </div>`;

      if (!ouvert) return `<article class="at-carte" data-at="${esc(a.id)}">${entete}</article>`;

      const services = this.a.services();
      // Le régime de la maison, pour dire ce que suit un atelier qui ne fixe rien.
      const etatTunnels = P.tunnelsQuiTournent(a);
      const reg = P.normaliserRegime(undefined, (this.a.reglages ? this.a.reglages() : {}).regime);
      const defaut = { presence: reg.presence, seuils: reg.seuils, arret: reg.seuils.reduce((n, x) => n + x.duree, 0) };
      const restantes = i => this.classes.filter(c => !a.lots[i].includes(c.id));

      const libres = this.classes.filter(c => !a.lots.some(l => l.includes(c.id)));
      const optionsDe = liste => liste
        .map(c => `<option value="${esc(c.id)}">${esc(P.libelleClasse(c.id))} · ${c.vols.length} vol${c.vols.length > 1 ? 's' : ''}</option>`).join('');

      // Le travail de chaque commande : celui du barème, sauf si la case en fixe
      // un autre (pour elle seule). Gardé en minutes, lu et saisi en heures (08/10).
      const bareme = (this.a.reglages ? this.a.reglages() : {}).bareme;
      const importees = c => { const k = this.classes.find(x => x.id === c); return k ? Math.round(P.travailClasse(a.service, k, bareme, this.state.spmlCabines) * 10) / 10 : 0; };
      const mm = c => {
        // Un poste qui ne dépend pas des vols n'a pas d'heures par vol (06/10).
        if (a.type === 'manuel' && !this.dependDesVols(a)) return '';
        const imp = importees(c), propre = (a.minutes || {})[c], hImp = P.heuresFr(imp, 2);
        return `<label class="at-mm" title="Heures de ${esc(P.libelleClasse(c))} dans cette équipe, pour toute sa journée (tous ses vols). Vide : celles de ses temps par vol (${hImp} h).">
          <input type="number" min="0" step="any" value="${P.versHeures(propre) ?? ''}" placeholder="${hImp}" data-at-champ="heures" data-classe="${esc(c)}"
            aria-label="Heures de ${esc(P.libelleClasse(c))} dans cette équipe, pour la journée (d’après ses temps par vol : ${hImp} h)"><span>h sur la journée</span>${
          propre != null ? `<small class="at-mm-import">temps par vol ${hImp} h</small>` : ''}</label>`;
      };
      // Un robot : le débit de chaque commande, en plateaux par heure ; vide = celui du robot.
      const db = c => {
        const propre = (a.debits || {})[c];
        return `<label class="at-mm" title="Débit de ${esc(P.libelleClasse(c))} sur ce robot. Vide : celui du robot (${a.debit} pl/h).">
          <input type="number" min="1" step="10" value="${propre ?? ''}" placeholder="${a.debit}" data-at-champ="debit-cmd" data-classe="${esc(c)}"
            aria-label="Débit de ${esc(P.libelleClasse(c))} sur ce robot, en plateaux par heure (robot : ${a.debit})"><span>pl/h</span></label>`;
      };
      const lots = a.lots.map((l, i) => `
        <div class="at-lot${o.cmd && l.includes(o.cmd) ? ' ici' : ''}">
          <div class="at-lot-tete">
            <b>${i + 1}.</b>
            <span class="at-chips">${l.map(c => `<span class="at-lot-cmd"><button class="at-chip" data-at-action="classe-retirer" data-index="${i}" data-classe="${esc(c)}"
              title="Retirer ${esc(P.libelleClasse(c))} de cette équipe">${esc(P.libelleClasse(c))}${pic('croix', 'ico-apres')}</button>${a.type === 'manuel' ? mm(c) : a.type === 'robot' ? db(c) : ''}</span>`).join('') || '<em>à renseigner</em>'}</span>
            <span class="at-lot-fin">${esc(this.finLot(a.id, i))}</span>
            <button class="btn btn-sm" data-at-action="lot-monter" data-index="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Plus tôt">↑</button>
            <button class="btn btn-sm" data-at-action="lot-descendre" data-index="${i}" ${i === a.lots.length - 1 ? 'disabled' : ''} aria-label="Plus tard">↓</button>
            <button class="btn btn-sm" data-at-action="lot-retirer" data-index="${i}" aria-label="Retirer cette préparation">${pic('croix')}</button>
          </div>
          <select class="at-lot-plus" data-at-champ="lot-ajout" data-index="${i}" aria-label="Préparer autre chose en même temps que la ligne ${i + 1}">
            <option value="">+ préparer en même temps…</option>
            ${optionsDe(restantes(i))}
          </select>
        </div>`).join('');

      const pauses = a.pauses.map((p, i) => `
        <div class="at-pause">
          <input ${HEURE} value="${esc(p.de)}" data-at-champ="pause-de" data-index="${i}" aria-label="Début de pause">
          <input ${HEURE} value="${esc(p.a)}" data-at-champ="pause-a" data-index="${i}" aria-label="Fin de pause">
          <button class="btn btn-sm" data-at-action="pause-retirer" data-index="${i}">Retirer</button>
        </div>`).join('');

      return `<article class="at-carte ouverte" data-at="${esc(a.id)}">${entete}
        <div class="at-champs">
          ${o.compact ? '' : `<label>Nom<input value="${esc(a.nom)}" data-at-champ="nom" maxlength="160"></label>`}
          ${reduit ? '' : `<label>Service<select data-at-champ="service">${services.map(s => `<option value="${esc(s.id)}" ${s.id === a.service ? 'selected' : ''}>${esc(s.nom)}</option>`).join('')}</select></label>
          <label>Type<select data-at-champ="type">
            <option value="manuel" ${a.type === 'manuel' && !estChaine(a) ? 'selected' : ''}>Équipe qui prépare</option>
            <option value="${CHOIX_CHAINE}" ${estChaine(a) ? 'selected' : ''}>${CM().GENRE}</option>
            <option value="robot" ${a.type === 'robot' ? 'selected' : ''}>Robot</option>
            <option value="lavage" ${a.type === 'lavage' ? 'selected' : ''}>Lavage (plonge)</option>
            <option value="dispo" ${dispo ? 'selected' : ''}>Mise à disposition</option>
            <option value="handling" ${handling ? 'selected' : ''}>Handling (par vol)</option>
            <option value="appui" ${a.type === 'appui' ? 'selected' : ''}>Hors tunnel, hors chemin (ne fait rien attendre)</option></select></label>`}
          ${dispo || o.compact ? '' : `
          <label>Arrive à<input ${HEURE} value="${esc(a.debut)}" data-at-champ="debut"></label>
          ${handling ? `<label>Jour<input value="Jour J des vols" disabled title="Le handling travaille le jour des vols, jamais la veille"></label>`
            : a.type === 'lavage' || (a.type === 'appui' && this.serviceLave(a.service)) ? `<label title="La plonge lave ce qui revient : son jour se compte depuis l’arrivée des retours, pas depuis le départ des vols">Jour<select data-at-champ="jour">${JOURS_PLONGE.map(([j, n]) => `<option value="${j}" ${j === (a.jour || 0) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`
            : `<label>Jour<select data-at-champ="jour">${[0, -1, -2, -3].map(j => `<option value="${j}" ${j === a.jour ? 'selected' : ''}>${j === 0 ? 'Jour du départ' : 'J' + j}</option>`).join('')}</select></label>`}
          ${handling && (a.creneaux || []).length ? '' : this.champPersonnes(a)}
          ${this.choixEffectifEquipe(a)}`}
          ${a.type === 'robot' ? `
          ${o.compact ? '' : `<label>Débit du robot${avecUnite(`<input type="number" min="1" value="${a.debit}" data-at-champ="debit"
            title="Le débit des commandes qui n’ont pas le leur (réglable à côté de chaque commande)">`, 'pl/h')}</label>`}
          <label title="Sous ce nombre de personnes, le robot ne tourne pas">Minimum pour tourner${avecUnite(`<input type="number" min="0" value="${a.personnesMin}" data-at-champ="personnesMin">`, 'pers.')}</label>
          <label title="Autour de la ligne, jamais plus de personnes que de postes de travail : son effectif calculé s’y arrête, et les renforts ne la portent pas au-delà. Des personnes en plus n’accélèrent pas la ligne. Vide : pas de limite">Postes de travail <small>au plus, renforts compris</small>${avecUnite(`<input type="number" min="1" max="999" step="1" value="${Number.isInteger(a.personnesMax) ? a.personnesMax : ''}" placeholder="sans limite" data-at-champ="personnesMax">`, 'pers.')}</label>` : ''}
          ${estChaine(a) ? this.bornesDeLaChaine(a) : ''}
          ${a.type === 'manuel' && !estChaine(a) && !reduit && (this.renfortsActifs() || Number.isInteger(a.personnesMax)) ? `
          <label title="Les renforts ne la portent pas au-delà de ses postes de travail. Vide : pas de limite">Postes de travail${avecUnite(`<input type="number" min="1" max="999" step="1" value="${Number.isInteger(a.personnesMax) ? a.personnesMax : ''}" placeholder="sans limite" data-at-champ="personnesMax">`, 'pers.')}</label>` : ''}
          ${(a.type === 'manuel' || a.type === 'robot') && !reduit ? this.champOrdre(a) : ''}
          ${reduit ? '' : this.champPoste(a)}
        </div>
        ${dispo ? `
        <p class="mini-note at-regle">Ce service <b>ne prépare pas une commande après l’autre</b> : il sert
          <b>toutes les commandes à la fois</b> (légumerie, magasin, réception…) : on vient s’y servir.
          Ni temps par vol, ni durée : des gens y travaillent, en nombre constant sur la journée.
          Sur chaque chemin, une seule question : « Besoin de ${esc((services.find(x => x.id === a.service) || {}).nom || a.service)} ? ».</p>
        <div class="at-cases">
          ${(() => { const mode = a.permanent === false ? 'vagues' : a.ouverture ? 'boutique' : 'toujours';
            return `<label class="at-mode-dispo">Quand sert-il ?<select data-at-champ="mode-dispo">
              <option value="boutique" ${mode === 'boutique' ? 'selected' : ''}>Ouverte de … à …, chaque jour</option>
              <option value="toujours" ${mode === 'toujours' ? 'selected' : ''}>Toujours ouverte — personne ne l’attend</option>
              <option value="vagues" ${mode === 'vagues' ? 'selected' : ''}>À heures fixes (vagues)</option></select></label>
            ${this.champPersonnesJournee(a)}
            ${mode === 'boutique' ? `<div class="at-pause at-ouverture">
              <label>Ouvre à<input ${HEURE} value="${esc(a.ouverture.de)}" data-at-champ="ouverture-de"></label>
              <label>Ferme à<input ${HEURE} value="${esc(a.ouverture.a)}" data-at-champ="ouverture-a"></label>
              <span class="mini-note">Chaque jour (J-1, J…). Ouvert : on est servi tout de suite. Fermé : l’étape d’après attend l’ouverture.</span></div>` : ''}
            ${mode === 'vagues' ? '<p class="mini-note">Chaque commande prend la vague qui précède son besoin ; avant la première, on l’attend.</p>' : ''}`; })()}
          ${a.permanent === false ? `<div class="at-sous-titre">Vagues</div>
          ${a.vagues.map((v, i) => `<div class="at-pause at-vague">
            <b>${i + 1}.</b>
            <label>À<input ${HEURE} value="${esc(v.debut)}" data-at-champ="vague-debut" data-index="${i}"></label>
            <label>Jour<select data-at-champ="vague-jour" data-index="${i}">${[0, -1, -2, -3].map(j => `<option value="${j}" ${j === (v.jour || 0) ? 'selected' : ''}>${j === 0 ? 'Jour du départ' : 'J' + j}</option>`).join('')}</select></label>
            <span class="mini-note">${esc(this.servisParVague(a.id, i))}</span>
            ${a.vagues.length > 1 ? `<button class="btn btn-sm" data-at-action="vague-retirer" data-index="${i}">Retirer</button>` : ''}
          </div>`).join('')}
          <div class="at-actions-lot"><button class="btn btn-sm" data-at-action="vague-ajouter">+ Vague</button></div>` : ''}
        </div>` : `
        ${a.type === 'manuel' ? (o.compact ? '' : this.blocFusion(a)) : a.type === 'robot' ? this.blocLigne(a) : ''}
        ${o.compact ? '' : this.blocCondition(a)}
        <div class="at-cases">
          <label class="chk chk-mini"><input type="checkbox" data-at-champ="regime" ${a.regime.actif ? 'checked' : ''}>
            Poste avec pauses — ${esc((defaut.seuils || []).map(s => dureeLue(s.duree) + ' après ' + dureeLue(s.apres) + ' de travail').join(', ') || 'aucune pause')}</label>
          ${a.regime.actif ? `<label class="at-presence">Présence${avecUnite(`<input type="number" min="30" max="1440"
            value="${a.regime.presence ?? ''}" placeholder="${defaut.presence}" data-at-champ="presence">`, 'min')}</label>
            <span class="mini-note">${a.regime.presence === undefined
              ? 'réglage général · ' + defaut.presence + ' min' : 'propre à cette équipe'}
              — soit ${String(Math.round(((a.regime.presence ?? defaut.presence) - defaut.arret) / 6) / 10).replace('.', ',')} h de travail</span>` : ''}
          <label class="at-presence-contrat" title="Au-delà de la présence au contrat, chaque personne fait des heures sup d’office, chaque jour (banc d’essai)">Présence au contrat
            <input value="${Number.isFinite(a.presenceContrat) ? heureDePresence(a.presenceContrat) : ''}" placeholder="—" inputmode="numeric" data-at-champ="presence-contrat"></label>
          ${a.type !== 'lavage' && !handling && this.state.materiel.actif ? `<label class="chk chk-mini"><input type="checkbox" data-at-champ="consomme"
            ${a.materiel === 'consomme' ? 'checked' : ''}>
            Emporte du matériel propre (trolleys, porcelaine)</label>` : ''}
        </div>`}

        ${dispo ? '' : handling ? this.ficheHandling(a) : a.type === 'appui' ? this.ficheAppui(a) : a.type === 'lavage' ? `
        <label class="at-mode-dispo at-mode-plonge">Comment se compte le lavage ?${this.equipesDePlonge(a).length > 1 ? ' <small>pour toutes les équipes de la plonge</small>' : ''}<select data-at-champ="plonge-mode">
          <option value="vol" ${a.parVol ? 'selected' : ''}>Par vol : un tunnel lave un vol en tant de minutes</option>
          <option value="debit" ${a.parVol ? '' : 'selected'}>Par débit : unités de matériel par heure</option></select></label>
        ${this.blocConditionSale(a)}
        ${a.parVol ? this.fichePlongeParVol(a, etatTunnels) : `
        <div class="at-sous-titre">Tunnels de lavage
          <span class="mini-note">un débit par ligne, un plafond pour l’ensemble</span></div>
        ${a.tunnels.map((t, i) => `<div class="at-tunnel ${t.actif ? '' : 'arret'}${
          etatTunnels.sansPersonne.includes(t) ? ' sans-personne' : ''}">
          <label class="chk chk-mini"><input type="checkbox" data-at-champ="tunnel-actif" data-index="${i}" ${t.actif ? 'checked' : ''}>
            <span class="sr-only">${esc(t.nom)} en service</span></label>
          <input value="${esc(t.nom)}" data-at-champ="tunnel-nom" data-index="${i}" maxlength="80" aria-label="Nom du tunnel">
          <input type="number" min="0" step="10" value="${t.debit}" data-at-champ="tunnel-debit" data-index="${i}" aria-label="Débit en unités par heure">
          <span class="at-tunnel-unite">u/h</span>
          <label class="at-seuil" title="Le tunnel ne tourne que si l’équipe a au moins ce nombre de personnes pour lui (servis dans l’ordre de la liste)">Minimum pour tourner
            <input type="number" min="0" max="99" value="${t.personnes}" data-at-champ="tunnel-personnes" data-index="${i}" aria-label="Personnes minimum pour que ${esc(t.nom)} tourne"><span>pers.</span></label>
          <span class="at-tunnel-etat">${!t.actif ? 'à l’arrêt'
            : etatTunnels.sansPersonne.includes(t) ? 'à l’arrêt : pas assez de monde' : 'tourne'}</span>
          <button class="btn btn-sm" data-at-action="tunnel-retirer" data-index="${i}">Retirer</button>
        </div>`).join('')}
        ${this.notePlongeRelais(a)}
        <div class="at-actions-lot">
          <button class="btn btn-sm" data-at-action="tunnel-ajouter">+ Tunnel</button>
          <label class="at-plafond">Débit maximum de l’ensemble
            <input type="number" min="0" step="50" value="${a.plafond || ''}" placeholder="aucun plafond"
              data-at-champ="plafond" aria-label="Débit maximum de la plonge, toutes lignes confondues">
            <span class="at-tunnel-unite">u/h</span></label>
        </div>
        <div class="at-bilan-debit${etatTunnels.bride ? ' bride' : ''}">
          <span><em>Somme des tunnels qui tournent</em><b>${etatTunnels.somme}</b> u/h</span>
          <span><em>Plafond de l’ensemble</em><b>${a.plafond ? a.plafond : '—'}</b>${a.plafond ? ' u/h' : ''}</span>
          <span class="retenu"><em>Débit retenu</em><b>${etatTunnels.debit}</b> u/h</span>
          <span class="at-tunnel-total">${etatTunnels.tournent.length} ${etatTunnels.tournent.length > 1 ? 'tunnels' : 'tunnel'} sur ${a.tunnels.length}${
            etatTunnels.sansPersonne.length ? ' · ' + etatTunnels.sansPersonne.length + ' sans personnel' : ''}${
            etatTunnels.reste ? ' · ' + etatTunnels.reste + (etatTunnels.reste > 1 ? ' personnes disponibles' : ' personne disponible') : ''}</span>
        </div>
        <div class="mini-note at-tunnel-note">Deux limites, et c’est la plus basse qui compte.${
          etatTunnels.bride ? ' <b class="at-danger">Ici, c’est le plafond.</b>' : ''}<details class="aide">
          <summary aria-label="Quelles limites et pourquoi">?</summary>
          <span class="aide-corps">
            <p>Un tunnel ne tourne que si l’équipe a les gens pour le tenir. Ils sont servis
              <b>dans l’ordre de la liste</b> : mettez en tête ceux qu’on allume d’abord.</p>
            <p>Et l’ensemble ne dépasse pas son plafond, quoi qu’on ajoute : le côté sale, le
              séchage et le retour des paniers sont partagés entre les lignes et les brident
              toutes.</p>
          </span></details></div>
        <p class="mini-note at-lavage-note">Cette équipe ne prépare pas de commande : son travail vient des retours de vols, à mesure qu’ils arrivent.</p>`}` : `
        <div class="at-sous-titre">Ce que cette équipe prépare, dans l’ordre</div>
        <p class="mini-note at-regle">Une ligne = une préparation. Plusieurs sur la même ligne sortent <b>ensemble</b> ;
          sur deux lignes, <b>l’une après l’autre</b>. La première part à l’heure de début.</p>
        ${lots || '<p class="mini-note at-rien">Rien pour l’instant : cette équipe ne prépare rien.</p>'}
        <div class="at-actions-lot">
          <select class="at-ajout-lot" data-at-champ="lot-nouveau" aria-label="Ajouter une commande à préparer">
            <option value="">+ Ajouter une commande à préparer…</option>
            ${optionsDe(libres)}
          </select>
          ${a.lots.length ? '' : `<button class="btn btn-sm" data-at-action="lot-separer">Toutes les commandes, une par ligne</button>
          <button class="btn btn-sm" data-at-action="lot-tout">Tout sur une seule ligne</button>`}
        </div>`}

        ${dispo ? '' : `
        <details class="at-arrets" ${a.pauses.length ? 'open' : ''}>
          <summary>Arrêt programmé${a.pauses.length ? ' (' + a.pauses.length + ')' : ''}</summary>
          <p class="mini-note">Les pauses de l’équipe sont déjà prises en compte plus haut. Ici, c’est autre chose :
            une plage où <b>rien ne tourne</b> — machine à l’arrêt, local fermé, créneau de nettoyage.
            À une heure fixe, pas après une durée.</p>
          ${pauses}
          <div class="at-actions-lot"><button class="btn btn-sm" data-at-action="pause-ajouter">+ Arrêt</button></div>
        </details>`}

        <div class="at-actions-lot at-bas">${dansChemin
          ? `<button class="btn btn-sm at-danger" data-at-action="supprimer">Supprimer l’équipe</button>`
          : `<button class="btn btn-play btn-sm" data-at-action="fermer">Terminé</button>
          <button class="btn btn-sm at-danger" data-at-action="supprimer">Supprimer</button>`}
        </div>
      </article>`;
    }

    /* Une ligne par compagnie : ce qu'on règle pour elle, et combien de vols elle a.
     * `colonnes` : les temps réglés par compagnie ({ map, lib } ; `durees` est le
     * temps principal) ; `extra` : les colonnes propres au service ; `extra.sans` : les compagnies qui n'ont pas de
     * ligne (correction 23 f) — leurs valeurs restent dans l'état, et reviennent avec leur ligne. */
    tableCompagnies(a, cies, nbVols, colonnes, extra) {
      const cols = typeof colonnes === 'string' ? [{ map: 'durees', lib: colonnes }] : colonnes;
      const propres = [...new Set(cols.flatMap(c => Object.keys(a[c.map] || {})).filter(k => k !== P.TOUTES))];
      const sans = new Set((extra && extra.sans) || []);
      const liste = [...new Set(cies.concat(propres))].filter(c => !sans.has(c)).sort();
      const champ = (c, cie, lib) => this.champCompagnie(a, c, cie, lib);
      const propre = cie => cols.some(c => (a[c.map] || {})[cie] != null);
      const total = extra && extra.total ? extra.total : null;
      return `<div class="at-cies-bloc"><div class="table-scroll"><table class="at-cies" data-clavier>
        <thead><tr><th scope="col">Compagnie</th><th scope="col">Vols</th>${extra ? extra.tete : ''}${cols.map(c => `<th scope="col">${esc(c.lib)}</th>`).join('')}${total ? '<th scope="col">Trajet</th>' : ''}<th></th></tr></thead><tbody>
        <tr class="at-cies-toutes"><th scope="row">Toutes les compagnies</th><td>—</td>${extra ? extra.toutes : ''}${cols.map(c => `<td>${champ(c, P.TOUTES, 'toutes les compagnies')}</td>`).join('')}${total ? `<td>${total(P.TOUTES)}</td>` : ''}<td></td></tr>
        ${liste.map(cie => `<tr><th scope="row">${esc(cie)}</th><td>${nbVols(cie) || '—'}</td>${extra ? extra.ligne(cie) : ''}${cols.map(c => `<td>${champ(c, cie, cie)}</td>`).join('')}${total ? `<td>${total(cie)}</td>` : ''}
          <td>${propre(cie) ? `<button class="lien-discret" data-at-action="duree-retirer" data-cie="${esc(cie)}" title="Revenir aux temps de toutes les compagnies" aria-label="Revenir aux temps de toutes les compagnies pour ${esc(cie)}">${pic('croix')}</button>` : ''}</td></tr>`).join('')}
        </tbody></table></div>
        <p class="mini-note">Vide : le temps de « Toutes les compagnies ».
          <label class="at-inline">Ajouter une compagnie<input data-at-champ="cie-nouvelle" maxlength="40" placeholder="son code"
            aria-label="Ajouter une compagnie à ce tableau"></label></p></div>`;
    }

    /** Le champ d'un temps réglé par compagnie (`c` : { map, lib, defaut, min, max, vide }), pour `cie` (ou toutes) ; `lib` :
     *  le nom lu de la ligne. Le même pour le tableau de chaque service et pour la grille du handling. */
    champCompagnie(a, c, cie, lib) {
      const m = a[c.map] || {}, toutes = m[P.TOUTES] ?? c.defaut;
      const vide = c.vide ?? (c.map === 'durees' ? 'à saisir' : String(c.defaut ?? 0));
      return `<input type="number" min="${c.min ?? (c.defaut !== undefined ? 1 : 0)}" max="${c.max || 1440}" step="1" value="${m[cie] ?? (cie === P.TOUTES && c.defaut !== undefined ? c.defaut : '')}"
          placeholder="${cie === P.TOUTES ? vide : toutes != null ? String(toutes) : vide}"
          ${c.map === 'durees' ? 'data-at-champ="duree"' : `data-at-champ="temps" data-map="${c.map}"`} data-cie="${esc(cie)}" aria-label="${esc(c.lib)} pour ${esc(lib)}">`;
    }

    /**
     * La grille du handling, par compagnie (évolution 50 c) : 7 colonnes au plus. En 24 h/24, deux vues, « Chargement »
     * et « Déchargement et quai », avec un choix au-dessus, à la manière de « Liste · Étapes » ; dans l'ordre des départs,
     * une seule, sans choix. La ligne de la valeur commune (« Toutes les compagnies ») reste en tête. Sous une compagnie
     * chargée en VL (« VL », « VL à partir de »), ou qui a déjà une valeur en VL, une ligne « ↳ en VL » ; sous une
     * compagnie dont une tournée sert plusieurs vols, ou qui a une valeur, « ↳ par vol en plus ». Les champs, leurs clés,
     * leurs noms lus et leurs bornes sont ceux de la grille d'avant ; « Chauff. » part (il redisait les chauffeurs par
     * camion, d'après le courrier). Une compagnie « sans chargement » n'a pas de ligne (correction 23 f).
     */
    grilleHandling(a, cies, nb, sansCh) {
      const T = P.TOUTES, h24 = a.handling24h === true;
      const longs = new Set(a.longs || []), echange = new Set(a.echange || []), vl = new Set(a.vl || []), vlDes = a.vlDes || {};
      const C = {
        volsCamion: { map: 'volsCamion', lib: 'Vols / camion', defaut: a.volsParCamion || 1, max: 10 },
        volsVL: { map: 'volsVL', lib: 'Vols / VL', min: 1, max: 20, vide: 'camion' },
        allers: { map: 'allers', lib: 'Aller piste', tete: 'Aller' }, durees: { map: 'durees', lib: 'Charger' },
        dureesVL: { map: 'dureesVL', lib: 'Charger en VL', vide: 'camion' }, retours: { map: 'retours', lib: 'Retour unité', tete: 'Retour' },
        escale: { map: 'escale', lib: 'Escale', vide: 'aucune' }, quaiDepart: { map: 'quaiDepart', lib: 'Quai départ' },
        quaiParVol: { map: 'quaiParVol', lib: 'Quai / vol en plus' }, dechargement: { map: 'dechargement', lib: 'Décharger', vide: '10 ; long : 30' },
        dechargementVL: { map: 'dechargementVL', lib: 'Décharger en VL', vide: 'camion' }, quaiRetour: { map: 'quaiRetour', lib: 'Quai retour' }
      };
      // Les compagnies : celles du jour, et celles qui ont une valeur dans une colonne de la grille (comme avant).
      const maps = h24 ? Object.keys(C) : ['volsCamion', 'allers', 'durees', 'retours'];
      const propre = cie => maps.some(m => (a[m] || {})[cie] != null);
      const propres = [...new Set(maps.flatMap(m => Object.keys(a[m] || {})).filter(k => k !== T))];
      const sans = new Set(sansCh || []);
      const liste = [...new Set(cies.concat(propres))].filter(c => !sans.has(c)).sort();
      const has = (m, cie) => (a[m] || {})[cie] != null;
      const enVL = cie => vl.has(cie) || !!vlDes[cie] || ['volsVL', 'dureesVL', 'dechargementVL'].some(m => has(m, cie));
      const avecVL = h24 && (vl.size > 0 || [a.vlDes, a.volsVL, a.dureesVL, a.dechargementVL].some(m => Object.keys(m || {}).length > 0));
      const plusDeUn = m => Object.values(m || {}).some(n => n > 1);
      const plusieurs = h24 && ((a.volsParCamion || 1) > 1 || plusDeUn(a.volsCamion) || plusDeUn(a.volsVL) || Object.keys(a.quaiParVol || {}).length > 0);
      const parVolEnPlus = cie => has('quaiParVol', cie) || (plusieurs && (P.volsParTourneeDe(a, cie, 'camion') > 1 || (enVL(cie) && P.volsParTourneeDe(a, cie, 'vl') > 1)));
      const td = c => `<td>${c}</td>`, vide = '<td></td>';
      const champ = (k, cie, lib) => td(this.champCompagnie(a, C[k], cie, lib));
      // Les vols par VL, sous « Véhicule » : le champ dit son unité.
      const parVL = cie => td(this.champCompagnie(a, C.volsVL, cie, cie === T ? 'toutes les compagnies' : cie) + '<span class="fh-unite" aria-hidden="true">vols / VL</span>');
      const trajet = (cie, charge) => { const t = P.trajetHandling(a, cie), d = charge(cie);
        return `<td class="num">${d == null ? '—' : '<b>' + Math.round(t.aller + d + t.retour) + '</b> min'}</td>`; };
      const lire = (m, k) => { const v = (a[m] || {})[k]; return v === undefined || v === null || v === '' || !Number.isFinite(+v) ? null : Math.max(0, +v); };
      const chargeVL = cie => lire('dureesVL', cie) ?? lire('dureesVL', T) ?? P.dureeHandling(a, cie);
      const nbVols = cie => { const n = nb(cie); return n ? '· ' + n + ' vol' + (n > 1 ? 's' : '') : '· aucun vol'; };
      const retirer = cie => (propre(cie) ? ` <button class="lien-discret" data-at-action="duree-retirer" data-cie="${esc(cie)}" title="Revenir aux temps de toutes les compagnies" aria-label="Revenir aux temps de toutes les compagnies pour ${esc(cie)}">${pic('croix')}</button>` : '');
      const nom = (cie, avecNb, avecRetrait) => `<th scope="row"><span class="fh-cie">${esc(cie)}</span>${avecRetrait ? retirer(cie) : ''}${avecNb ? `<small class="fh-nb">${nbVols(cie)}</small>` : ''}</th>`;
      const sous = (quoi, cie) => `<tr class="fh-sous"><th scope="row"><span aria-hidden="true">↳</span> ${quoi}<span class="sr-only"> : ${esc(cie === T ? 'toutes les compagnies' : cie)}</span></th>`;
      const courrier = cie => `<td><select data-at-champ="categorie" data-cie="${esc(cie)}" aria-label="${esc(cie)} : long ou court courrier">
              <option value="court" ${longs.has(cie) ? '' : 'selected'}>court</option><option value="long" ${longs.has(cie) ? 'selected' : ''}>long</option></select></td>`;
      const tete = cols => `<thead><tr>${cols.map(c => `<th scope="col"${c.titre ? ` title="${esc(c.titre)}"` : ''}>${esc(c.lib)}</th>`).join('')}</tr></thead>`;
      const toutes = '<th scope="row">Toutes les compagnies</th>';
      const lib = cie => (cie === T ? 'toutes les compagnies' : cie);
      let tables;
      if (!h24) {
        const lignes = [`<tr class="at-cies-toutes">${toutes}<td>—</td>${champ('volsCamion', T, lib(T))}${champ('allers', T, lib(T))}${champ('durees', T, lib(T))}${champ('retours', T, lib(T))}${trajet(T, c => P.dureeHandling(a, c))}</tr>`]
          .concat(liste.map(cie => `<tr>${nom(cie, true, true)}${courrier(cie)}${champ('volsCamion', cie, cie)}${champ('allers', cie, cie)}${champ('durees', cie, cie)}${champ('retours', cie, cie)}${trajet(cie, c => P.dureeHandling(a, c))}</tr>`));
        tables = `<div class="table-scroll"><table class="at-cies fh-grille" data-fh-table="ordre" data-clavier>${tete([{ lib: 'Compagnie' }, { lib: 'Courrier' }, { lib: 'Vols / camion' }, { lib: 'Aller' }, { lib: 'Charger' }, { lib: 'Retour' }, { lib: 'Trajet', titre: 'Aller + charger + retour, en minutes' }])}<tbody>${lignes.join('')}</tbody></table></div>`;
      } else {
        // Vue « Chargement » : Compagnie, Courrier, Véhicule, Aller, Charger, Retour, Trajet.
        const vueCh = [`<tr class="at-cies-toutes">${toutes}<td>—</td><td>—</td>${champ('allers', T, lib(T))}${champ('durees', T, lib(T))}${champ('retours', T, lib(T))}${trajet(T, c => P.dureeHandling(a, c))}</tr>`]
          .concat(avecVL ? [sous('en VL', T) + vide + parVL(T) + vide + champ('dureesVL', T, lib(T)) + vide + trajet(T, chargeVL) + '</tr>'] : [])
          .concat(liste.flatMap(cie => [`<tr>${nom(cie, true, true)}${courrier(cie)}<td>${this.champVehicule(a, cie)}</td>${champ('allers', cie, cie)}${champ('durees', cie, cie)}${champ('retours', cie, cie)}${trajet(cie, c => P.dureeHandling(a, c))}</tr>`]
            .concat(enVL(cie) ? [sous('en VL', cie) + vide + parVL(cie) + vide + champ('dureesVL', cie, cie) + vide + trajet(cie, chargeVL) + '</tr>'] : [])));
        // Vue « Déchargement et quai » : Compagnie, Escale, Échange, Décharger, Quai départ, Quai retour, Vols / camion.
        const vueDe = [`<tr class="at-cies-toutes">${toutes}${champ('escale', T, lib(T))}<td>—</td>${champ('dechargement', T, lib(T))}${champ('quaiDepart', T, lib(T))}${champ('quaiRetour', T, lib(T))}${champ('volsCamion', T, lib(T))}</tr>`]
          .concat(avecVL ? [sous('en VL', T) + vide + vide + champ('dechargementVL', T, lib(T)) + vide + vide + vide + '</tr>'] : [])
          .concat(plusieurs ? [sous('par vol en plus', T) + vide + vide + vide + champ('quaiParVol', T, lib(T)) + vide + vide + '</tr>'] : [])
          .concat(liste.flatMap(cie => [`<tr>${nom(cie, false, false)}${champ('escale', cie, cie)}<td><label class="chk chk-mini"><input type="checkbox" data-at-champ="echange" data-cie="${esc(cie)}" ${echange.has(cie) ? 'checked' : ''}
              aria-label="${esc(cie)} : chaque avion déchargé puis chargé dans la même visite"><span class="sr-only">Échange</span></label></td>${champ('dechargement', cie, cie)}${champ('quaiDepart', cie, cie)}${champ('quaiRetour', cie, cie)}${champ('volsCamion', cie, cie)}</tr>`]
            .concat(enVL(cie) ? [sous('en VL', cie) + vide + vide + champ('dechargementVL', cie, cie) + vide + vide + vide + '</tr>'] : [])
            .concat(parVolEnPlus(cie) ? [sous('par vol en plus', cie) + vide + vide + vide + champ('quaiParVol', cie, cie) + vide + vide + '</tr>'] : [])));
        tables = `<div class="table-scroll" data-fh-vue-corps="chargement"><table class="at-cies fh-grille" data-fh-table="chargement" data-clavier>${tete([{ lib: 'Compagnie' }, { lib: 'Courrier' }, { lib: 'Véhicule' }, { lib: 'Aller' }, { lib: 'Charger' }, { lib: 'Retour' }, { lib: 'Trajet', titre: 'Aller + charger + retour, en minutes' }])}<tbody>${vueCh.join('')}</tbody></table></div>
          <div class="table-scroll" data-fh-vue-corps="dechargement" hidden><table class="at-cies fh-grille" data-fh-table="dechargement" data-clavier>${tete([{ lib: 'Compagnie' }, { lib: 'Escale', titre: 'De l’arrivée de l’avion à son départ ; vide : pas de déchargement' }, { lib: 'Échange', titre: 'Chaque avion déchargé puis chargé dans la même visite, quelle que soit son escale' }, { lib: 'Décharger' }, { lib: 'Quai départ' }, { lib: 'Quai retour' }, { lib: 'Vols / camion' }])}<tbody>${vueDe.join('')}</tbody></table></div>`;
      }
      const choix = h24 ? `<div class="co-vues fh-vues" role="group" aria-label="Ce que montre la grille">${[['chargement', 'Chargement'], ['dechargement', 'Déchargement et quai']].map(([k, t], i) =>
        `<button type="button" class="btn btn-sm" data-fh-vue="${k}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div>` : '';
      return `<div class="at-cies-bloc fh-grille-bloc">${choix}
        <p class="fh-phrase">En minutes. Vide : le temps de toutes les compagnies.</p>
        ${tables}
        <p class="fh-ajout"><label class="at-inline">Ajouter une compagnie<input data-at-champ="cie-nouvelle" maxlength="40" placeholder="son code"
          aria-label="Ajouter une compagnie à ce tableau"></label></p>
        <p class="mini-note at-regle">Des durées, pas des temps par vol : plus de chauffeurs dans le camion ne raccourcissent pas le trajet.
          Un camion qui charge plusieurs vols fait un seul aller et un seul retour. Aller : de l’unité à l’avion ; retour : de l’avion à l’unité ;
          trajet : aller + charger + retour.${h24 ? ` Escale : de l’arrivée de l’avion à son départ (vide : pas de déchargement) ; quai départ : préparer
          le camion dans la CF départ ; quai retour : le vider du sale. Échange : chaque avion de la compagnie est déchargé puis chargé dans la même
          visite, quelle que soit son escale, chargé au plus tard à départ − la marge d’escale courte. Vols / camion : une tournée sert jusqu’à tant
          de départs de la compagnie qui se suivent (une vague), chacun chargé avant sa limite. « ↳ en VL » : sous une compagnie chargée en VL, les
          vols par VL et les durées en VL (vide : comme en gros camion), un réajustement d’armoire peut être plus court. « ↳ par vol en plus » : sous
          une compagnie dont une tournée sert plusieurs vols, la préparation au quai, par vol de plus.` : ''}</p>
      </div>`;
    }

    /* Le handling : il récupère les trolleys prêts dans la CF départ et charge les vols. Ses blocs portent `data-fh` : dans
     * « Services et équipes », la fiche de l'équipe les range en trois onglets, « Chargement », « Temps par compagnie »,
     * « Réglages avancés » (fiche-handling.js, évolution 50). Les champs, leurs clés et leurs gestes sont ceux d'avant ;
     * « Comment il charge » remplace la case « 24 h/24, en tournées… », sur la même clé `handling24h`. */
    ficheHandling(a) {
      const cies = [...new Set(this.classes.map(c => c.cie))].sort();
      const nb = cie => new Set(this.classes.filter(c => c.cie === cie).flatMap(c => c.vols.map(v => v.id))).size;
      const avance = Math.round((a.avance ?? P.AVANCE_HANDLING) / 6) / 10;
      const ch = a.chauffeurs || { long: 2, court: 1 };
      // Le handling 24 h/24 (banc d'essai, docs/BANC_ESSAI.md § 3) : des tournées qui chargent les départs puis déchargent les avions arrivés.
      const h24 = a.handling24h === true;
      // Les chauffeurs calculés au plus juste (§ 4) : seulement en 24 h/24.
      const calcules = h24 && ch.mode === 'calcules';
      // « Au plus tôt, avant le départ » : avec les tournées en 24 h/24, avec l'heure d'arrivée de l'équipe sinon.
      const champAvance = `<label>Au plus tôt, avant le départ${avecUnite(`<input type="number" min="0" max="24" step="0.5" value="${String(avance)}" data-at-champ="avance"
            title="Le handling ne commence pas un vol plus tôt que cela avant son départ">`, 'h')}</label>`;
      const sansCh = this.sansChargement();
      return `
        <div class="mini-note at-regle" data-fh="regle">${h24 ? `Le handling travaille <b>24 h/24, en tournées</b> : une tournée prépare son camion au quai, va charger un ou plusieurs
          départs, puis <b>décharge un avion arrivé</b> avant de rentrer ; le sale qu’elle rapporte part à la plonge.
          <details class="aide"><summary aria-label="Comment se font les tournées">?</summary><span class="aide-corps">
            L’avion d’un départ arrive à <b>départ − escale</b>, ou à l’heure_eta du programme de vols. Il se <b>décharge avant d’être rechargé</b> ;
            s’il arrive trop tard pour cela (escale courte), une seule tournée le décharge puis le charge. Une tournée part dès que ses commandes
            sont prêtes, qu’un véhicule de son type et assez de chauffeurs sont libres, la plus urgente d’abord : un vol pas prêt ne retient plus
            les suivants. Un vol doit être chargé avant <b>départ − marge</b> ; ses commandes, prêtes à temps pour sa tournée. Une compagnie sans
            escale n’est pas déchargée : ses retours suivent la boucle du matériel.</span></details>`
          : `Le handling <b>récupère les trolleys prêts dans la CF départ</b> et <b>charge les vols</b>,
          dans l’ordre des départs, le jour J des vols.
          <details class="aide"><summary aria-label="Comment le handling charge les vols">?</summary><span class="aide-corps">
            Il réunit les classes d’un même vol et prend les vols <b>strictement dans l’ordre des départs</b> : un vol incomplet retient
            les suivants. Il travaille <b>le jour J des vols</b>, jamais la veille. Un camion part avec ses chauffeurs,
            <b>va jusqu’à l’avion, le charge et revient à l’unité</b> : ses chauffeurs sont pris tout ce temps ; le vol est chargé
            à la fin de son chargement.</span></details>`}</div>
        <label class="at-mode-dispo at-h24" data-fh="mode">Comment il charge<select data-at-champ="handling24h"
          title="Dans l’ordre des départs, un vol après l’autre ; ou 24 h/24, en tournées qui chargent les départs puis déchargent les avions arrivés">
          <option value="ordre" ${h24 ? '' : 'selected'}>dans l’ordre des départs</option>
          <option value="24h" ${h24 ? 'selected' : ''}>24 h/24, en tournées</option></select></label>
        <div class="at-champs at-handling" data-fh="compagnies">
          <label class="at-cies-chargees">Compagnies chargées<input value="${esc((a.compagnies || []).join(', '))}" placeholder="toutes" data-at-champ="compagnies"
            title="Vide : toutes les compagnies. Sinon, leurs codes, séparés par des virgules"></label>
          ${sansCh.length ? `<div class="at-sans-chargement" title="Ce qui est produit pour ces compagnies ne part pas en camion : aucun avis n’est levé. Ôter une compagnie fait revenir l’avis tant qu’aucun handling ne la charge.">
            <span>Compagnies sans chargement</span>${sansCh.map(c => `<span class="at-sc-cie"><b>${esc(c)}</b><button type="button" class="lien-discret" data-at-action="sans-chargement-oter" data-cie="${esc(c)}"
              aria-label="${esc(c)} : de nouveau à charger">remettre l’avis</button></span>`).join('')}</div>` : ''}
        </div>
        ${h24 ? '' : `<div class="at-champs at-handling" data-fh="ordre">${champAvance}</div>`}
        <div class="at-fh-bloc" data-fh="camions">
          <div class="at-sous-titre">Camions et chauffeurs</div>
          <div class="at-champs at-handling">
            <label>${h24 ? 'Gros camions disponibles' : 'Camions disponibles'}<input type="number" min="0" max="200" value="${a.camions || ''}" placeholder="pas de limite" data-at-champ="camions"
              title="Vide : autant de camions que les chauffeurs en font partir"></label>
            ${h24 ? `<label>Petits camions (VL) disponibles<input type="number" min="0" max="200" value="${a.camionsVL || ''}" placeholder="pas de limite" data-at-champ="h24" data-cle="camionsVL"
              title="Vide : autant de VL que les chauffeurs en font partir"></label>` : ''}
          </div>
          <div class="at-fh-ligne" role="group" aria-label="Chauffeurs par camion">Chauffeurs par camion :
            <label>long courrier<input type="number" min="1" max="20" value="${ch.long}" data-at-champ="chauffeurs-long" aria-label="Chauffeurs par camion, long courrier"></label>
            <label>court courrier<input type="number" min="1" max="20" value="${ch.court}" data-at-champ="chauffeurs-court" aria-label="Chauffeurs par camion, court courrier"></label></div>
          ${h24 ? `<label class="at-mode-dispo at-mode-chauffeurs">Leur nombre<select data-at-champ="chauffeurs-mode">
            <option value="saisis" ${calcules ? '' : 'selected'}>saisi, par créneaux</option>
            <option value="calcules" ${calcules ? 'selected' : ''}>calculé au plus juste</option></select></label>` : ''}
          ${calcules ? this.blocPlanChauffeurs(a) : this.blocCreneaux(a)}
        </div>
        ${h24 ? this.blocTournees(a, champAvance) : ''}
        <div class="at-fh-bloc" data-fh="grille">${this.grilleHandling(a, cies, nb, sansCh)}</div>
        <div class="at-champs at-handling at-fh-avance" data-fh="avance">
          ${h24 ? this.champsTourneesFins(a) : ''}
          ${calcules ? this.reglagesVacations(a) : ''}
          ${this.champAttente(a)}
        </div>`;
    }

    /* Les chauffeurs présents, par créneau du jour J (saisis) ; sans créneau, combien de vols (ou de tournées) à la fois. */
    blocCreneaux(a) {
      const h24 = a.handling24h === true, creneaux = a.creneaux || [];
      const presents = P.creneauxDe(a);
      const maxi = presents.length ? Math.max(...presents.flatMap(c => [c.de, c.a]).map(t => P.chauffeursPresents(presents, t))) : 0;
      return `${creneaux.length ? `<div class="at-fh-sous">Chauffeurs présents, par créneau (jour J)</div>` + creneaux.map((c, i) => `<div class="at-pause at-creneau">
            <label>De<input ${HEURE} value="${esc(c.de)}" data-at-champ="creneau-de" data-index="${i}"></label>
            <label>À<input ${HEURE} value="${esc(c.a)}" data-at-champ="creneau-a" data-index="${i}"></label>
            <label><input type="number" min="0" max="200" value="${c.n}" data-at-champ="creneau-n" data-index="${i}" aria-label="Chauffeurs de ce créneau"> chauffeurs</label>
            ${h24 ? `<label>de<select data-at-champ="creneau-type" data-index="${i}" aria-label="Véhicule des chauffeurs de ce créneau">
              <option value="camion" ${c.type === 'vl' ? '' : 'selected'}>gros camion</option><option value="vl" ${c.type === 'vl' ? 'selected' : ''}>VL</option></select></label>` : ''}
            <button class="btn btn-sm" data-at-action="creneau-retirer" data-index="${i}">Retirer</button></div>`).join('')
          + `<p class="mini-note at-regle">Jusqu’à <b>${maxi}</b> chauffeurs en même temps. Deux créneaux qui se chevauchent s’additionnent ;
              un créneau qui finit avant son début passe minuit. Un vol attend d’avoir ses chauffeurs libres.${h24 ? ' En 24 h/24, la journée se répète : un créneau de nuit couvre aussi la nuit d’avant ; un chauffeur ne conduit que son type de véhicule.' : ''}</p>`
          : `<p class="mini-note at-regle">Aucun créneau : le handling ${h24 ? 'mène' : 'charge'} <b>${a.simultanes || 1} ${h24 ? 'tournée' : 'vol'}${(a.simultanes || 1) > 1 ? 's' : ''} à la fois</b>, sans compter les chauffeurs.
              <label class="at-inline">Vols en même temps<input type="number" min="1" max="50" value="${a.simultanes || 1}" data-at-champ="simultanes"></label></p>`}
        <div class="at-actions-lot"><button class="btn btn-sm${creneaux.length ? '' : ' btn-play'}" data-at-action="creneau-ajouter">+ Créneau de chauffeurs</button></div>`;
    }

    /* Les chauffeurs calculés au plus juste : comment le calcul les cherche, « Pas de tournée avant que le vol soit prêt »
     * et, hors de « Services et équipes », le plan du dernier calcul, lisible comme des créneaux. Le reprendre en créneaux
     * saisis est un geste de réglage : il reste ici. Ses réglages fins sont à part (`reglagesVacations`). */
    blocPlanChauffeurs(a) {
      const ch = a.chauffeurs || {};
      const r = this.resultat, vue = r && r.ok ? (r.ateliers || []).find(x => x.id === a.id) : null, pl = vue && vue.planChauffeurs;
      return `
        <p class="mini-note at-regle">Le moteur cherche le <b>plus petit nombre de vacations</b> qui charge et décharge tous les avions à l’heure :
          il place les tournées dans leurs fenêtres, les donne à des vacations (présence et pauses du régime ; une pause se prend entre deux
          tournées), puis joue la journée avec ce plan et ajoute une vacation là où un vol manquerait de chauffeur.</p>
        <div class="at-champs at-handling at-plan-reglages">
          <label class="chk chk-mini" title="Selon la préparation : une tournée ne part pas avant que les commandes de son vol soient prêtes"><input type="checkbox" data-at-champ="ch-selon" ${ch.selonPreparation ? 'checked' : ''}>
            Pas de tournée avant que le vol soit prêt</label>
        </div>
        ${this.pageServices ? '' : this.resultatPlanChauffeurs(a)}
        ${pl ? `<div class="at-actions-lot"><button class="btn btn-sm" data-at-action="plan-en-creneaux" title="Les vacations du plan deviennent des créneaux saisis, modifiables">Reprendre ce plan en créneaux saisis</button>${
          this.pageServices ? ' <button type="button" class="lien-discret" data-page="v-departs" title="Le plan du dernier calcul : ses vacations, ses chauffeurs, ses heures payées">Voir le plan calculé dans les résultats →</button>' : ''}</div>` : ''}`;
    }

    /* Les réglages fins des chauffeurs calculés au plus juste : la pause au plus tard, les heures de début des vacations
     * (sur une ligne : « toutes les … min, ou heures fixes »), les vérifications. */
    reglagesVacations(a) {
      // « Vérifications au plus » (évolution 50 d) : seulement quand la sauvegarde lui donne une valeur, avec « revenir à
      // la valeur par défaut » ; sans valeur, le calcul prend celle du moteur, et le champ ne se montre pas.
      const ch = a.chauffeurs || {}, R = P.reglagesChauffeurs({}, null), aValeur = v => v !== undefined && v !== null && v !== '';
      const input = (cle, min, max, titre, lu) => `<input type="number" min="${min}" max="${max}" value="${ch[cle] ?? ''}"
        placeholder="${{ pasDebut: 30, retardPauseMax: R.retardPauseMax, iterationsMax: R.iterationsMax }[cle]}" data-at-champ="ch-nombre" data-cle="${cle}" title="${esc(titre)}"${lu ? ` aria-label="${esc(lu)}"` : ''}>`;
      const nombre = (cle, lib, unite, min, max, titre) => `<label>${lib}${unite ? avecUnite(input(cle, min, max, titre), unite) : input(cle, min, max, titre)}</label>`;
      return `
          ${nombre('retardPauseMax', 'Pause au plus tard après son seuil', 'min', 0, 240, 'Une pause se prend entre deux tournées, au plus tard tant de minutes après son heure')}
          <div class="at-fh-ligne" role="group" aria-label="Heures de début des vacations">Heures de début des vacations :
            <label>toutes les${avecUnite(input('pasDebut', 5, 720, 'Les vacations commencent à ces heures-là (sauf heures fixes)', 'Une heure de début toutes les … minutes'), 'min')},</label>
            <label>ou heures fixes<input value="${esc((ch.debutsPossibles || []).join(', '))}" placeholder="ex. 06:00, 14:00, 22:00" data-at-champ="ch-debuts"
              aria-label="Ou des heures fixes" title="Un roulement : les seules heures où une vacation peut commencer. Vide : une heure de début toutes les tant de minutes."></label></div>
          ${aValeur(ch.iterationsMax) ? `<div class="at-fh-ligne at-fh-iterations">${nombre('iterationsMax', 'Vérifications au plus', '', 0, 20, 'Combien de fois la journée se rejoue pour ajouter une vacation là où un vol manque de chauffeur')}
            <button type="button" class="lien-discret" data-at-action="ch-defaut" data-cle="iterationsMax" aria-label="Vérifications au plus : revenir à la valeur par défaut">revenir à la valeur par défaut</button></div>` : ''}`;
    }

    /* Le plan des chauffeurs du dernier calcul : ses vacations, lisibles comme des créneaux, et son bilan. Un résultat :
     * il se lit dans « Détails › Vols » (évolution 22 b), plus dans la fiche de l'équipe. */
    resultatPlanChauffeurs(a) {
      const r = this.resultat, vue = r && r.ok ? (r.ateliers || []).find(x => x.id === a.id) : null, pl = vue && vue.planChauffeurs;
      if (!pl) return '';
      const duree = m => P.dureeLisible(m);
      return `<div class="table-scroll"><table class="at-cies at-plan" data-clavier>
          <thead><tr><th scope="col">Véhicule</th><th scope="col">De</th><th scope="col">À</th><th scope="col">Chauffeurs</th></tr></thead><tbody>
          ${pl.vacations.map(v => `<tr data-vacation="${esc(v.vehicule + ' ' + v.debut)}"><td>${v.vehicule === 'vl' ? 'VL' : 'gros camion'}</td><td>${esc(v.debut)}</td>
            <td>${esc(P.hhmm((v.de + pl.presence) % 1440))}</td><td>${v.n}</td></tr>`).join('') || '<tr><td colspan="4">Aucune vacation : aucune tournée.</td></tr>'}
          </tbody></table></div>
          <p class="mini-note at-regle at-bilan-plan"><b>${pl.total}</b> chauffeur${pl.total > 1 ? 's' : ''} (${pl.chauffeurs.camion} en gros camion, ${pl.chauffeurs.vl} en VL)
            · ${duree(pl.heuresPayees)} payées · borne basse <b>${pl.borneBasse.total}</b> · occupation ${pl.occupation == null ? '—' : Math.round(pl.occupation * 100) + ' %'}
            · jusqu’à ${pl.vehiculesMax.camion} gros camion${pl.vehiculesMax.camion > 1 ? 's' : ''} et ${pl.vehiculesMax.vl} VL dehors${pl.heuresSupChauffeurs > 0 ? ' · heures sup : ' + duree(pl.heuresSupChauffeurs) : ''}
            ${pl.ajoutees.camion + pl.ajoutees.vl ? ' · ' + (pl.ajoutees.camion + pl.ajoutees.vl) + ' ajoutée' + (pl.ajoutees.camion + pl.ajoutees.vl > 1 ? 's' : '') + ' à la vérification' : ''}
            ${pl.retardsChauffeur ? ' · <b>' + pl.retardsChauffeur + ' vol' + (pl.retardsChauffeur > 1 ? 's' : '') + ' encore sans chauffeur</b>' : ''}
            ${pl.horsVacations ? ' · ' + pl.horsVacations + ' tournée' + (pl.horsVacations > 1 ? 's' : '') + ' qu’aucune vacation possible ne peut mener (autres heures de début, ou heures sup)' : ''}.</p>`;
    }

    /* Le véhicule d'une compagnie, en 24 h/24 : gros camion, VL toute la journée, ou VL à partir de l'heure de départ saisie. */
    champVehicule(a, cie) {
      const des = (a.vlDes || {})[cie], v = (a.vl || []).includes(cie) ? 'vl' : des ? 'des' : 'camion';
      const option = (x, lib) => `<option value="${x}" ${v === x ? 'selected' : ''}>${lib}</option>`;
      return `<select data-at-champ="vehicule" data-cie="${esc(cie)}" aria-label="${esc(cie)} : gros camion ou VL">
          ${option('camion', 'gros camion')}${option('vl', 'VL')}${option('des', 'VL à partir de')}</select>${v === 'des'
        ? `<input ${HEURE} value="${esc(des)}" data-at-champ="vl-des" data-cie="${esc(cie)}" class="at-vl-des"
            aria-label="${esc(cie)} : en VL pour les départs à partir de cette heure, en gros camion avant" title="Les départs à partir de cette heure partent en VL ; avant, en gros camion">` : ''}`;
    }

    /**
     * Le choix « Ce qui attend le chargement se range dans la zone de », dans la fiche d'une équipe de handling (évolution
     * 20 c) : le quai par défaut, ou une autre zone de la vue en direct. Le réglage vaut pour le service de l'équipe : ses
     * équipes de handling montrent le même. Un réglage d'affichage : aucun calcul ne change. Sans autre zone : rien.
     */
    champAttente(a) {
      const zones = this.zonesDAttente(a.service), choisie = this.attente(a.service);
      if (!zones.length) return '';
      return `<label class="at-attente">Ce qui attend le chargement se range dans la zone de&nbsp;:<select data-at-champ="attente"
            title="Dans la vue en direct : où se dessinent les lots finis qui attendent leur vol. Un réglage d’affichage : aucun calcul ne change.">
            <option value="" ${choisie === null ? 'selected' : ''}>le quai</option>
            ${zones.map(z => `<option value="${esc(z.id)}" ${z.id === choisie ? 'selected' : ''}>${esc(z.nom)}</option>`).join('')}</select></label>`;
    }

    /* Les tournées du handling 24 h/24 : « Chargé avant le départ », « Au plus tôt, avant le départ » (`champAvance`),
     * « D'un avion à l'autre » (et, hors de « Services et équipes », ce qu'elles ont donné au dernier calcul). Leurs
     * réglages fins sont à part (`champsTourneesFins`). */
    blocTournees(a, champAvance) {
      return `
        <div class="at-fh-bloc" data-fh="tournees">
        <div class="at-sous-titre">Les tournées</div>
        <div class="at-champs at-handling at-tournees">
          ${this.champTournee(a, 'margeDepart', 'Chargé avant le départ', 'min', 720, 'Un vol doit être chargé au plus tard tant de minutes avant son départ')}
          ${champAvance || ''}
          ${this.champTournee(a, 'entreAvions', 'D’un avion à l’autre', 'min', 240, 'Le déplacement d’un avion à un autre, sur la piste')}
        </div>
        ${this.pageServices ? '' : this.resultatTournees(a)}
        </div>`;
    }

    /* Les réglages fins des tournées, presque toujours vides : les avions déchargés par tournée, le déchargement après
     * l'arrivée, l'escale courte. */
    champsTourneesFins(a) {
      return `
          ${this.champTournee(a, 'dechargementsParTournee', 'Avions déchargés par tournée', '', 10, 'Combien d’avions arrivés une tournée décharge avant de rentrer')}
          ${this.champTournee(a, 'delaiArrivee', 'Déchargement après l’arrivée', 'min', 240, 'Un avion se décharge au plus tôt tant de minutes après son arrivée')}
          ${this.champTournee(a, 'margeEscaleCourte', 'Escale courte : chargé avant le départ', 'min', 720, 'Quand un même tour décharge puis charge l’avion : chargé au plus tard tant de minutes avant le départ')}`;
    }

    /* Un réglage des tournées (`data-at-champ="h24"`), son défaut en placeholder. */
    champTournee(a, cle, lib, unite, max, titre) {
      const R = P.reglages24h({});
      return `<label>${lib}${avecUnite(`<input type="number" min="${cle === 'dechargementsParTournee' ? 1 : 0}" max="${max}"
        value="${a[cle] ?? ''}" placeholder="${R[cle]}" data-at-champ="h24" data-cle="${cle}" title="${esc(titre)}">`, unite)}</label>`;
    }

    /* Ce que les tournées ont donné au dernier calcul : leur nombre, les véhicules dehors, les vols chargés à l'heure. Un
     * résultat : il se lit dans « Détails › Vols » (évolution 22 b), plus dans la fiche de l'équipe. */
    resultatTournees(a) {
      const r = this.resultat, vue = r && r.ok ? (r.ateliers || []).find(x => x.id === a.id) : null;
      const ts = (vue && vue.tournees) || [], vols = r && r.ok ? (r.vols || []).filter(v => v.atelier === a.id) : [];
      const CAUSES = { commande: 'commande pas prête', chauffeur: 'faute de chauffeur', vehicule: 'faute de véhicule', fenetre: 'fenêtre trop courte' };
      const causes = {}; for (const v of vols) if (v.cause) causes[v.cause] = (causes[v.cause] || 0) + 1;
      const parType = t => ts.filter(x => x.vehicule === t).length, vagues = ts.filter(x => x.charges.length > 1);
      const pic = (vue && vue.vehiculesMax) || { camion: 0, vl: 0 };
      if (!vue) return '';
      return `<p class="mini-note at-regle at-bilan-tournees"><b>${ts.length}</b> tournée${ts.length > 1 ? 's' : ''}
          (${parType('camion')} en gros camion, ${parType('vl')} en VL${vagues.length ? `, dont ${vagues.length} qui ${vagues.length > 1 ? 'servent' : 'sert'} plusieurs vols, jusqu’à ${Math.max(...vagues.map(x => x.charges.length))}` : ''}) · jusqu’à ${pic.camion} gros camion${pic.camion > 1 ? 's' : ''} et ${pic.vl} VL dehors en même temps
          · <b>${vols.filter(v => v.aHeure).length}</b> vol${vols.length > 1 ? 's' : ''} sur ${vols.length} chargé${vols.length > 1 ? 's' : ''} à l’heure${Object.keys(causes).length
            ? ' ; en retard ou jamais chargés : ' + Object.entries(causes).map(([c, n]) => n + ' ' + CAUSES[c]).join(', ') : ''}${vue.heuresSupChauffeurs > 0
            ? ' · heures sup des chauffeurs : ' + P.dureeLisible(vue.heuresSupChauffeurs) : ''}.</p>`;
    }

    /**
     * Ce que le dernier calcul a fait d'une équipe de handling, pour « Détails › Vols » (évolution 22 b) : le bilan de
     * ses tournées (24 h/24) et le plan de ses chauffeurs (calculés au plus juste). Rien quand elle n'a ni l'un ni l'autre.
     */
    resultatsHandling(a) {
      if (!a || a.type !== 'handling') return '';
      const tournees = a.handling24h ? this.resultatTournees(a) : '';
      const plan = this.resultatPlanChauffeurs(a);
      return (tournees ? '<div class="at-sous-titre">Ses tournées</div>' + tournees : '')
        + (plan ? '<div class="at-sous-titre">Le plan de ses chauffeurs, calculé au plus juste</div>' + plan : '');
    }

    /* La plonge par vol : un tunnel lave un vol en tant de temps, compagnie par compagnie. */
    fichePlongeParVol(a, etatTunnels) {
      const retours = (this.a.vols ? this.a.vols() : []).filter(v => v.sens === 'RET');
      const cies = [...new Set(retours.map(v => v.cie))].sort();
      const nb = cie => retours.filter(v => v.cie === cie).length;
      const n = Array.isArray(a.tunnels) && a.tunnels.length ? etatTunnels.tournent.length : (a.personnes > 0 ? 1 : 0);
      return `
        <div class="at-sous-titre">Tunnels de lavage</div>
        ${a.tunnels.map((t, i) => `<div class="at-tunnel ${t.actif ? '' : 'arret'}${etatTunnels.sansPersonne.includes(t) ? ' sans-personne' : ''}">
          <label class="chk chk-mini"><input type="checkbox" data-at-champ="tunnel-actif" data-index="${i}" ${t.actif ? 'checked' : ''}>
            <span class="sr-only">${esc(t.nom)} en service</span></label>
          <input value="${esc(t.nom)}" data-at-champ="tunnel-nom" data-index="${i}" maxlength="80" aria-label="Nom du tunnel">
          <label class="at-seuil" title="Le tunnel ne tourne que si l’équipe a au moins ce nombre de personnes pour lui (servis dans l’ordre de la liste)">Minimum pour tourner
            <input type="number" min="0" max="99" value="${t.personnes}" data-at-champ="tunnel-personnes" data-index="${i}" aria-label="Personnes minimum pour que ${esc(t.nom)} tourne"><span>pers.</span></label>
          <label class="at-vitesse" title="Par rapport à un tunnel normal : 2 = lave deux fois plus vite. Les temps par compagnie sont ceux d’un tunnel normal.">×<input type="number" min="0.1" max="10" step="0.5"
            value="${String(t.vitesse || 1)}" data-at-champ="tunnel-vitesse" data-index="${i}" aria-label="Vitesse de ${esc(t.nom)} par rapport à un tunnel normal"></label>
          <span class="at-tunnel-unite">plus vite</span>
          <span class="at-tunnel-etat">${!t.actif ? 'à l’arrêt' : etatTunnels.sansPersonne.includes(t) ? 'à l’arrêt : pas assez de monde' : 'tourne'}</span>
          <button class="btn btn-sm" data-at-action="tunnel-retirer" data-index="${i}">Retirer</button>
        </div>`).join('')}
        ${this.notePlongeRelais(a)}
        <div class="at-actions-lot"><button class="btn btn-sm" data-at-action="tunnel-ajouter">+ Tunnel</button>
          <span class="mini-note at-tunnels-n"><b>${n}</b> tunnel${n > 1 ? 's' : ''} tourne${n > 1 ? 'nt' : ''} : autant de vols lavés en même temps.
            Un tunnel ne tourne que si l’équipe a son <b>minimum de personnes</b>, servi dans l’ordre de la liste
            (${esc(String(Math.max(0, +a.personnes || 0)))} dans l’équipe${etatTunnels.reste ? ', ' + etatTunnels.reste + ' sans tunnel' : ''}).</span></div>
        <div class="at-sous-titre">Temps pour laver un vol, par compagnie <span class="mini-note">dans un tunnel normal (×1) ; un tunnel ×2 le lave en deux fois moins de temps</span></div>
        ${this.tableCompagnies(a, cies, nb, 'min par vol et par tunnel')}
        <p class="mini-note at-lavage-note">La plonge lave les vols qui reviennent, dans l’ordre de leur retour (arrivée + le délai
          de la boucle du matériel). Chaque vol va au tunnel qui le rend propre le plus tôt — un tunnel plus rapide peut valoir la peine
          d’être attendu. Si la boucle du matériel est active, le matériel
          d’un vol redevient propre à sa sortie du tunnel.</p>`;
    }

    /* Les commandes qu'une vague a servies, d'après le dernier calcul. */
    servisParVague(atelierId, i) {
      const r = this.pageServices ? null : this.resultat; if (!r || !r.ok) return '';
      const a = this.state.ateliers.find(x => x.id === atelierId);
      const vs = a ? P.vaguesDe(a) : [];
      const l = (r.lots || []).find(x => x.dispo && x.atelier === atelierId && x.debut === vs[i]);
      const n = l ? l.classes.length : 0;
      return n ? 'sert ' + n + (n > 1 ? ' commandes' : ' commande') : 'ne sert aucune commande';
    }

    finLot(atelierId, index) {
      const r = this.pageServices ? null : this.resultat; if (!r || !r.ok) return '';
      const lots = (r.ateliers.find(a => a.id === atelierId) || {}).lots || [];
      const l = lots[index];
      if (!l) return '';
      if (l.impossible) return 'ne tourne pas';
      // L'heure de début et de fin du lot ; son attente se lit au planning (évolution 19 c).
      return P.hhmm(l.debut) + ' → ' + P.hhmm(l.fin);
    }

    /* ---- planning ---------------------------------------------------- */

    /**
     * Le planning des équipes (évolution 14 c, correction 18 b, planning-vue.js) : d'abord toute l'unité, une ligne par
     * service dans l'ordre du chemin (sa charge, un trait par lot) ; un clic déplie ses équipes ; un jour à la fois,
     * trois zooms, l'axe et les noms toujours visibles. Sous lui, le tableau des équipes. Le planning occupe la page :
     * ni titre ni résumé de la journée au-dessus (ils sont dans la Synthèse).
     */
    rendrePlanning(r) {
      const box = document.getElementById('at-planning'), V = root.OrlyPlanningVue;
      const services = this.a.services(), nomSvc = id => (services.find(s => s.id === id) || {}).nom || id;
      // Les indicateurs et les réponses de la journée : ceux que la page a déjà lus (sim.js), pour ce résultat.
      const journee = () => (typeof root.journeeLue === 'function' ? root.journeeLue() : null);
      // `programme` : le programme de vols en place (correction 23 a) — le jour de travail choisi ne vaut que pour lui.
      if (V) V.rendre(box, { resultat: r, args: this.args, nomService: nomSvc, journee, programme: this.a.programme ? this.a.programme() : undefined });
      this.rendreCharge(r);
    }

    /** La charge de la journée (évolutions 12 c et 14 c) : sous le planning, le tableau des équipes et le classeur (charge-vue.js). */
    rendreCharge(r) {
      const box = document.getElementById('at-charge'), V = root.OrlyChargeVue;
      if (!box || !V) return;
      const services = this.a.services(), nomService = id => (services.find(s => s.id === id) || {}).nom || id;
      V.rendre(box, { resultat: r && r.ok && r.lots.length ? r : null, args: this.args, nomService, ...(root.OrlyEchangesCharge ? { exporter: () => this.exporterCharge() } : {}) });
    }

    /** Le classeur de la charge de la journée (banc d'essai, évolution 12 d) : le même que `simuler-journee --xlsx` (echanges-charge.js),
     *  et la feuille « Réponses » (évolution 15 e). */
    async exporterCharge() {
      const EC = root.OrlyEchangesCharge, T = root.OrlyTableur, r = this.resultat;
      if (!EC || !T || !r || !r.ok) return;
      // Une journée sans date prend la date du calcul, à l'heure locale : la même dans le nom du fichier et dans le classeur.
      const le = new Date(), deux = n => String(n).padStart(2, '0'), services = this.a.services();
      const date = (this.a.jourVols ? this.a.jourVols() : null) || le.getFullYear() + '-' + deux(le.getMonth() + 1) + '-' + deux(le.getDate());
      const classeur = EC.journeeVersClasseur({ resultat: r, args: this.args }, { date: this.a.jourVols ? this.a.jourVols() : null,
        calculeLe: le, nomService: id => (services.find(s => s.id === id) || {}).nom || id, sauvegarde: 'l’unité enregistrée dans ce navigateur',
        vols: this.a.sourceVols ? this.a.sourceVols() : null });
      // La feuille « Réponses » à la fin (évolution 15 e, echanges-reponses.js) : les cinq réponses aux seuils gardés, et ce que
      // change le scénario quand deux essais sont retenus ; les autres feuilles, telles quelles.
      const ER = root.OrlyEchangesReponses, S = root.Sim, REP = root.OrlyReponses;
      const essais = S && S.essais ? S.essais() : null, rep = ER && S && S.reponses ? S.reponses() : null;
      const octets = T.ecrireClasseur(rep ? ER.avecReponses(classeur, rep, { date: this.a.jourVols ? this.a.jourVols() : null, calculeLe: le,
        comparaison: essais && REP ? REP.comparer(essais.A, essais.B) : null }) : classeur);
      // Compressé (correction 16 c), quand le navigateur le sait ; sinon tel quel.
      const Z = root.OrlyClasseurCompresse;
      T.telecharger('ory-charge-' + date + '.xlsx', Z ? await Z.compresser(octets) : octets);
    }

    /* ---- couverture par classe --------------------------------------- */

    /* ---- récap des cases ---------------------------------------------- */

    /*
     * Toutes les cases d'un coup d'œil, service par service : ce que chacune
     * traite, dans l'ordre, et son heure de départ (modifiable ici). Trois
     * déroulés : une tâche unique, des lignes à la suite, et plusieurs
     * commandes sur une même ligne, préparées ensemble.
     */
    /** Les cases Robot qui tournent sur la même ligne que `a` (elle comprise). */
    robotsDeLigne(a) {
      if (a.lignePropre) return [a];
      return this.state.ateliers.filter(x => x.type === 'robot' && x.service === a.service && !x.lignePropre);
    }

    /* La ligne robot (retour d'usage du 29/09) : une seule ligne physique,
     * partagée par l'équipe du matin et celle de l'après-midi. */
    blocLigne(a) {
      const autres = this.robotsDeLigne(a).filter(x => x !== a);
      const vue = ((this.resultat || {}).lots || []).filter(l => l.atelier === a.id && l.attenteLigne > 0);
      const attend = vue.reduce((n, l) => n + l.attenteLigne, 0);
      const arrets = a.arretsLigne || [];
      return `<div class="at-ligne-robot">
        <div class="at-sous-titre">La ligne robot</div>
        <p class="mini-note">${a.lignePropre ? 'Cette équipe a <b>sa propre machine</b> : elle tourne en même temps que les autres robots.'
          : autres.length ? `Une seule ligne, partagée avec ${autres.map(x => '« ' + esc(x.nom) + ' »').join(', ')} : un lot à la fois, quelle que soit l’équipe.`
          : 'Une seule ligne : une autre équipe Robot de ce service (l’équipe de l’après-midi…) la partagera.'}
          ${attend >= 1 ? ` <b>Attend la ligne</b> aujourd’hui : <button type="button" class="lien-discret" data-page="at-planning" title="Voir quand cette équipe attend la ligne, dans le planning des équipes">voir le planning →</button>` : ''}</p>
        <label class="chk chk-mini"><input type="checkbox" data-at-champ="ligne-propre" ${a.lignePropre ? 'checked' : ''}> Un second robot : sa propre ligne</label>
        ${arrets.map((x, i) => `<div class="at-pause">
          <span class="mini-note">Arrêt de la ligne</span>
          <input ${HEURE} value="${esc(x.de)}" data-at-champ="arret-ligne-de" data-index="${i}" aria-label="Début de l’arrêt ${i + 1} de la ligne">
          <input ${HEURE} value="${esc(x.a)}" data-at-champ="arret-ligne-a" data-index="${i}" aria-label="Fin de l’arrêt ${i + 1} de la ligne">
          <button class="btn btn-sm" data-at-action="arret-ligne-retirer" data-index="${i}">Retirer</button></div>`).join('')}
        <div class="at-actions-lot"><button class="btn btn-sm" data-at-action="arret-ligne-ajouter">+ Arrêt de la ligne</button>
          <span class="mini-note">chaque jour, pour toutes les équipes de la ligne (ex. 12:15–13:00)</span></div>
      </div>`;
    }

    /* Deux étapes fusionnées, à la chaîne (retour d'usage du 29/09) : « une
     * personne dresse un plat puis le passe, l'autre fait le montage
     * directement ». La case fait aussi l'étape d'avant pour SES commandes. */
    blocFusion(a) {
      const services = this.a.services(), nom = id => (services.find(s => s.id === id) || {}).nom || id;
      const ids = [...new Set(a.lots.flat())];
      // Les étapes juste avant celle-ci, sur les chemins de ses commandes.
      const routes = P.routesDesClasses(this.classes, this.state);
      const avant = new Set(a.fusion ? [a.fusion] : []);
      for (const id of ids) for (const s of ((routes.get(id) || {}).amonts || {})[a.service] || []) avant.add(s);
      if (!avant.size) return '';
      const f = a.fusion;
      let bilan = '';
      // Seules les commandes dont le flux passe par l'étape d'avant se font à la chaîne ;
      // les autres, cette case n'en fait que son étape.
      const enChaine = f ? ids.filter(id => PC.passePar(this.state, id, f)) : [], seules = f ? ids.filter(id => !enChaine.includes(id)) : [];
      if (f && ids.length) {
        const bareme = (this.a.reglages ? this.a.reglages() : {}).bareme;
        const cls = ids.map(id => this.classes.find(c => c.id === id)).filter(Boolean);
        const pm = cls.filter(c => enChaine.includes(c.id)).reduce((n, c) => n + P.travailClasse(f, c, bareme, this.state.spmlCabines), 0);
        const mm = cls.reduce((n, c) => n + P.travailDans(a, c, bareme, this.state.spmlCabines), 0);
        const n = a.personnes, d = P.dureeFusion(pm, mm, n);
        let k = 0;
        if (n > 1 && pm && mm) { let mieux = Infinity; for (let i = 1; i < n; i++) { const x = Math.max(pm / i, mm / (n - i)); if (x < mieux) { mieux = x; k = i; } } }
        const min = x => Math.round(x) + ' min';
        bilan = `<p class="mini-note at-fusion-bilan">${esc(nom(f))} ${min(pm)} + ${esc(nom(a.service))} ${min(mm)} de travail →
          <b>${Number.isFinite(d) ? min(d) : 'rien ne se fait sans personne'}</b>${n === 1 ? ' : seule, la personne fait les deux, l’un après l’autre'
            : k ? ` : ${k} au ${esc(nom(f))}, ${n - k} au ${esc(nom(a.service))} — le poste le plus lent donne le rythme` : ''}.</p>`;
        if (seules.length) bilan += `<p class="mini-note">D’un bloc pour ${esc(enChaine.map(c => PC.etiquette(c)).join(', ') || 'aucune')} ;
          ${esc(nom(a.service))} seul pour ${esc(seules.map(c => PC.etiquette(c)).join(', '))} (leur chemin ne passe pas par ${esc(nom(f))}).</p>`;
        const ailleurs = this.state.ateliers.filter(x => x.service === f && x.id !== a.id && (x.lots || []).some(l => l.some(c => enChaine.includes(c))));
        if (ailleurs.length) bilan += `<p class="mini-note at-alerte">Encore dans ${ailleurs.map(x => '« ' + esc(x.nom) + ' »').join(', ')} : ces commandes y sont faites à part.
          Rechoisissez « Oui, avec ${esc(nom(f))} » pour les en retirer.</p>`;
      }
      return `<div class="at-fusion">
        <label class="at-mode-dispo">Fait aussi l’étape d’avant ?<select data-at-champ="fusion" aria-label="Cette équipe fait-elle aussi l’étape d’avant, d’un bloc ?">
          <option value="" ${f ? '' : 'selected'}>Non — l’étape d’avant a sa propre équipe</option>
          ${[...avant].map(s => `<option value="${esc(s)}" ${s === f ? 'selected' : ''}>Oui, avec ${esc(nom(s))} : ${esc(nom(s))} + ${esc(nom(a.service))} dans cette équipe</option>`).join('')}</select></label>
        <span class="mini-note">Pour les commandes de cette équipe dont le chemin passe par cette étape (les autres : son étape seule) : une personne dresse et passe le plat, l’autre monte directement.
          Seule, une personne fait les deux ; à plusieurs, elles se répartissent entre les deux postes.</span>
        ${bilan}</div>`;
    }

    /* Une équipe qui ne travaille que certains jours (retour d'usage du 01/10) :
     * « s'il y a tant de vols Air France, une personne est consacrée au montage
     * AF ; sinon elle est rattachée à un autre atelier ». Une seule forme de
     * règle, qui se lit comme une phrase. Le moteur l'applique sur les vols du
     * jour (voir appliquerConditions). */
    equipesSinon(a) {
      return a ? this.state.ateliers.filter(x => x.id !== a.id && x.service === a.service && (x.type === 'manuel' || x.type === 'robot')) : [];
    }

    compagniesDuJour() {
      const n = new Map();
      for (const c of this.classes || []) n.set(c.cie, (n.get(c.cie) || 0) + (c.vols || []).length);
      return [...n].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(x => x[0]);
    }

    /** Ce que la règle donne aujourd'hui, en une ligne ; null sans règle. */
    etatCondition(a) {
      const k = a && a.condition; if (!k) return null;
      const compte = P.compteDuJour(this.classes, k.cie, k.mesure);
      const vue = ((this.resultat && this.resultat.conditions) || []).find(r => r.atelier === a.id);
      const nomDe = id => (this.state.ateliers.find(x => x.id === id) || {}).nom || '?';
      const qui = k.cie === '*' ? 'Toutes les compagnies ont' : k.cie + ' a';
      const unite = k.mesure === 'repas' ? 'repas' : compte > 1 ? 'vols' : 'vol';
      const remplie = compte >= k.seuil;
      let texte = `Aujourd’hui : ${esc(qui)} ${compte} ${unite} (au moins ${k.seuil}) → `;
      if (remplie) texte += '<b>elle travaille</b>.';
      else if (vue && vue.sansIssue) texte += '<b>elle travaille quand même</b> : aucune équipe de ce service ne travaille pour reprendre ses commandes.';
      else {
        const vers = vue && vue.vers ? vue.vers : k.sinon, renfort = k.absorbe ? null : vue ? vue.renforce : (k.renfort || k.sinon);
        texte += `<b>elle ne travaille pas</b> ; ses commandes vont à « ${esc(nomDe(vers))} »`
          + (k.absorbe ? ', qui absorbe la charge avec ses propres personnes'
            : a.personnes > 0 && renfort ? `, ${a.personnes > 1 ? 'ses ' + a.personnes + ' personnes' : 'sa personne'} renforce${a.personnes > 1 ? 'nt' : ''} « ${esc(nomDe(renfort))} »` : '') + '.';
      }
      return { remplie, compte, texte };
    }

    blocCondition(a) {
      if (!a || (a.type !== 'manuel' && a.type !== 'robot')) return '';
      const k = a.condition;
      // L'exemple cite la compagnie qui a le plus de vols ce jour-là (évolution 50 e), jamais un code écrit en dur.
      if (!k) return `<p class="at-cond-ajout"><button class="btn btn-sm" type="button" data-at-action="cond-ajouter"
        title="${esc(exempleCondition(this.compagniesDuJour()[0]))}">⚡ Ne travailler que certains jours (selon le nombre de vols)…</button></p>`;
      const cies = this.compagniesDuJour();
      if (k.cie !== '*' && !cies.includes(k.cie)) cies.push(k.cie);
      const autres = this.equipesSinon(a);
      const tous = this.state.ateliers.filter(x => x.id !== a.id && x.type !== 'handling');
      const opt = (v, lib, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(lib)}</option>`;
      const etat = this.etatCondition(a);
      return `<div class="at-cond${etat && !etat.remplie ? ' off' : ''}">
        <p class="at-cond-phrase"><span class="at-cond-eclair" aria-hidden="true">⚡</span> Cette équipe ne travaille que si
          <select data-at-champ="cond-cie" aria-label="Quelle compagnie">${opt('*', 'toutes les compagnies', k.cie === '*')}${cies.map(c => opt(c, c, c === k.cie)).join('')}</select>
          ${k.cie === '*' ? 'ont' : 'a'} au moins
          <input type="number" min="1" max="99999" value="${k.seuil}" data-at-champ="cond-seuil" aria-label="Combien au moins">
          <select data-at-champ="cond-mesure" aria-label="Vols ou repas">${opt('vols', 'vols', k.mesure !== 'repas')}${opt('repas', 'repas', k.mesure === 'repas')}</select>
          ce jour-là.</p>
        <p class="at-cond-phrase">Sinon, ses commandes passent à
          <select data-at-champ="cond-sinon" aria-label="Quelle équipe reprend ses commandes">${autres.map(x => opt(x.id, x.nom, x.id === k.sinon)).join('')}</select>,
          et ses personnes
          <select data-at-champ="cond-renfort" aria-label="Où vont ses personnes ces jours-là">${opt('-', 'ne viennent pas : elle absorbe la charge', !!k.absorbe)}${opt('', 'y vont aussi, en renfort', !k.absorbe && !k.renfort)}${tous.filter(x => x.id !== k.sinon).map(x => opt(x.id, 'vont en renfort à « ' + x.nom + ' »', x.id === k.renfort)).join('')}</select>.
          <button class="btn btn-sm at-cond-retirer" type="button" data-at-action="cond-retirer" title="Retirer la condition : l’équipe travaille tous les jours">Retirer</button></p>
        ${etat ? `<p class="at-cond-etat ${etat.remplie ? 'oui' : 'non'}">${etat.texte}</p>` : ''}
      </div>`;
    }

    exporterRecapCases() {
      const E = root.OrlyEchanges, T = root.OrlyTableur;
      T.telecharger('ory-cases-' + new Date().toISOString().slice(0, 10) + '.xlsx',
        T.ecrireClasseur(E.recapCasesVersClasseur(this.state, { services: this.a.services(), classes: this.classes, resultat: this.resultat })));
      this.rendre('Équipes exportées : modifiez-les dans Excel, puis « Importer ».');
    }

    async importerRecapCases(e) {
      const f = e.target.files[0]; if (!f) return;
      try {
        const E = root.OrlyEchanges, T = root.OrlyTableur;
        const r = E.classeurVersRecapCases(await T.lireFichier(f, 4 * 1024 * 1024), this.state, { services: this.a.services(), classes: this.classes });
        if (!r.changes.length) return this.rendre('Équipes lues : rien ne change.');
        const liste = r.changes.slice(0, 6).join(', ') + (r.changes.length > 6 ? '…' : '');
        const gardes = JOUENT().garderMasques(r.etat, this.state);
        this.changer(() => { this.state = valider(r.etat); }, 'Équipes importées : ' + r.changes.length + (r.changes.length > 1 ? ' équipes changées' : ' équipe changée') + ' (' + liste + ').' + direGardes(gardes));
      } catch (err) { this.rendre('Import refusé — ' + err.message); }
      finally { e.target.value = ''; }
    }

    /**
     * La barre de « Détails › Commandes » (prompt 45b b) : les deux vues, « Liste · Étapes », comme « Liste · Récap des
     * temps » dans « Commandes » ; « Trier par », pour la liste ; le lien vers « Commandes ».
     */
    rendreBarreRepas() {
      const box = document.getElementById('at-repas-barre'); if (!box) return;
      const vue = this.vueRepas === 'etapes' ? 'etapes' : 'liste', tri = (this.triRepas || {}).cle || 'marge';
      const vues = `<span class="co-vues at-repas-vues" role="group" aria-label="Vue de la page">${[['liste', 'Liste'], ['etapes', 'Étapes']].map(([v, t]) =>
        `<button type="button" class="btn btn-sm" data-at-action="repas-vue" data-vue="${v}" aria-pressed="${v === vue}">${t}</button>`).join('')}</span>`;
      // « Trier par » ne vaut que pour la liste : la feuille le cache sous « Étapes » (lisible.css).
      const trier = `<label class="at-trier">Trier par <select data-at-tri>${TRIS_REPAS.map(([cle, mot]) =>
        `<option value="${cle}"${cle === tri ? ' selected' : ''}>${esc(mot)}</option>`).join('')}</select></label>`;
      box.innerHTML = vues + trier + '<span class="at-barre-fin"></span>' + this.formAjout('commandes');
    }

    rendreClasses(r) {
      const box = document.getElementById('at-classes');
      // Le résultat, commande par commande : celles du calcul (une classe de la liste sans vol ne se calcule pas, 40.1 a).
      const classes = this.classesCalculees, retirees = this.retirees;
      const par = (r && r.parClasse) || {};
      const hote = this.a.hote(); if (hote) hote.dataset.repasVue = this.vueRepas === 'etapes' ? 'etapes' : 'liste';
      this.rendreBarreRepas();

      // Les commandes retirées du programme : la liste plate de « Chemins › Commandes retirées » (PROMPT 45d d ; avant,
      // une suite de pastilles « ↺ ») ; une rangée par commande, et son geste au bout, qui écrit ce qu'il écrivait.
      const exclues = retirees.length ? `<section class="at-retirees"><p class="mu-sous-titre">Retirées du programme</p><ul class="at-retirees-liste">${retirees.map(c =>
        `<li><span><span class="puce-classe" data-cab="${esc(c.cabine)}"></span>${esc(P.libelleClasse(c.id))}</span>
          <button type="button" class="btn btn-sm" data-at-action="classe-retablir" data-classe="${esc(c.id)}">La remettre au programme</button></li>`).join('')}</ul></section>` : '';

      if (!classes.length) {
        box.innerHTML = exclues +
          '<p class="mini-note">Aucune commande à préparer : ni dans le programme de vols, ni ajoutée ici.</p>';
        return;
      }

      // Pourquoi une commande n'est pas finie, en quelques mots (audit du 29/09) :
      // « pas finie » seul ne disait pas où regarder.
      const pourquoi = new Map();
      for (const an of (r && r.anomalies) || []) {
        if (an.code !== 'inacheve' && an.code !== 'poste' && an.code !== 'materiel') continue;
        const t = an.cause === 'materiel' ? '« ' + an.case + ' » manque de matériel propre'
          : an.cause === 'amont' ? 'attend ' + (an.attend || []).map(x => '« ' + x + ' »').join(', ')
          : an.cause === 'bloque' ? '« ' + an.case + ' » reste bloquée' + (an.bloquePar ? ' sur ' + an.bloquePar : '')
          : 'le poste de « ' + an.case + ' » finit avant';
        for (const id of an.classes || []) if (!pourquoi.has(id)) pourquoi.set(id, t);
      }
      // Évolution 14 (d) : la marge (prête avant − prête à) et sa barre ; triée par défaut de la plus petite à la plus
      // grande (resultats-vue.js). Prompt 45b (b) : le tri se choisit dans « Trier par » ; l'en-tête trié le dit.
      const RV = root.OrlyResultatsVue, tri = this.triRepas || { cle: 'marge', sens: 1 };
      const marges = RV ? classes.map(c => RV.marge(par[c.id])).filter(m => m != null) : [];
      const maxMarge = Math.max(1, ...marges.map(Math.abs));
      const rangees = RV ? RV.trier(classes, par, tri.cle, tri.sens) : classes;
      const entete = (mot, cle) => `<th scope="col"${cle ? ` aria-sort="${tri.cle === cle ? 'ascending' : 'none'}"` : ''}>${esc(mot)}</th>`;
      // Évolution 15 (c) : les exceptions d'abord (pas d'équipe, pas finie, en retard d'au moins le seuil) ; en tête, les
      // comptes, les mêmes mots que la Synthèse. Prompt 45b (b) : les commandes à l'heure suivent, sans rien à déplier.
      const S = root.Sim && root.Sim.seuils ? root.Sim.seuils.lire().seuils : null, seuilRetard = S ? S.retard : 1;
      const exception = c => { const v = par[c.id] || {}; return !!v.absente || v.fin == null || (!v.aHeure && v.retard >= seuilRetard - 1e-9); };
      const enTete = rangees.filter(exception), aLHeure = rangees.filter(c => !exception(c)), presque = aLHeure.filter(c => (par[c.id] || {}).aHeure === false).length;
      const comptes = root.OrlyReponses && root.OrlySyntheseVue && r && r.ok ? root.OrlySyntheseVue.listeDesComptes(root.OrlyReponses.comptes(r), 'commandes') : '';
      const groupe = aLHeure.length && enTete.length ? `<tr class="at-groupe"><td colspan="7">${aLHeure.length} commande${aLHeure.length > 1 ? 's' : ''} à l’heure${presque
        ? ', dont ' + presque + ' de moins de ' + esc(P.dureeLisible(seuilRetard)) + ' en retard' : ''}</td></tr>` : '';
      box.innerHTML = exclues + comptes + `<table class="at-table at-commandes"><thead><tr>
        ${entete('Commande', 'nom')}${entete('Passagers')}${entete('Vols')}
        ${entete('Prête avant', 'avant')}${entete('Prête à', 'a')}${entete('Marge', 'marge')}${entete('Où elle en est')}
        </tr></thead><tbody>` + (enTete.length ? '' : '<tr class="at-sans-exception"><td colspan="7">Aucune commande en retard, jamais finie ou sans équipe.</td></tr>') +
        [...enTete, null, ...aLHeure].map(c => {
          if (c === null) return groupe;
          const v = par[c.id] || {};
          const etat = v.absente ? '<span class="at-etat neutre">pas encore d’équipe</span>'
            : v.fin == null ? '<span class="at-etat neutre">jamais finie</span>' + (pourquoi.has(c.id) ? '<small class="at-pourquoi">' + esc(pourquoi.get(c.id)) + '</small>' : '')
            : v.aHeure ? '<span class="at-etat ok">à l’heure</span>'
            : '<span class="at-etat retard">+' + esc(P.dureeLisible(v.retard)) + '</span>';
          // Une classe déclarée que l'import ne porte pas n'a ni volume ni
          // échéance : afficher zéro et une heure ferait croire à une donnée.
          const horsImport = c.origine === 'ajoutee' && !c.vols.length;
          const source = c.origine === 'ajoutee'
            ? '<span class="at-source">' + (horsImport ? 'pas dans les vols' : 'ajoutée') + '</span>' : '';
          const m = RV ? RV.marge(v) : null, bm = RV ? RV.barreMarge(m, maxMarge) : null;
          const cellMarge = bm ? `<td class="at-marge" data-marge="${m}"><span class="at-marge-val">${esc(RV.ecrireMarge(m))}</span>`
            + `<span class="at-marge-barre ${bm.signe}" aria-hidden="true"><i style="width:${bm.largeur}%"></i></span></td>` : '<td class="at-marge vide">—</td>';
          return `<tr><th scope="row" data-classe="${esc(c.id)}">${this.lienFiche(c.id)} ${source}</th>
            <td>${horsImport ? '—' : c.pax}</td><td>${horsImport ? '—' : c.vols.length}</td>
            <td>${horsImport ? '—' : P.hhmm(c.echeance)}</td><td>${v.fin == null ? '—' : P.hhmm(v.fin)}</td>${cellMarge}<td>${etat}</td></tr>`;
        }).join('') + '</tbody></table>';
      // Évolution 23 (g) : le tableau des commandes défile dans son cadre, en-tête figé ; la page, elle, ne défile pas.
      const tableau = box.querySelector(':scope>table.at-commandes');
      if (tableau) { const cadre = document.createElement('div'); cadre.className = 'at-cadre page-zone'; tableau.before(cadre); cadre.appendChild(tableau); }
    }

    /**
     * Le nom d'une commande, lien vers sa fiche dans « Commandes » (prompt 45b b, règle 3 de la charte) : la pastille de
     * sa compagnie et l'étiquette de sa classe, comme le titre de la fiche (pastilles.js).
     */
    lienFiche(id) {
      const lib = P.libelleClasse(id), i = String(id).lastIndexOf('/');
      if (i < 0) return `<a href="#" class="cf-lien at-vers-fiche" data-at-fiche="${esc(id)}" title="Ouvrir sa fiche : Commandes">${esc(lib)}</a>`;
      // Le même texte qu'avant (« NORD · Business ») : le point, le trait de pastilles.js entre la pastille et l'étiquette.
      return `<a href="#" class="cf-lien at-vers-fiche" data-at-fiche="${esc(id)}" title="Ouvrir la fiche de ${esc(lib)} : Commandes">`
        + `<span class="co-nom">${esc(lib.slice(0, i))}</span><span class="pa-lien"> · </span><span class="co-classe">${esc(lib.slice(i + 3))}</span></a>`;
    }
  }

  const api = { CentreAteliers, valider, vide, CLE, phraseDuHandling, MISES_A_NIVEAU };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyAteliers = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
