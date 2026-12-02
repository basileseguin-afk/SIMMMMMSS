/* ==========================================================================
 *  LES VOLS RESTENT (version 1, évolution 30 a)
 *
 *  Les vols importés ne vivaient que le temps de la page : une actualisation
 *  les perdait. Ici, ce qu'il faut pour les garder dans le navigateur, sous
 *  une entrée à elle : construire l'entrée à l'import, la valider, la relire,
 *  et en tirer le programme que la page et les outils lisent.
 *
 *  L'entrée garde le programme AVANT le rattachement aux compagnies. Les
 *  règles d'import, la liste des compagnies et les commandes fixes
 *  s'appliquent à la lecture : un réglage changé après l'import vaut sans
 *  réimporter.
 *
 *  Trois sortes d'entrée (`source`) :
 *    - « programme » : un programme au modèle (CSV, CSV daté, classeur des
 *      vols) garde ses lignes, une par vol ;
 *    - « export » : un export de l'ERP garde une fiche par livraison, avec
 *      les seuls champs que l'import lit (le jour, le numéro de livraison,
 *      le numéro de vol, le code de la compagnie, l'heure de départ, le
 *      statut, la quantité par type de convive) — jamais une autre colonne
 *      du fichier : ni prix, ni montant, ni remarque. Un même vol y revient
 *      à chaque prestation : la fiche le dit une fois ;
 *    - « exemple » : les vols d'exemple, chargés sur demande ; l'entrée n'en
 *      porte que la marque.
 *
 *  Le nom de l'entrée est un paramètre (`lire`, `ecrire`, `retirer`) : un
 *  second programme s'enregistrera de la même façon sous une autre clé.
 *
 *  Tout est pur (testé en Node) ; la page et les outils appellent ce module.
 *  La lecture d'un export reste celle de moteur/import-flights.js : ce
 *  module lui rend les lignes d'une fiche, et rien d'autre.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const dep = (nom, chemin) => (enNode ? require(chemin) : root[nom]);

  const SCHEMA = 'ory-vols', VERSION = 1;
  /** L'entrée du programme de vols de la journée. */
  const CLE = 'ory-vols-v1';
  const SOURCES = ['programme', 'export', 'exemple'];
  const NOM = 'vols enregistrés';
  const LIMITE = { vols: 200000, livraisons: 200000, texte: 200, listes: 5000 };
  /** Une ligne de vol, dans l'ordre : au moins les douze premières cases ; les suivantes, vides, ne s'écrivent pas. */
  const CASES_DU_VOL = 12, CASES_MAX = 16;
  const CABINES_SPML = ['BC', 'PC', 'YC'];

  /* ---- les valeurs ------------------------------------------------------- */

  const aSoi = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const texte = v => (v === null || v === undefined ? '' : String(v)).trim();
  const vide = v => texte(v) === '';
  /** Un en-tête comparable, comme l'import le compare : sans accents, sans casse, les espaces réduits. */
  const cle = v => texte(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ');
  /** Un type de convive comparable : en capitales, les espaces réduits. */
  const typeDe = v => texte(v).toUpperCase().replace(/\s+/g, ' ');
  const deux = n => String(n).padStart(2, '0');
  const hhmm = t => deux(Math.floor(t / 60)) + ':' + deux(t % 60);
  const entier = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
  const quantite = v => Number.isSafeInteger(v) && v >= 0;
  const chaine = (v, max = LIMITE.texte) => typeof v === 'string' && v.length <= max;
  /** Une date AAAA-MM-JJ qui existe. */
  function estDate(v) {
    const m = typeof v === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(v) : null;
    if (!m) return false;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
  }
  /** Un instant écrit (ISO), relu à l'identique. */
  const estInstant = v => typeof v === 'string' && Number.isFinite(Date.parse(v)) && new Date(Date.parse(v)).toISOString() === v;
  /** Une quantité de l'export : un entier positif ou nul ; null si la case ne dit rien ; undefined si illisible. */
  function lireQte(v) {
    if (vide(v)) return null;
    if (typeof v === 'number') return quantite(v) ? v : undefined;
    return /^\d{1,15}$/.test(texte(v)) ? Number(texte(v)) : undefined;
  }
  const refus = quoi => new Error(NOM + ' : ' + quoi);

  /* ---- un programme au modèle : une ligne par vol --------------------------- */

  /** Un vol lu par l'import (ui-model.js) → sa ligne : [date, id, cie, sens, avion, std, sta, bc, pc, yc, crew, spml, eta, spml BC, PC, YC]. */
  function ligneDuVol(v) {
    const s = v.spmlParCabine || null;
    const l = [v.date ?? null, v.id, v.cie, v.sens, v.avion, v.std ?? null, v.sta ?? null, v.bc, v.pc, v.yc, v.crew, v.spml, v.eta ?? null,
      ...CABINES_SPML.map(c => (s && aSoi(s, c) ? s[c] : null))];
    while (l.length > CASES_DU_VOL && l[l.length - 1] === null) l.pop();
    return l;
  }
  /** La ligne → le vol, avec les mêmes champs, dans le même ordre, que l'import rend. */
  function volDeLaLigne(l) {
    const spml = {};
    CABINES_SPML.forEach((c, i) => { const q = l[13 + i]; if (q !== null && q !== undefined) spml[c] = q; });
    const eta = l[12] === undefined ? null : l[12];
    return { id: l[1], cie: l[2], sens: l[3], avion: l[4], std: l[5], sta: l[6], bc: l[7], pc: l[8], yc: l[9], crew: l[10], spml: l[11],
      ...(eta === null ? {} : { eta }), ...(Object.keys(spml).length ? { spmlParCabine: spml } : {}), ...(l[0] ? { date: l[0] } : {}) };
  }

  /** L'en-tête commun d'une entrée : d'où elle vient, de quel fichier, importée quand. */
  function enTete(source, o) {
    const le = o && o.importeLe ? o.importeLe : new Date().toISOString();
    return { schema: SCHEMA, version: VERSION, source, ...(source === 'exemple' ? {} : { fichier: texte(o && o.fichier).slice(0, LIMITE.texte) || 'vols' }), importeLe: le };
  }

  /**
   * L'entrée d'un programme au modèle (CSV, CSV daté, classeur des vols) : ses vols, tels que l'import les a lus, une
   * ligne par vol. Un programme qui ne se relirait pas à l'identique est refusé.
   * @param {Array} vols  les vols lus (ui-model.js, `parseFlights`)
   * @param {{fichier:string, importeLe?:string}} o  le nom du fichier, l'instant de l'import (ISO ; maintenant par défaut)
   */
  function duProgramme(vols, o) {
    const entree = valider({ ...enTete('programme', o), vols: (vols || []).map(ligneDuVol) });
    if (JSON.stringify(entree.vols.map(volDeLaLigne)) !== JSON.stringify(vols)) throw refus('ce programme ne s’enregistre pas à l’identique. Rien n’a été importé.');
    return entree;
  }

  /* ---- un export de l'ERP : une fiche par livraison --------------------------- */

  /**
   * Les livraisons d'un export, dans l'ordre de leur première ligne, comme moteur/import-flights.js les lit (ses règles
   * 1 à 3) : les colonnes par leur en-tête ; la date, le vol, le code et le statut de la première ligne ; la plus tôt
   * des heures ; par type de convive, la première quantité écrite. Aucune autre colonne n'est lue.
   */
  function fichesDe(lignes) {
    const W = dep('OrlyWinrest', './moteur/import-flights.js');
    const tete = ((lignes || [])[0] || []).map(cle), col = {};
    for (const [k, nom] of Object.entries(W.ENTETES)) {
      col[k] = tete.indexOf(cle(nom));
      if (col[k] < 0) throw new Error('colonne « ' + nom + ' » absente de l’onglet Flights. Rien n’a été importé.');
    }
    const parNo = new Map(); let lues = 0;
    for (let n = 1; n < lignes.length; n++) {
      const l = lignes[n] || [];
      if (l.every(vide)) continue;
      lues++;
      const no = texte(l[col.livraison]), date = W.lireDate(l[col.date]), etd = W.lireHeure(l[col.etd]), qte = lireQte(l[col.qte]);
      if (!no || date === undefined || etd === undefined || qte === undefined) throw new Error('ligne ' + (n + 1) + ' illisible. Rien n’a été importé.');
      let x = parNo.get(no);
      if (!x) { x = { no, date, vol: texte(l[col.vol]), icao: texte(l[col.icao]), statut: texte(l[col.statut]), etd: null, qtes: new Map() }; parNo.set(no, x); }
      else if (!x.date && date) x.date = date;
      if (etd !== null && (x.etd === null || etd < x.etd)) x.etd = etd;
      const type = typeDe(l[col.type]);
      if (!x.qtes.has(type) || x.qtes.get(type) === null) x.qtes.set(type, qte);
    }
    return { fiches: [...parNo.values()], lignes: lues };
  }

  /** Une liste de valeurs, chacune une fois, et le rang de chacune. */
  function repertoire() {
    const liste = [], rang = new Map();
    return { liste, de: v => { if (!rang.has(v)) { rang.set(v, liste.length); liste.push(v); } return rang.get(v); } };
  }

  /**
   * L'entrée d'un export de l'ERP : une fiche par livraison — [numéro de livraison, jour, numéro de vol, code de la
   * compagnie, heure (minutes), statut, puis type de convive et quantité, deux par deux]. Les jours, les codes, les
   * statuts et les types sont dits une fois, dans leurs listes ; la fiche porte leur rang.
   * @param {Array<Array>} lignes  les lignes de l'onglet « Flights », en-têtes en première ligne
   * @param {{fichier:string, importeLe?:string}} o
   */
  function deLExport(lignes, o) {
    const { fiches, lignes: lues } = fichesDe(lignes);
    const jours = repertoire(), icaos = repertoire(), statuts = repertoire(), types = repertoire();
    const livraisons = fiches.map(x => {
      const f = [x.no, x.date === null ? null : jours.de(x.date), x.vol, icaos.de(x.icao), x.etd, statuts.de(x.statut)];
      for (const [type, q] of x.qtes) f.push(types.de(type), q);
      return f;
    });
    return valider({ ...enTete('export', o), lignes: lues, jours: jours.liste, icaos: icaos.liste, statuts: statuts.liste, types: types.liste, livraisons });
  }

  /** Les lignes que l'import relit d'une entrée « export » : ses seules colonnes, une ligne par type de convive. */
  function lignesDeLExport(e) {
    const E = dep('OrlyWinrest', './moteur/import-flights.js').ENTETES;
    const out = [[E.date, E.livraison, E.vol, E.icao, E.etd, E.statut, E.type, E.qte]];
    for (const f of e.livraisons) {
      const date = f[1] === null ? '' : e.jours[f[1]], etd = f[4] === null ? '' : hhmm(f[4]);
      for (let k = 6; k < f.length; k += 2) out.push([date, f[0], f[2], e.icaos[f[3]], etd, e.statuts[f[5]], e.types[f[k]], f[k + 1] === null ? '' : f[k + 1]]);
    }
    return out;
  }

  /** Les vols d'exemple, chargés sur demande : l'entrée n'en porte que la marque. */
  function dExemple(o) { return valider(enTete('exemple', o)); }

  /* ---- valider ------------------------------------------------------------------ */

  function validerVol(l, i, datee) {
    const ou = 'vol ' + (i + 1) + ' : ';
    if (!Array.isArray(l) || l.length < CASES_DU_VOL || l.length > CASES_MAX) throw refus(ou + 'une ligne de ' + CASES_DU_VOL + ' à ' + CASES_MAX + ' valeurs est attendue.');
    const [date, id, cie, sens, avion, std, sta, bc, pc, yc, crew, spml] = l, eta = l[12] === undefined ? null : l[12];
    if (date !== null && !estDate(date)) throw refus(ou + 'date invalide (AAAA-MM-JJ attendu).');
    if ((date !== null) !== datee) throw refus(ou + 'un programme daté donne une date à chaque vol.');
    if (!chaine(id) || !id.trim() || !chaine(cie) || !cie.trim()) throw refus(ou + 'numéro de vol et compagnie obligatoires.');
    if (sens !== 'DEP' && sens !== 'RET') throw refus(ou + 'sens attendu : DEP ou RET.');
    if (!chaine(avion)) throw refus(ou + 'type d’avion invalide.');
    for (const [nom, h] of [['départ', std], ['arrivée', sta]]) if (h !== null && !entier(h, 0, 1439)) throw refus(ou + 'heure de ' + nom + ' invalide.');
    if ((sens === 'DEP' && std === null) || (sens === 'RET' && sta === null)) throw refus(ou + 'un départ a son heure de départ, un retour son heure d’arrivée.');
    if (![bc, pc, yc, crew, spml].every(quantite)) throw refus(ou + 'quantités : des entiers positifs ou nuls.');
    if (bc + pc + yc + crew + spml === 0) throw refus(ou + 'au moins une quantité au-dessus de zéro.');
    if (eta !== null && !entier(eta, -1440, 1439)) throw refus(ou + 'arrivée estimée invalide.');
    for (let k = 13; k < l.length; k++) if (l[k] !== null && !quantite(l[k])) throw refus(ou + 'repas spéciaux par classe : des entiers positifs ou nuls.');
    return sens + '|' + id + (date ? '|' + date : '');
  }

  function validerProgramme(x) {
    if (!Array.isArray(x.vols) || x.vols.length > LIMITE.vols) throw refus('la liste des vols manque.');
    const datee = x.vols.some(l => Array.isArray(l) && l[0] !== null), vus = new Set();
    x.vols.forEach((l, i) => {
      const k = validerVol(l, i, datee);
      if (vus.has(k)) throw refus('vol ' + (i + 1) + ' : « ' + l[1] + ' » en double.');
      vus.add(k);
    });
    return { vols: x.vols.map(l => l.slice()) };
  }

  function validerFiche(f, i, x, vues) {
    const ou = 'livraison ' + (i + 1) + ' : ';
    if (!Array.isArray(f) || f.length < 8 || f.length % 2) throw refus(ou + 'une fiche et au moins un type de convive sont attendus.');
    const [no, jour, vol, icao, etd, statut] = f;
    if (!chaine(no) || !no.trim() || no !== no.trim()) throw refus(ou + 'numéro de livraison vide.');
    if (vues.has(no)) throw refus(ou + 'numéro « ' + no + ' » en double.');
    vues.add(no);
    if (jour !== null && !entier(jour, 0, x.jours.length - 1)) throw refus(ou + 'jour inconnu.');
    if (!chaine(vol)) throw refus(ou + 'numéro de vol invalide.');
    if (!entier(icao, 0, x.icaos.length - 1)) throw refus(ou + 'code de compagnie inconnu.');
    if (etd !== null && !entier(etd, 0, 1439)) throw refus(ou + 'heure de départ invalide.');
    if (!entier(statut, 0, x.statuts.length - 1)) throw refus(ou + 'statut inconnu.');
    const types = new Set();
    for (let k = 6; k < f.length; k += 2) {
      if (!entier(f[k], 0, x.types.length - 1) || types.has(f[k])) throw refus(ou + 'type de convive inconnu ou en double.');
      types.add(f[k]);
      if (f[k + 1] !== null && !quantite(f[k + 1])) throw refus(ou + 'quantité invalide.');
    }
  }

  function validerExport(x) {
    const liste = (k, nom, bon) => {
      if (!Array.isArray(x[k]) || x[k].length > LIMITE.listes || !x[k].every(bon)) throw refus('la liste des ' + nom + ' est invalide.');
      return x[k].slice();
    };
    const jours = liste('jours', 'jours', estDate), icaos = liste('icaos', 'codes de compagnie', v => chaine(v));
    const statuts = liste('statuts', 'statuts', v => chaine(v)), types = liste('types', 'types de convive', v => chaine(v) && typeDe(v) === v);
    if (!quantite(x.lignes)) throw refus('le nombre de lignes du fichier manque.');
    if (!Array.isArray(x.livraisons) || x.livraisons.length > LIMITE.livraisons) throw refus('la liste des livraisons manque.');
    const vues = new Set();
    x.livraisons.forEach((f, i) => validerFiche(f, i, x, vues));
    return { lignes: x.lignes, jours, icaos, statuts, types, livraisons: x.livraisons.map(f => f.slice()) };
  }

  const CLES = { programme: ['vols'], export: ['lignes', 'jours', 'icaos', 'statuts', 'types', 'livraisons'], exemple: [] };

  /**
   * Une entrée relue (le navigateur, un fichier de sauvegarde) → l'entrée, validée et recopiée. Un autre schéma, une
   * autre version, un champ inconnu, une valeur fausse : refusée, en disant quoi. `jour` (le jour affiché) n'existe
   * que dans un fichier de sauvegarde.
   */
  function valider(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x) || x.schema !== SCHEMA) throw refus('ce n’est pas un programme de vols enregistré (« ' + SCHEMA + ' »).');
    if (x.version !== VERSION) throw refus('version ' + x.version + ' inconnue (' + VERSION + ' attendue).');
    if (!SOURCES.includes(x.source)) throw refus('source inconnue « ' + x.source + ' » (' + SOURCES.join(', ') + ').');
    const exemple = x.source === 'exemple', connues = ['schema', 'version', 'source', ...(exemple ? [] : ['fichier']), 'importeLe', 'jour', ...CLES[x.source]];
    for (const k of Object.keys(x)) if (!connues.includes(k)) throw refus('champ inconnu « ' + k + ' ».');
    if (!exemple && (!chaine(x.fichier) || !x.fichier.trim())) throw refus('le nom du fichier manque.');
    if (!estInstant(x.importeLe)) throw refus('la date de l’import est illisible.');
    if (x.jour !== undefined && !estDate(x.jour)) throw refus('le jour affiché est invalide (AAAA-MM-JJ attendu).');
    const corps = x.source === 'programme' ? validerProgramme(x) : x.source === 'export' ? validerExport(x) : {};
    return { schema: SCHEMA, version: VERSION, source: x.source, ...(exemple ? {} : { fichier: x.fichier }), importeLe: x.importeLe,
      ...(x.jour === undefined ? {} : { jour: x.jour }), ...corps };
  }

  /* ---- relire -------------------------------------------------------------------- */

  /**
   * Le programme d'une entrée, tel que la page et les outils le lisent (les vols de `parseFlights`).
   * @param {object} entree  une entrée validée
   * @param {{regles?:object, exemple?:Array}} [o]  les règles d'import du moment (un export les suit à la lecture) ; les
   *   vols d'exemple (vols-demo.js), pour une entrée « exemple ».
   * @returns {Array} les vols ; aucun si les règles les écartent tous
   */
  function programme(entree, o = {}) {
    if (entree.source === 'exemple') return o.exemple || [];
    if (entree.source === 'programme') return entree.vols.map(volDeLaLigne);
    const W = dep('OrlyWinrest', './moteur/import-flights.js'), UI = dep('OrlyUI', './ui-model.js');
    const r = W.convertir(lignesDeLExport(entree), o.regles, { fichier: entree.fichier });
    return r.vols.length ? UI.parseFlights(W.versCsv(r.vols), { eta: true, spmlParCabine: true, date: true }) : [];
  }

  /** L'entrée gardée sous `cle` : { entree, erreur }. Absente : ni l'une ni l'autre. Abîmée : l'erreur dit pourquoi. */
  function lire(stockage, cle) {
    let brut = null;
    try { brut = stockage.getItem(cle); } catch (e) { return { entree: null, erreur: null }; }
    if (brut === null || brut === '') return { entree: null, erreur: null };
    try { return { entree: valider(JSON.parse(brut)), erreur: null }; }
    catch (err) { return { entree: null, erreur: err instanceof SyntaxError ? NOM + ' : l’entrée ne se lit pas.' : err.message }; }
  }

  /** Garder l'entrée sous `cle`. Le navigateur refuse (faute de place) : { ok:false, raison } — rien d'autre n'a bougé. */
  function ecrire(stockage, cle, entree) {
    let texteEntree;
    try { texteEntree = JSON.stringify(valider(entree)); } catch (err) { return { ok: false, raison: err.message }; }
    try { stockage.setItem(cle, texteEntree); return { ok: true, taille: texteEntree.length }; }
    catch (err) { return { ok: false, raison: (err && err.message) || 'écriture refusée' }; }
  }

  function retirer(stockage, cle) {
    try { stockage.removeItem(cle); return { ok: true }; } catch (err) { return { ok: false, raison: (err && err.message) || 'écriture refusée' }; }
  }

  /** Ce que pèse l'entrée une fois écrite, en caractères. */
  const taille = entree => JSON.stringify(entree).length;

  /* ---- les vols d'exemple d'une unité ---------------------------------------------- */

  /**
   * Les vols d'exemple tels qu'une unité les voit (la page, les outils) : ceux de vols-demo.js, plus des vols d'essai
   * pour chaque compagnie que ses équipes préparent ou que sa liste porte, quand elle n'a aucun départ. Une compagnie
   * « Fixe, sans vol » n'en reçoit pas : ses départs sont ses commandes fixes.
   * @param {object|null} etat  les équipes et les chemins de l'unité (« ory-ateliers-v1 ») ; sans eux, les seuls vols d'exemple
   */
  function exemplePour(etat) {
    const D = dep('OrlyDemo', './vols-demo.js');
    if (!etat || typeof etat !== 'object') return D.VOLS;
    const liste = Array.isArray(etat.compagnies) ? etat.compagnies.flatMap(c => (c.classes || []).map(cabine => ({ cie: c.nom, cabine }))) : [];
    const cies = D.compagniesUtilisees(liste.length ? { ...etat, ajoutees: [...(etat.ajoutees || []), ...liste] } : etat);
    if (Array.isArray(etat.compagnies)) for (const c of etat.compagnies) if (c.fixe) cies.delete(String(c.nom).trim().toUpperCase());
    return D.completer(D.VOLS, cies);
  }

  /* ---- le fichier de sauvegarde (évolution 30 c) ----------------------------------- */

  /**
   * L'entrée telle que le fichier de sauvegarde l'écrit : du JSON, un champ par ligne, et une ligne par vol ou par
   * livraison — le fichier se lit, et ne compte pas une ligne par valeur.
   * @param {object} entree  une entrée validée
   * @param {string} [retrait]  ce qui précède chaque ligne de l'entrée dans le fichier
   */
  function texteDeLEntree(entree, retrait = '') {
    const valeur = (k, v) => ((k !== 'vols' && k !== 'livraisons') || !Array.isArray(v) || !v.length ? JSON.stringify(v)
      : '[\n' + v.map(l => retrait + '    ' + JSON.stringify(l)).join(',\n') + '\n' + retrait + '  ]');
    return '{\n' + Object.entries(entree).map(([k, v]) => retrait + '  ' + JSON.stringify(k) + ': ' + valeur(k, v)).join(',\n') + '\n' + retrait + '}';
  }

  /**
   * Le texte d'un fichier de sauvegarde : celui d'avant (du JSON indenté de deux espaces), à l'octet près ; avec des
   * vols, leur entrée s'y ajoute, la dernière de `contenu`, avec le jour affiché.
   * @param {{schema:string, version:number, date:string, contenu:object}} sauvegarde  la sauvegarde, sans les vols
   * @param {object|null} [entree]  l'entrée des vols ; sans elle, le fichier d'avant
   * @param {string|null} [jour]  le jour affiché (AAAA-MM-JJ)
   */
  function texteDeLaSauvegarde(sauvegarde, entree, jour) {
    const base = JSON.stringify(sauvegarde, null, 2);
    if (!entree) return base;
    const vols = JSON.stringify(CLE) + ': ' + texteDeLEntree(valider({ ...entree, ...(jour ? { jour } : {}) }), '    ');
    const fin = '\n  }\n}', vide = '"contenu": {}\n}';
    if (base.endsWith(vide)) return base.slice(0, base.length - vide.length) + '"contenu": {\n    ' + vols + fin;
    if (!base.endsWith(fin)) throw refus('la sauvegarde ne finit pas par son contenu.');
    return base.slice(0, base.length - fin.length) + ',\n    ' + vols + fin;
  }

  /**
   * Les vols que porte une sauvegarde complète (la restauration, les outils) : { entree, jour, vols }, lus aux règles
   * d'import de cette sauvegarde ; null si elle n'en porte pas. Une entrée fausse : une erreur qui dit quoi corriger.
   * @param {object} sauvegarde  le fichier de « Tout sauvegarder », lu
   */
  function deLaSauvegarde(sauvegarde) {
    const contenu = sauvegarde && sauvegarde.contenu;
    if (!contenu || typeof contenu !== 'object' || !aSoi(contenu, CLE)) return null;
    const { jour, ...entree } = valider(contenu[CLE]);
    let vols;
    try {
      vols = programme(entree, {
        regles: entree.source === 'export' ? dep('OrlyWinrest', './moteur/import-flights.js').reglesDeLaSauvegarde(sauvegarde) : undefined,
        exemple: entree.source === 'exemple' ? exemplePour(contenu['ory-ateliers-v1']) : undefined });
    } catch (err) { throw refus('ils ne se lisent pas avec les règles d’import de la sauvegarde (' + err.message + ').'); }
    return { entree, jour: jour === undefined ? null : jour, vols };
  }

  const api = { SCHEMA, VERSION, CLE, NOM, SOURCES, duProgramme, deLExport, dExemple, valider, programme, lignesDeLExport, lire, ecrire, retirer, taille,
    exemplePour, texteDeLEntree, texteDeLaSauvegarde, deLaSauvegarde };
  if (enNode) module.exports = api;
  else root.OrlyVolsEnregistres = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
