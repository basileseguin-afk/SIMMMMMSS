/* ==========================================================================
 *  LA CHAÎNE MANUELLE (évolution 42, décision du 2026-12-10)
 *  ------------------------------------------------------------------------
 *  Un tapis, des personnes placées le long, qui posent chacune leurs
 *  articles. Pour le calcul, une équipe qui prépare (`type: 'manuel'`),
 *  marquée `tapis: true`, avec les deux bornes du robot : son minimum pour
 *  tourner (`personnesMin`, saisi, sans défaut) et ses postes de travail
 *  (`personnesMax`, facultatifs). Les modules communs avec la version 2
 *  (parcours.js, echanges.js…) la lisent comme une équipe qui prépare.
 *
 *  Ce module, propre à la version 1, dit son genre — « Chaîne manuelle » ;
 *  la marque ne se montre jamais telle quelle — et la fait passer par le
 *  classeur des équipes, que le module commun écrit et relit sans elle :
 *    — à l'export, sa ligne de la feuille « Équipes » dit « chaîne
 *      manuelle », et son minimum pour tourner va dans la colonne du
 *      minimum du robot, « Effectif mini robot » (ses postes de travail ont
 *      déjà leur colonne) ;
 *    — à l'import, une ligne « chaîne manuelle » passe au module commun
 *      comme une équipe qui prépare (« manuel »), puis l'équipe relue
 *      reprend la marque et le minimum de sa ligne.
 *  Exporté puis relu, le classeur rend la même équipe. Sans chaîne, le
 *  classeur est celui d'avant, octet pour octet.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const T = () => (enNode ? require('./tableur.js') : root.OrlyTableur);

  /** Son genre, tel qu'il s'écrit à l'écran (et la valeur du choix de la fiche, qui ne se lit pas). */
  const GENRE = 'Chaîne manuelle';
  const CHOIX = 'chaine-manuelle';
  /** Son genre dans la colonne « Type » du classeur. */
  const TYPE_CLASSEUR = 'chaîne manuelle';
  const CLE_TYPE = 'chaine_manuelle';
  /** Les colonnes du classeur que la chaîne lit et écrit (clés d'en-tête normalisées). */
  const COL = { type: 'type', min: 'effectif_mini_robot', id: 'identifiant' };
  const LIGNE_TYPES = '   Type : manuel, robot, plonge ou mise à disposition.';
  const LIGNE_CHAINE = '   Chaîne manuelle : une équipe qui prépare, avec son minimum pour tourner (colonne « Effectif mini robot ») et ses postes de travail.';

  /** Une chaîne manuelle : une équipe qui prépare, marquée. */
  const estChaine = a => !!a && (a.type === 'manuel' || !a.type) && a.tapis === true;
  /** Son minimum pour tourner, tel qu'il est saisi ; null tant qu'il manque. */
  const minimum = a => (estChaine(a) && Number.isInteger(a.personnesMin) ? a.personnesMin : null);

  const copieDesLignes = f => ({ ...f, lignes: (f.lignes || []).map(l => (Array.isArray(l) ? l.slice() : l)) });
  const colonne = (entete, cle) => (entete || []).findIndex(h => T().cleEntete(h) === cle);

  /**
   * Le classeur des équipes, ses chaînes dites : la feuille « Équipes » écrit « chaîne manuelle » dans la colonne
   * « Type » de chaque chaîne, et son minimum pour tourner dans « Effectif mini robot » ; le Lisez-moi dit ce genre.
   * `feuilles` : ce que rend `OrlyEchanges.ateliersVersClasseur` ; `ateliers` : les équipes qu'il a écrites. Sans
   * chaîne, `feuilles` tel quel.
   */
  function classeurAvecChaines(feuilles, ateliers) {
    const chaines = new Map((ateliers || []).filter(estChaine).map(a => [a.id, a]));
    if (!chaines.size) return feuilles;
    return (feuilles || []).map(f => {
      if (T().cleEntete(f.nom) === 'lisez_moi') {
        const i = (f.lignes || []).findIndex(l => Array.isArray(l) && l[0] === LIGNE_TYPES);
        if (i < 0) return f;
        const g = copieDesLignes(f);
        g.lignes.splice(i + 1, 0, [LIGNE_CHAINE]);
        return g;
      }
      if (T().cleEntete(f.nom) !== 'equipes') return f;
      const g = copieDesLignes(f), tete = g.lignes[0] || [];
      const cType = colonne(tete, COL.type), cMin = colonne(tete, COL.min), cId = colonne(tete, COL.id);
      if (cType < 0 || cMin < 0 || cId < 0) throw new Error('Feuille « Équipes » : ses colonnes « Type », « Effectif mini robot » et « Identifiant » sont attendues.');
      for (const l of g.lignes.slice(1)) {
        const a = Array.isArray(l) ? chaines.get(String(l[cId] ?? '')) : null;
        if (!a) continue;
        l[cType] = TYPE_CLASSEUR;
        l[cMin] = minimum(a);
      }
      return g;
    });
  }

  /**
   * Avant l'import : les lignes « chaîne manuelle » de la feuille « Équipes » passent au module commun comme des
   * équipes qui préparent (« manuel »), sans rien dans « Effectif mini robot », qu'il ne lit pas pour elles. Rend
   * `{ feuilles, chaines }` : les feuilles à lui donner (une copie ; sans chaîne, celles reçues), et, pour chaque chaîne,
   * son rang parmi les équipes de la feuille (le module commun les relit dans cet ordre, une équipe par ligne) et son
   * minimum (null : à saisir). Un minimum qui n'est pas un nombre entier de personnes refuse le classeur.
   */
  function lireChaines(feuilles) {
    const i = (feuilles || []).findIndex(f => T().cleEntete(f.nom) === 'equipes');
    if (i < 0) return { feuilles, chaines: [] };
    const objets = T().enObjets(feuilles[i].lignes).objets;
    const chaines = [];
    objets.forEach((o, rang) => {
      if (T().cleEntete(o[COL.type]) !== CLE_TYPE) return;
      const brut = o[COL.min], vide = brut === null || brut === undefined || String(brut).trim() === '';
      const n = vide ? null : Number(String(brut).trim().replace(',', '.'));
      if (!vide && !(Number.isInteger(n) && n >= 0 && n <= 999))
        throw new Error('Équipes, ligne ' + o._ligne + ' : le minimum pour tourner d’une chaîne manuelle (« Effectif mini robot ») est un nombre entier de personnes, ou vide (à saisir), pas « ' + brut + ' ».');
      chaines.push({ rang, ligne: o._ligne, min: n });
    });
    if (!chaines.length) return { feuilles, chaines };
    const f = copieDesLignes(feuilles[i]), tete = f.lignes.find(l => Array.isArray(l) && l.some(v => v !== null && v !== '')) || [];
    const cType = colonne(tete, COL.type), cMin = colonne(tete, COL.min);
    const lignes = new Set(chaines.map(c => c.ligne));
    f.lignes.forEach((l, k) => {
      if (!lignes.has(k + 1) || !Array.isArray(l)) return;
      l[cType] = 'manuel';
      if (cMin >= 0) l[cMin] = null;
    });
    return { feuilles: feuilles.map((x, k) => (k === i ? f : x)), chaines };
  }

  /**
   * Après l'import : chaque équipe relue d'une ligne « chaîne manuelle » reprend la marque et son minimum. `ateliers` :
   * les équipes que le module commun a relues (`etat.ateliers`), une par ligne de la feuille, dans son ordre. Les change.
   */
  function poserChaines(ateliers, lu) {
    const chaines = (lu && lu.chaines) || [];
    for (const c of chaines) {
      const a = ateliers[c.rang];
      if (!a || a.type !== 'manuel') throw new Error('Équipes, ligne ' + c.ligne + ' : la chaîne manuelle n’a pas été relue comme une équipe qui prépare.');
      a.tapis = true;
      if (c.min === null) delete a.personnesMin; else a.personnesMin = c.min;
    }
    return ateliers;
  }

  const api = { GENRE, CHOIX, TYPE_CLASSEUR, estChaine, minimum, classeurAvecChaines, lireChaines, poserChaines };
  if (enNode) module.exports = api;
  root.OrlyChaineManuelle = api;
})(typeof window !== 'undefined' ? window : globalThis);
