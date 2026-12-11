/* ==========================================================================
 *  LES CALAGES GARDÉS (version 1, évolution 32 e)
 *
 *  Dans le navigateur, une entrée à elle, versionnée : « ory-calages-v1 ».
 *  La liste des calages gardés (vingt au plus) et celui qui est utilisé (ou
 *  aucun). Un calage : son identifiant, son nom (80 caractères au plus), sa
 *  date, ses mois appris, sa politique (telle que moteur/calage-periode.js la
 *  relit), la correspondance utilisée, sa signature et son verdict (moteur/
 *  apprendre.js, `calageDe`). Aucune heure réelle : des paramètres.
 *
 *  La signature dit ce que suppose un calage (les réglages de l'unité qui
 *  changent le calcul, la correspondance, les règles d'import, les mois
 *  appris) : quand l'une change, le calage est « à refaire ». Elle
 *  n'empêche rien.
 *
 *  Les gestes, sans écran : garder un calage appris ; le renommer ; le
 *  supprimer (ce qui rend de quoi le remettre) ; le remettre ; utiliser l'un
 *  d'eux, ou aucun. Supprimer celui qui est utilisé : plus aucun ne l'est.
 *  La reprise : la politique gardée dans « ory-calage-v1 » devient un calage
 *  gardé et utilisé, nommé d'après sa période apprise (`reprendre`, que la
 *  suite branchera ; « ory-calage-v1 » ne change pas ici).
 *
 *  Tout est pur (testé en Node) ; la page et les outils appellent ce module.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const dep = (nom, chemin) => (enNode ? require(chemin) : root[nom]);
  const C = () => dep('OrlyCalagePeriode', './moteur/calage-periode.js');
  const R = () => dep('OrlyReel', './moteur/reel.js');

  const SCHEMA = 'ory-calages', VERSION = 1, CLE = 'ory-calages-v1';
  const NOM = 'calages gardés';
  const MAX_CALAGES = 20, MAX_NOM = 80, MAX_TEXTE = 2000, MAX_MOIS = 60;
  /** Les parties d'une signature ; depuis l'évolution 32 (seconde moitié), le détail des réglages de l'unité en plus. */
  const PARTIES = ['unite', 'correspondance', 'regles', 'mois'], DETAIL = ['temps', 'equipes', 'autres'];
  /**
   * Les critères du verdict : les trois seuils du total de l'unité (évolution 32, seconde moitié) ; un calage gardé avant
   * eux a aussi « lignes » (chaque ligne fait mieux que la constante et que le calcul seul), qui se relit tel quel.
   */
  const CRITERES = ['ecart', 'biais', 'bande'], CRITERES_AVANT = [...CRITERES, 'lignes'];
  /** L'état d'un groupe de rôles (moteur/apprendre.js, ETATS). */
  const ETATS = ['cale', 'calcul', 'constante', 'non-simule'];
  const refus = quoi => new Error(NOM + ' : ' + quoi);
  const objet = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const chaine = (v, max) => typeof v === 'string' && v.length <= max;
  const hex8 = v => typeof v === 'string' && /^[0-9a-f]{8}$/.test(v);
  const estMois = v => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
  const estInstant = v => typeof v === 'string' && Number.isFinite(Date.parse(v)) && new Date(Date.parse(v)).toISOString() === v;
  const fini = x => typeof x === 'number' && Number.isFinite(x);
  const copie = x => JSON.parse(JSON.stringify(x));
  const connus = (x, cles, ou) => { for (const k of Object.keys(x)) if (!cles.includes(k)) throw refus(ou + 'champ inconnu « ' + k + ' ».'); };

  /* ---- valider ------------------------------------------------------------------ */

  /** La signature : une empreinte, et celle de chaque partie ; d'un calage repris d'avant, l'empreinte d'avant seule (`parties` : null). */
  function validerSignature(s, ou) {
    if (!objet(s)) throw refus(ou + 'la signature manque.');
    connus(s, ['empreinte', 'parties'], ou + 'signature, ');
    if (s.parties === null) {
      if (s.empreinte !== null && !hex8(s.empreinte)) throw refus(ou + 'signature illisible.');
      return { empreinte: s.empreinte, parties: null };
    }
    const detail = objet(s.parties) && DETAIL.some(k => s.parties[k] !== undefined), cles = detail ? [...PARTIES, ...DETAIL] : PARTIES;
    if (!hex8(s.empreinte) || !objet(s.parties) || Object.keys(s.parties).length !== cles.length || !cles.every(k => hex8(s.parties[k])))
      throw refus(ou + 'signature illisible.');
    return { empreinte: s.empreinte, parties: Object.fromEntries(cles.map(k => [k, s.parties[k]])) };
  }

  /** Le verdict gardé : ses critères et ses lignes, des parts et des textes ; un calage repris d'avant n'en a pas (null). */
  function validerVerdict(v, ou) {
    if (v === null) return null;
    if (!objet(v)) throw refus(ou + 'le verdict est illisible.');
    connus(v, ['tient', 'decoupage', 'jours', 'texte', 'criteres', 'lignes'], ou + 'verdict, ');
    if (typeof v.tient !== 'boolean' || !['mois', 'semaines'].includes(v.decoupage) || !Number.isSafeInteger(v.jours) || v.jours < 0 || !chaine(v.texte, MAX_TEXTE))
      throw refus(ou + 'le verdict est illisible.');
    const codes = Array.isArray(v.criteres) && v.criteres.length === CRITERES_AVANT.length ? CRITERES_AVANT : CRITERES;
    if (!Array.isArray(v.criteres) || v.criteres.length !== codes.length) throw refus(ou + 'les critères du verdict sont illisibles.');
    const criteres = v.criteres.map((c, i) => {
      if (!objet(c) || c.code !== codes[i] || typeof c.tient !== 'boolean' || !chaine(c.texte, MAX_TEXTE)) throw refus(ou + 'un critère du verdict est illisible.');
      connus(c, ['code', 'tient', 'valeur', 'texte'], ou + 'critère, ');
      if (c.valeur !== undefined && c.valeur !== null && !fini(c.valeur)) throw refus(ou + 'un critère du verdict est illisible.');
      return { code: c.code, tient: c.tient, ...(c.valeur !== undefined ? { valeur: c.valeur } : {}), texte: c.texte };
    });
    if (!Array.isArray(v.lignes) || v.lignes.length > 200) throw refus(ou + 'les lignes du verdict sont illisibles.');
    const lignes = v.lignes.map(l => {
      if (!objet(l) || !chaine(l.nom, 160) || !l.nom || typeof l.tient !== 'boolean' || !chaine(l.texte, MAX_TEXTE) || (l.sansObjet !== undefined && l.sansObjet !== true)
        || (l.etat !== undefined && !ETATS.includes(l.etat)) || (l.erreur !== undefined && !fini(l.erreur)))
        throw refus(ou + 'une ligne du verdict est illisible.');
      connus(l, ['nom', 'tient', 'sansObjet', 'etat', 'erreur', 'texte'], ou + 'ligne du verdict, ');
      return { nom: l.nom, tient: l.tient, ...(l.sansObjet ? { sansObjet: true } : {}), ...(l.etat ? { etat: l.etat } : {}),
        ...(l.erreur !== undefined ? { erreur: l.erreur } : {}), texte: l.texte };
    });
    return { tient: v.tient, decoupage: v.decoupage, jours: v.jours, texte: v.texte, criteres, lignes };
  }

  /** Un calage gardé, validé et recopié ; une valeur fausse le refuse, en disant laquelle. */
  function validerCalage(x, i) {
    const ou = 'calage ' + (i + 1) + ' : ';
    if (!objet(x)) throw refus(ou + 'un objet est attendu.');
    connus(x, ['id', 'nom', 'date', 'mois', 'politique', 'correspondance', 'signature', 'verdict'], ou);
    if (!chaine(x.id, 40) || !/^[a-z0-9-]+$/.test(x.id)) throw refus(ou + 'identifiant illisible.');
    if (!chaine(x.nom, MAX_NOM) || !x.nom.trim() || x.nom !== x.nom.trim()) throw refus(ou + 'un nom de 1 à ' + MAX_NOM + ' caractères est attendu.');
    if (!estInstant(x.date)) throw refus(ou + 'la date est illisible.');
    if (!Array.isArray(x.mois) || !x.mois.length || x.mois.length > MAX_MOIS || !x.mois.every((m, k) => estMois(m) && (!k || m > x.mois[k - 1])))
      throw refus(ou + 'les mois passés sont une liste de mois (AAAA-MM), dans l’ordre.');
    let politique, correspondance;
    try { politique = C().validerPolitique(x.politique); } catch (e) { throw refus(ou + e.message); }
    if (!politique) throw refus(ou + 'la politique manque.');
    try { correspondance = R().validerCorrespondance(x.correspondance); } catch (e) { throw refus(ou + e.message); }
    return { id: x.id, nom: x.nom, date: x.date, mois: x.mois.slice(), politique, correspondance,
      signature: validerSignature(x.signature, ou), verdict: validerVerdict(x.verdict === undefined ? null : x.verdict, ou) };
  }

  /** L'entrée relue (le navigateur, un fichier de sauvegarde) → l'entrée, validée et recopiée. */
  function valider(x) {
    if (!objet(x) || x.schema !== SCHEMA) throw refus('ce ne sont pas des calages gardés (« ' + SCHEMA + ' »).');
    if (x.version !== VERSION) throw refus('version ' + x.version + ' inconnue (' + VERSION + ' attendue).');
    connus(x, ['schema', 'version', 'utilise', 'calages'], '');
    if (!Array.isArray(x.calages) || x.calages.length > MAX_CALAGES) throw refus('la liste des calages est invalide (' + MAX_CALAGES + ' au plus).');
    const calages = x.calages.map(validerCalage), ids = new Set();
    for (const c of calages) { if (ids.has(c.id)) throw refus('deux calages ont l’identifiant « ' + c.id + ' ».'); ids.add(c.id); }
    const utilise = x.utilise === undefined ? null : x.utilise;
    if (utilise !== null && !ids.has(utilise)) throw refus('le calage utilisé « ' + utilise + ' » n’est pas dans la liste.');
    return { schema: SCHEMA, version: VERSION, utilise, calages };
  }

  const vide = () => ({ schema: SCHEMA, version: VERSION, utilise: null, calages: [] });

  /* ---- les gestes, sur une entrée ------------------------------------------------- */

  const trouver = (e, id) => { const c = e.calages.find(x => x.id === id); if (!c) throw refus('aucun calage « ' + id + ' ».'); return c; };
  const avec = (e, changer) => { const x = copie(e); changer(x); return valider(x); };

  /** Garde un calage appris (moteur/apprendre.js, `calageDe`) : le vingt et unième est refusé, comme un calage déjà gardé. */
  function garderDans(e, calage) {
    const c = validerCalage(calage, e.calages.length);
    if (e.calages.some(x => x.id === c.id)) throw refus('ce calage est déjà gardé (« ' + e.calages.find(x => x.id === c.id).nom + ' »).');
    if (e.calages.length >= MAX_CALAGES) throw refus(MAX_CALAGES + ' calages au plus : supprimez-en un avant d’en garder un autre.');
    return { entree: avec(e, x => x.calages.push(c)), id: c.id };
  }

  /** Renomme un calage : rend aussi de quoi défaire (son nom d'avant). */
  function renommerDans(e, id, nom) {
    const n = String(nom ?? '').trim();
    if (!n || n.length > MAX_NOM) throw refus('un nom de 1 à ' + MAX_NOM + ' caractères est attendu.');
    const avant = trouver(e, id).nom;
    return { entree: avec(e, x => { x.calages.find(c => c.id === id).nom = n; }), defaire: { id, nom: avant } };
  }

  /** Supprime un calage : rend de quoi le remettre (le calage, sa place, s'il était utilisé). Utilisé : plus aucun ne l'est. */
  function supprimerDans(e, id) {
    const c = trouver(e, id), rang = e.calages.indexOf(c), utilise = e.utilise === id;
    return { entree: avec(e, x => { x.calages.splice(rang, 1); if (utilise) x.utilise = null; }), defaire: { calage: copie(c), rang, utilise } };
  }

  /** Remet un calage supprimé, à sa place ; utilisé quand il l'était et qu'aucun autre ne l'est devenu depuis. */
  function remettreDans(e, defaire) {
    if (!objet(defaire) || !objet(defaire.calage)) throw refus('rien à remettre.');
    const c = validerCalage(defaire.calage, e.calages.length);
    if (e.calages.some(x => x.id === c.id)) throw refus('ce calage est déjà là (« ' + c.nom + ' »).');
    if (e.calages.length >= MAX_CALAGES) throw refus(MAX_CALAGES + ' calages au plus : supprimez-en un avant d’en remettre un.');
    const rang = Number.isSafeInteger(defaire.rang) ? Math.max(0, Math.min(defaire.rang, e.calages.length)) : e.calages.length;
    const utilise = defaire.utilise === true && e.utilise === null;
    return { entree: avec(e, x => { x.calages.splice(rang, 0, c); if (utilise) x.utilise = c.id; }), id: c.id, utilise };
  }

  /** Utilise un calage, ou aucun (null) : rend aussi celui d'avant. */
  function utiliserDans(e, id) {
    if (id !== null) trouver(e, id);
    return { entree: avec(e, x => { x.utilise = id; }), avant: e.utilise };
  }

  /**
   * Les calages gardés, pour une liste : leur nom, leur date, leurs mois appris, leur verdict, s'ils sont utilisés, et,
   * avec la signature de ce que l'unité suppose maintenant (moteur/apprendre.js, `signatureDuCalage`), s'ils sont à refaire.
   */
  function listerDans(e, signature) {
    const A = signature ? dep('OrlyApprendre', './moteur/apprendre.js') : null;
    return e.calages.map(c => ({ id: c.id, nom: c.nom, date: c.date, mois: c.mois.slice(), utilise: e.utilise === c.id,
      tient: c.verdict ? c.verdict.tient : null, verdict: c.verdict ? c.verdict.texte : 'pas de verdict : repris d’avant',
      ...(A ? { refaire: c.signature.parties ? A.aRefaire(c.signature, signature)
        : { aRefaire: true, parties: [], texte: 'à refaire : repris d’avant, ce qu’il suppose n’est pas connu' } } : {}) }));
  }

  /* ---- la reprise d'un calage d'avant ---------------------------------------------- */

  const MOIS_NOMS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const jourValide = d => typeof d === 'string' && Number.isFinite(Date.parse(d + 'T00:00:00Z')) && new Date(Date.parse(d + 'T00:00:00Z')).toISOString().slice(0, 10) === d;
  const jourLong = d => +d.slice(8, 10) + (d.slice(8, 10) === '01' ? 'er' : '') + ' ' + MOIS_NOMS[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4);
  /** Les mois d'une période (du premier au dernier jour). */
  function moisEntre(debut, fin) {
    const out = [];
    for (let m = debut.slice(0, 7); m <= fin.slice(0, 7); ) {
      out.push(m);
      const a = +m.slice(0, 4), n = +m.slice(5, 7);
      m = n === 12 ? (a + 1) + '-01' : a + '-' + String(n + 1).padStart(2, '0');
    }
    return out;
  }

  /**
   * La reprise : la politique d'effectif gardée dans « ory-calage-v1 » (le calage d'avant l'évolution 32) devient un
   * calage gardé, et utilisé, nommé d'après sa période apprise (« Calage du 28 septembre 2026 au 29 novembre 2026 »).
   * Ses mois : ceux de cette période ; sa correspondance : celle qui l'accompagne ; sa signature : celle d'avant, sans
   * ses parties (ce qu'il suppose n'est pas connu : il se dit à refaire) ; pas de verdict. Sans politique, rien
   * (null). Déjà repris (le même calage est dans la liste, utilisé ou non) : rien non plus, le choix fait depuis reste.
   * « ory-calage-v1 » ne change pas : la reprise s'appelle une fois, au passage à l'évolution 32 ; appelée après
   * qu'on a supprimé le calage repris, elle le garderait de nouveau.
   * @param {object} e  l'entrée des calages gardés
   * @param {object} ancien  le contenu de « ory-calage-v1 » ({ correspondance, decisions, politique, … })
   * @param {{date?:string}} [o]  l'instant de la reprise, quand la politique n'a pas de date lisible
   * @returns {{entree:object, id:string}|null}
   */
  function reprendre(e, ancien, o = {}) {
    if (!objet(ancien) || ancien.politique === undefined || ancien.politique === null) return null;
    let r;
    try { r = R().validerReglages(ancien); } catch (err) { throw refus('reprise : ' + err.message); }
    const p = r.politique;
    if (!p) return null;
    if (p.periode && !(jourValide(p.periode.debut) && jourValide(p.periode.fin) && p.periode.debut <= p.periode.fin))
      throw refus('reprise : la période calculée (du ' + p.periode.debut + ' au ' + p.periode.fin + ') n’est pas une période.');
    const t = p.date ? Date.parse(p.date) : NaN;
    const date = Number.isFinite(t) ? new Date(t).toISOString() : o.date || new Date().toISOString();
    const nom = p.periode ? 'Calage du ' + jourLong(p.periode.debut) + ' au ' + jourLong(p.periode.fin) : 'Calage repris';
    const corps = { nom: nom.slice(0, MAX_NOM), date, mois: p.periode ? moisEntre(p.periode.debut, p.periode.fin) : [date.slice(0, 7)], politique: p,
      correspondance: r.correspondance, signature: { empreinte: hex8(p.signature) ? p.signature : null, parties: null }, verdict: null };
    const id = 'r' + C().empreinte(JSON.stringify(corps));
    if (e.calages.some(x => x.id === id)) return null;
    const g = garderDans(e, { id, ...corps });
    return { entree: utiliserDans(g.entree, id).entree, id };
  }

  /* ---- dans le navigateur ------------------------------------------------------------ */

  /** L'entrée gardée : { entree, erreur }. Absente : une entrée vide. Abîmée : pas d'entrée, l'erreur dit pourquoi ; rien n'y touche. */
  function lire(stockage) {
    let brut = null;
    try { brut = stockage.getItem(CLE); } catch (e) { return { entree: vide(), erreur: null }; }
    if (brut === null || brut === '') return { entree: vide(), erreur: null };
    try { return { entree: valider(JSON.parse(brut)), erreur: null }; }
    catch (err) { return { entree: null, erreur: err instanceof SyntaxError ? NOM + ' : l’entrée ne se lit pas.' : err.message }; }
  }

  /** Garde l'entrée (vide : elle s'en va). Le navigateur refuse, faute de place : rien n'est écrit, l'entrée reste celle d'avant. */
  function ecrire(stockage, entree) {
    let texte;
    try { texte = JSON.stringify(valider(entree)); } catch (err) { return { ok: false, raison: err.message }; }
    try {
      if (!entree.calages.length) stockage.removeItem(CLE); else stockage.setItem(CLE, texte);
      return { ok: true, taille: entree.calages.length ? texte.length : 0 };
    } catch (err) {
      return { ok: false, raison: NOM + ' : le navigateur n’a plus de place. Supprimez un calage gardé, ou des mois passés, puis recommencez. Rien n’a changé.' };
    }
  }

  /** Un geste sur l'entrée gardée : lue (abîmée : refusé, rien ne bouge), changée, écrite (refusée : rien ne bouge). */
  function geste(stockage, faire) {
    const { entree, erreur } = lire(stockage);
    if (erreur) return { ok: false, raison: erreur };
    let r;
    try { r = faire(entree); } catch (err) { return { ok: false, raison: err.message }; }
    if (!r) return { ok: true, rien: true };
    const e = ecrire(stockage, r.entree);
    if (!e.ok) return e;
    const { entree: _, ...reste } = r;
    return { ok: true, ...reste };
  }

  const garder = (stockage, calage) => geste(stockage, e => garderDans(e, calage));
  const renommer = (stockage, id, nom) => geste(stockage, e => renommerDans(e, id, nom));
  const supprimer = (stockage, id) => geste(stockage, e => supprimerDans(e, id));
  const remettre = (stockage, defaire) => geste(stockage, e => remettreDans(e, defaire));
  const utiliser = (stockage, id) => geste(stockage, e => utiliserDans(e, id));
  /** La reprise, dans le navigateur : la politique de « ory-calage-v1 » devient un calage gardé et utilisé ({ ok, id }, ou `rien`). */
  function reprendreDuStockage(stockage, o) {
    let ancien = null;
    try { ancien = JSON.parse(stockage.getItem('ory-calage-v1') || 'null'); } catch (err) { return { ok: false, raison: NOM + ' : reprise, « ory-calage-v1 » ne se lit pas.' }; }
    return geste(stockage, e => reprendre(e, ancien, o));
  }
  /** Les calages gardés : { ok, calages, utilise } ; avec la signature du moment, s'ils sont à refaire. */
  function lister(stockage, signature) {
    const { entree, erreur } = lire(stockage);
    return erreur ? { ok: false, raison: erreur } : { ok: true, calages: listerDans(entree, signature), utilise: entree.utilise };
  }
  /** Le calage utilisé, ou null. */
  function utilise(stockage) {
    const { entree } = lire(stockage);
    return entree && entree.utilise ? entree.calages.find(c => c.id === entree.utilise) : null;
  }

  const api = { CLE, SCHEMA, VERSION, MAX_CALAGES, MAX_NOM, valider, vide, garderDans, renommerDans, supprimerDans, remettreDans, utiliserDans,
    listerDans, reprendre, lire, ecrire, garder, renommer, supprimer, remettre, utiliser, reprendreDuStockage, lister, utilise };
  if (enNode) module.exports = api;
  else root.OrlyCalagesGardes = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
