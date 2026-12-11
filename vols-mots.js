/* ==========================================================================
 *  LES FICHIERS DE VOLS PARLENT LE MÉTIER (version 1, évolution 43 a)
 *
 *  Le programme des vols s'écrit avec les mots du métier (« Vol »,
 *  « Départ ou retour » et ses valeurs « départ », « retour », « Heure de
 *  départ », « Business »…) et se relit encore avec les anciens (vol_id,
 *  sens, DEP, RET, heure_std, nb_BC…), sans avertissement : la casse, les
 *  accents et les espaces en trop ne comptent pas. Même mécanisme que
 *  l'évolution 19 (a) (classeurs-anciens.js) : la lecture de ui-model.js et
 *  d'echanges.js, communs avec la version 2, ne change pas. Ce module ramène
 *  la ligne d'en-tête et les valeurs « départ », « retour » aux mots du
 *  calcul avant elle, et récrit les en-têtes du classeur après son écriture.
 *  Un refus nomme la colonne telle qu'elle est dans le fichier, entre
 *  guillemets ; une colonne qui manque, par son mot du métier.
 *
 *  `installer()` enveloppe parseFlights, parseFlightRows (ui-model.js),
 *  classeurVersVols et volsVersClasseur (echanges.js) : la page à son
 *  chargement, les outils par outils/simuler-journee.cjs. moteur/journee.js,
 *  qui lit les vols pour la page et pour les outils, ne change pas.
 * ==========================================================================*/
(function (root) {
  'use strict';
  const enNode = typeof module !== 'undefined' && module.exports;
  const UI = () => (enNode ? require('./ui-model.js') : root.OrlyUI);
  const E = () => (enNode ? require('./echanges.js') : root.OrlyEchanges);
  const T = () => (enNode ? require('./tableur.js') : root.OrlyTableur);

  /**
   * Les colonnes du programme : [la clé que lit le calcul (ui-model.js, en minuscules), l'en-tête écrit avant, le mot du
   * métier]. heure_eta garde son nom : décision du chef de projet du 11/12 (son mot viendra plus tard).
   */
  const COLONNES = Object.freeze([
    ['date', 'date', 'Date'], ['vol_id', 'vol_id', 'Vol'], ['compagnie', 'compagnie', 'Compagnie'],
    ['type_avion', 'type_avion', 'Avion'], ['sens', 'sens', 'Départ ou retour'],
    ['heure_std', 'heure_std', 'Heure de départ'], ['heure_sta', 'heure_sta', 'Heure d’arrivée'], ['heure_eta', 'heure_eta', 'heure_eta'],
    ['nb_bc', 'nb_BC', 'Business'], ['nb_pc', 'nb_PC', 'Premium'], ['nb_yc', 'nb_YC', 'Économie'],
    ['nb_crew', 'nb_CREW', 'Équipage'], ['nb_spml', 'nb_SPML', 'Repas spéciaux'],
    ['nb_spml_bc', 'nb_SPML_BC', 'Repas spéciaux Business'], ['nb_spml_pc', 'nb_SPML_PC', 'Repas spéciaux Premium'],
    ['nb_spml_yc', 'nb_SPML_YC', 'Repas spéciaux Économie']
  ].map(c => Object.freeze(c)));
  /** Les valeurs de « Départ ou retour » : le mot du métier → la valeur du calcul. */
  const SENS = Object.freeze({ DEP: 'départ', RET: 'retour' });

  /** Un en-tête ou une valeur, comme la relecture les compare : sans accent ni casse, les espaces réunis, ’ comme '. */
  const cle = v => String(v ?? '').replace(/^﻿/, '').trim().replace(/^"(.*)"$/, '$1')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’‘`´]/g, '\'').replace(/\s+/g, ' ').trim();
  /** Un en-tête lu → la clé du calcul : l'ancien mot comme le nouveau. */
  const LUES = new Map(COLONNES.flatMap(([k, avant, metier]) => [[cle(avant), k], [cle(metier), k]]));
  /** Une valeur de « Départ ou retour » lue → DEP ou RET. */
  const VALEURS = new Map([['depart', 'DEP'], ['dep', 'DEP'], ['retour', 'RET'], ['ret', 'RET']]);
  /** L'en-tête écrit avant → le mot du métier, pour l'écriture. */
  const ECRITS = new Map(COLONNES.map(([, avant, metier]) => [avant, metier]));
  /** La clé du calcul → le mot du métier. */
  const METIER = Object.freeze(Object.fromEntries(COLONNES.map(([k, , metier]) => [k, metier])));

  /** Les en-têtes du modèle CSV et du CSV daté, dans leur ordre. */
  const ENTETES_MODELE = Object.freeze(['vol_id', 'compagnie', 'type_avion', 'sens', 'heure_std', 'heure_sta', 'nb_bc', 'nb_pc', 'nb_yc', 'nb_crew', 'nb_spml'].map(k => METIER[k]));
  const ENTETES_DATES = Object.freeze([METIER.date, ...ENTETES_MODELE]);

  const vide = v => v === null || v === undefined || String(v).trim() === '';

  /* ---- la relecture : les mots du métier → ceux du calcul -------------------------------- */

  /**
   * Les lignes d'une table de vols (un CSV découpé, une feuille), sa ligne d'en-tête et ses valeurs « départ », « retour »
   * ramenées aux mots du calcul. Les autres cases ne changent pas ; une ligne garde son numéro (`ligne`). Rend aussi
   * `noms` : la clé du calcul → l'en-tête tel qu'il est écrit dans le fichier, pour les refus.
   */
  function versLeCalcul(lignes) {
    const src = Array.isArray(lignes) ? lignes : [], noms = {};
    const i0 = src.findIndex(r => (r || []).some(v => !vide(v)));
    if (i0 < 0) return { lignes: src, noms };
    let iSens = -1;
    const tete = src[i0].map((v, i) => {
      const k = vide(v) ? undefined : LUES.get(cle(v));
      if (!k) return v;
      if (!(k in noms)) noms[k] = String(v).trim();
      if (k === 'sens') iSens = i;
      return k;
    });
    tete.ligne = src[i0].ligne;
    const out = src.map((r, i) => {
      if (i === i0) return tete;
      if (i < i0 || iSens < 0 || !Array.isArray(r) || typeof r[iSens] !== 'string') return r;
      const s = VALEURS.get(cle(r[iSens]));
      if (!s || s === r[iSens]) return r;
      const c = r.slice(); c.ligne = r.ligne; c[iSens] = s;
      return c;
    });
    return { lignes: out, noms };
  }

  /** Les feuilles d'un classeur de vols, celles que la lecture lit (« Départs » et « Retours », sinon « Vols » ou la
   *  première) ramenées aux mots du calcul ; les autres telles quelles. */
  function classeurVersLeCalcul(feuilles) {
    const fs = Array.isArray(feuilles) ? feuilles : [], noms = {};
    const dep = T().feuille(fs, 'Départs', 'Departs'), ret = T().feuille(fs, 'Retours');
    const lues = dep || ret ? [dep, ret].filter(Boolean) : [T().feuille(fs, 'Vols') || fs[0]].filter(Boolean);
    const out = fs.map(f => {
      if (!lues.includes(f)) return f;
      const t = versLeCalcul(f.lignes);
      for (const [k, n] of Object.entries(t.noms)) if (!(k in noms)) noms[k] = n;
      return { ...f, lignes: t.lignes };
    });
    return { feuilles: out, noms };
  }

  /**
   * Un refus de la lecture, dit avec les mots du métier : une colonne lue se nomme telle qu'elle est dans le fichier, entre
   * guillemets ; une colonne qui manque, par son mot ; DEP et RET deviennent « départ » et « retour ».
   */
  function messageDuMetier(message, noms) {
    const g = s => '« ' + s + ' »';
    const nom = k => g((noms && noms[k]) || METIER[k] || k), neuf = k => g(METIER[k] || k);
    return String(message ?? '').split('\n').map(l => l
      .replace(/Colonnes manquantes : ([^.]+)\. /, (_, liste) => 'Colonnes manquantes : ' + liste.split(', ').map(neuf).join(', ') + '. ')
      .replace(/\bvol_id et compagnie obligatoires/, () => nom('vol_id') + ' et ' + nom('compagnie') + ' obligatoires')
      .replace(/\bsens attendu : DEP ou RET/, () => nom('sens') + ' attendu : départ ou retour')
      .replace(/\b(heure_(?:std|sta|eta)) : horaire/, (_, k) => nom(k) + ' : horaire')
      .replace(/\b(nb_(?:bc|pc|yc|crew|spml(?:_bc|_pc|_yc)?)) : entier/, (_, k) => nom(k) + ' : entier')
      .replace(/\bdoublon (.+) \((DEP|RET)(, [^)]*)?\)$/, (_, id, s, d) => 'doublon ' + id + ' (' + SENS[s] + (d || '') + ')')
      .replace(/colonne « (heure_st[da]) » manquante/, (_, k) => 'colonne ' + neuf(k) + ' manquante')).join('\n');
  }

  /**
   * Le découpage d'un CSV de ui-model.js (`csvRows`, qu'il n'exporte pas), à l'identique : le séparateur qui domine la
   * première ligne, les guillemets, et le numéro physique de chaque ligne gardée (`ligne`).
   */
  function lignesDuCsv(texte) {
    const text = String(texte).replace(/^﻿/, '');
    const first = text.split(/\r?\n/)[0];
    const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], cell = '', quoted = false, closed = false, ligne = 1;
    const garder = () => { if (row.some(Boolean)) { row.ligne = ligne; rows.push(row); } row = []; ligne++; };
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') { quoted = false; closed = true; } else { if (c === '\n' || (c === '\r' && text[i + 1] !== '\n')) ligne++; cell += c; }
      } else if (c === '"') {
        if (cell.trim() || closed) throw new Error('Guillemets CSV mal placés.');
        cell = ''; quoted = true;
      } else if (c === sep || c === '\n' || c === '\r') {
        row.push(cell.trim()); cell = ''; closed = false;
        if (c !== sep) { if (c === '\r' && text[i + 1] === '\n') i++; garder(); }
      } else { if (closed && c.trim()) throw new Error('Texte après un champ CSV entre guillemets.'); cell += c; }
    }
    if (quoted) throw new Error('Champ CSV entre guillemets non fermé.');
    row.push(cell.trim()); garder();
    return rows;
  }

  /* ---- les lectures enveloppées ----------------------------------------------------------- */

  const ENVELOPPE = '__orlyVolsMots';
  /** La fonction d'origine d'une fonction enveloppée (elle-même sinon). */
  const originale = f => (f && f[ENVELOPPE]) || f;
  /** Dans une lecture déjà traduite (classeurVersVols appelle parseFlightRows) : rien à retraduire. */
  let dedans = 0;
  function avecLesMots(lire, noms) {
    dedans++;
    try { return lire(); } catch (e) { throw new Error(messageDuMetier(e && e.message, noms)); } finally { dedans--; }
  }

  /** parseFlightRows de ui-model.js, aux mots du métier comme aux anciens. */
  function parseFlightRows(lignes, options) {
    const lire = originale(UI().parseFlightRows);
    if (dedans) return lire(lignes, options);
    const t = versLeCalcul(lignes);
    return avecLesMots(() => lire(t.lignes, options), t.noms);
  }
  /** parseFlights de ui-model.js (un CSV), aux mots du métier comme aux anciens. */
  function parseFlights(texte, options) {
    if (dedans) return originale(UI().parseFlights)(texte, options);
    return parseFlightRows(lignesDuCsv(texte), options);
  }
  /** classeurVersVols d'echanges.js, aux mots du métier comme aux anciens. */
  function classeurVersVols(feuilles, options) {
    const lire = originale(E().classeurVersVols);
    if (dedans) return lire(feuilles, options);
    const t = classeurVersLeCalcul(feuilles);
    return avecLesMots(() => lire(t.feuilles, options), t.noms);
  }

  /* ---- l'écriture : les mots du métier ------------------------------------------------------ */

  /** L'explication du classeur des vols : les mots du métier, et que les anciens se lisent encore. */
  function lisezMoi(o) {
    const lignes = [
      'Feuille « Départs » : un vol qui part, avec son heure de départ (« Heure de départ ») et ses repas par classe.',
      ...(o.eta ? ['   heure_eta (facultative) : l’arrivée estimée de son avion ; plus tard que l’heure de départ sur l’horloge, c’est la veille.'] : []),
      'Feuille « Retours » : un vol qui revient, avec son heure d’arrivée (« Heure d’arrivée »). Il ramène du matériel à laver.',
      ...(o.datee ? ['Colonne « Date » (programme daté) : le jour du vol, celui de son heure de départ pour un départ, de son heure d’arrivée',
        '   pour un retour ; AAAA-MM-JJ, JJ/MM/AAAA ou une date Excel. Remplie, chaque vol a la sienne ; sans elle, une seule journée.'] : []),
      'Heures en HH:MM. Quantités entières : Business, Premium, Économie ; Équipage et Repas spéciaux sont facultatifs.',
      ...(o.cabines ? ['   Repas spéciaux Business, Repas spéciaux Premium, Repas spéciaux Économie (facultatives) : les repas spéciaux de chaque',
        '   cabine ; Repas spéciaux vide vaut leur somme.'] : []),
      'Chaque départ crée ou nourrit une commande, une compagnie et une classe (ZX/BC, ZX/YC…) : c’est ce que l’unité fabrique.',
      'Une seule feuille avec une colonne « Départ ou retour » (valeurs « départ » et « retour ») est aussi acceptée : c’est le format CSV.',
      'Les anciens en-têtes se lisent encore : vol_id, compagnie, type_avion, sens (DEP ou RET), heure_std, heure_sta,',
      '   nb_BC, nb_PC, nb_YC, nb_CREW, nb_SPML ; la casse, les accents et les espaces en trop ne comptent pas.',
      'L’import REMPLACE le programme entier. Une erreur, et rien n’est importé.'
    ];
    return { nom: 'Lisez-moi', lignes: [['Programme de vols — départs et retours'], ...lignes.map(l => [l])], largeurs: [110] };
  }

  /** Le classeur des vols écrit par echanges.js, ses en-têtes aux mots du métier et son « Lisez-moi » avec eux. */
  function classeurDuMetier(feuilles) {
    const fs = Array.isArray(feuilles) ? feuilles : [];
    const dep = fs.find(f => f && f.nom === 'Départs'), tete = (dep && dep.lignes && dep.lignes[0]) || [];
    const o = { eta: tete.includes('heure_eta'), datee: tete.includes('date'), cabines: tete.includes('nb_SPML_BC') };
    return fs.map(f => {
      if (!f) return f;
      if (f.nom === 'Lisez-moi') return lisezMoi(o);
      if (f.nom !== 'Départs' && f.nom !== 'Retours') return f;
      const [h, ...reste] = f.lignes || [];
      return { ...f, lignes: [(h || []).map(x => ECRITS.get(x) || x), ...reste] };
    });
  }
  /** volsVersClasseur d'echanges.js, aux mots du métier. */
  function volsVersClasseur(vols) { return classeurDuMetier(originale(E().volsVersClasseur)(vols)); }

  /** Une case d'un CSV écrit (comme moteur/import-flights.js l'écrit). */
  const caseCsv = v => { const s = String(v ?? ''); return /[",\r\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  /**
   * Un programme en CSV écrit aux anciens mots (moteur/import-flights.js, `versCsv`) → le même aux mots du métier : la
   * ligne d'en-tête, et « départ », « retour ». Les autres cases ne changent pas.
   */
  function csvDuMetier(texte) {
    const lignes = lignesDuCsv(texte);
    if (!lignes.length) return String(texte);
    const iSens = lignes[0].findIndex(h => LUES.get(cle(h)) === 'sens');
    const tete = lignes[0].map(h => { const k = LUES.get(cle(h)); return k ? METIER[k] : h; });
    const corps = lignes.slice(1).map(l => l.map((c, i) => (i === iSens && SENS[c] ? SENS[c] : c)));
    return [tete, ...corps].map(l => l.map(caseCsv).join(',')).join('\n') + '\n';
  }

  /** Le modèle CSV (une journée) ou le CSV daté : deux vols fictifs par jour, aux mots du métier. Il commence par la marque
   *  d'ordre des octets, pour qu'Excel lise ses accents. */
  function modeleCsv(date) {
    const jours = date ? [['2026-11-02', 100, 3], ['2026-11-03', 90, 2]] : [[null, 100, 3]];
    const ligne = (j, cellules) => (date ? [j] : []).concat(cellules).join(',');
    const lignes = [(date ? ENTETES_DATES : ENTETES_MODELE).join(',')];
    for (const [j, yc, spml] of jours) {
      lignes.push(ligne(j, ['DEMO001', 'DEMO', 'A320', SENS.DEP, '12:00', '', 0, 0, yc, 4, spml]));
      lignes.push(ligne(j, ['DEMO-RET001', 'DEMO', 'A320', SENS.RET, '', '08:00', 0, 0, 100, 4, 0]));
    }
    return '﻿' + lignes.join('\n') + '\n';
  }

  /**
   * Le texte d'un fichier CSV : en UTF-8, sinon (un caractère illisible) en Windows-1252, ce qu'Excel écrit d'un « CSV
   * (séparateur : point-virgule) ». Les mots du métier ont des accents (« Départ ou retour », « Économie ») : lus en UTF-8,
   * ils seraient perdus. La page fait de même avec FileReader (sim.js, `lireTexteDuFichier`).
   */
  async function lireTexte(fichier) {
    const octets = new Uint8Array(await fichier.arrayBuffer()), texte = new TextDecoder('utf-8').decode(octets);
    return texte.includes('\uFFFD') ? new TextDecoder('windows-1252').decode(octets) : texte;
  }

  /** Enveloppe une fonction d'un module commun ; sans effet si elle l'est déjà. */
  function envelopper(objet, nom, f) {
    if (!objet || typeof objet[nom] !== 'function' || objet[nom][ENVELOPPE]) return;
    const avant = objet[nom];
    const g = function () { return f.apply(this, arguments); };
    g[ENVELOPPE] = avant;
    objet[nom] = g;
  }
  /** Les lectures et l'écriture des vols, aux mots du métier : ui-model.js et echanges.js, tels que la page ou l'outil les tient. */
  function installer() {
    envelopper(UI(), 'parseFlights', parseFlights);
    envelopper(UI(), 'parseFlightRows', parseFlightRows);
    envelopper(E(), 'classeurVersVols', classeurVersVols);
    envelopper(E(), 'volsVersClasseur', volsVersClasseur);
  }

  const api = { COLONNES, METIER, SENS, ENTETES_MODELE, ENTETES_DATES, cle, versLeCalcul, classeurVersLeCalcul, messageDuMetier,
    lignesDuCsv, parseFlights, parseFlightRows, classeurVersVols, classeurDuMetier, volsVersClasseur, csvDuMetier, modeleCsv,
    lireTexte, installer };
  if (enNode) module.exports = api;
  else { root.OrlyVolsMots = api; installer(); }
})(typeof globalThis !== 'undefined' ? globalThis : this);
