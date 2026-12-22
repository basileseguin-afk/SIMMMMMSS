/* ==========================================================================
 *  LA LISTE DES COMPAGNIES (version 1, évolution 26 b)
 *
 *  Les compagnies d'abord, les vols à la fin. L'utilisateur tient la liste des
 *  compagnies de son unité, chacune avec ses classes ; une compagnie y existe
 *  même sans vol. La liste vit dans l'état des équipes (`compagnies`, dans
 *  `ory-ateliers-v1`) :
 *
 *    compagnies: [{ nom: 'NORD', classes: ['BC', 'YC'] }, …]
 *
 *  Une compagnie créée « comme une autre » dont le modèle n'a pas une classe
 *  porte cette classe dans `aCompleter` (partie c). Une compagnie aux
 *  commandes fixes, sans vol, porte `fixe` : { BC: { quantite, jours, heure } }
 *  (partie d), et, décochée seulement, sa case « Revient à la plonge »
 *  (`plonge: false`) (évolution 27 b) : une valeur absente vaut « cochée ».
 *  « Part en camion » décochée se range dans la liste des compagnies que le
 *  handling ne charge pas (`sansChargement`), un seul réglage (évolution 28 c).
 *  Le délai propre d'une compagnie (évolution 52 b), « Repas prêts combien de
 *  minutes avant le départ ? », se range à part, sur toute unité, avec ou sans
 *  liste : `delaisCompagnies` : { NORD: 300, EST: 0 } (`lireDelais`).
 *
 *  Sans liste (une unité d'avant), rien ne change : les commandes viennent du
 *  programme de vols, moins les classes retirées, plus les classes ajoutées à
 *  la main (moteur/journee.js, `classesDuProgramme`).
 *
 *  Avec une liste, elle fait foi. Le moteur n'est pas touché : la liste se
 *  traduit, avant le calcul, dans les deux listes qu'il lit déjà
 *  (`etatEffectif`). Le calcul reçoit :
 *    - les classes de la liste que porte le programme, jour par jour ; une
 *      classe du programme qui n'est pas dans la liste est retirée ;
 *    - les départs des commandes fixes (partie d), et une classe fixe sans
 *      départ, ajoutée sans vol ;
 *    - les classes ajoutées à la main avant que la liste existe (`ajoutees`),
 *      calculées comme avant.
 *  Une classe d'une compagnie « Avec des vols » qu'aucun vol du programme ne
 *  porte ne donne rien au calcul, ni commande, ni lot (retouche 40.1 a) : elle
 *  reste dans la liste, proposée dans les équipes, les chemins et le tableau
 *  des temps (`sansVol`). Un geste de « Commandes » ne l'écrit pas dans
 *  `ajoutees` : seules y restent les classes ajoutées à la main.
 *  Une classe de la liste que le programme porte un autre jour n'est pas une
 *  commande les jours où elle ne vole pas : c'est une commande « avec des vols ».
 *
 *  « En faire ma liste » (`listeDesReglages`, retouche 42.1 g) fait la liste sur
 *  les réglages de l'unité, sans attendre aucun vol : chaque compagnie × classe
 *  qu'une équipe prépare, qui a un chemin ou un temps par vol à elle, ou qui est
 *  une classe ajoutée à la main ; chaque compagnie qui a une case ou des minutes
 *  dans un service par compagnie. Les classes retirées n'y entrent pas. Un
 *  programme importé y ajoute ses compagnies et ses commandes (`listeDesVols`) :
 *  juste après, l'état effectif est l'état lui-même, et le calcul rend le même
 *  résultat, champ par champ. Le programme d'exemple n'y entre jamais.
 *  Une unité qui a sa liste la garde : rien ne la refait ni ne la complète.
 *
 *  L'import rattache, il ne crée plus (partie e). Avec une liste, chaque ligne du
 *  programme est rattachée à une compagnie de la liste par les règles de tri de
 *  l'import (moteur/import-flights.js : les codes compagnie, les ICAO exclus) ;
 *  une ligne qui ne se rattache à rien n'est pas comptée (`rattacher`).
 *
 *  Un seul chemin de calcul : la page et les outils (outils/simuler-journee.cjs,
 *  outils/simuler-periode.cjs) préparent la sauvegarde et les vols ici, puis
 *  appellent le même moteur. Module pur, testé en Node.
 * ==========================================================================*/
(function (root) {
  'use strict';
  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const P = () => (enNode ? require('./moteur/production.js') : root.MoteurProduction);
  const W = () => (enNode ? require('./moteur/import-flights.js') : root.OrlyWinrest);

  /** Le plus de compagnies qu'une liste garde. */
  const MAX_COMPAGNIES = 500;
  /** Un nom de compagnie s'écrit comme partout ailleurs : sans espaces autour, en majuscules, 40 caractères au plus.
   *  Évolution 55 (e) : sans espace autour après la coupe aussi (un 40e caractère blanc ne reste pas au bout). */
  const normaliser = c => String(c ?? '').trim().toUpperCase().slice(0, 40).trim();

  /**
   * La liste lue et mise au propre, ou `null` quand l'unité n'en a pas (une unité d'avant). Une liste vide est une liste.
   * Refusée en entier, avec ce qu'il faut corriger, si une compagnie n'a pas de nom, porte une barre « / » ou revient deux fois.
   * @returns {Array<{nom:string, classes:string[]}>|null}
   */
  function lire(brut) {
    if (brut === undefined || brut === null) return null;
    if (!Array.isArray(brut)) throw new Error('La liste des compagnies doit être une liste.');
    if (brut.length > MAX_COMPAGNIES) throw new Error('Une liste de ' + MAX_COMPAGNIES + ' compagnies au plus.');
    const vus = new Set();
    return brut.map(c => {
      if (!c || typeof c !== 'object') throw new Error('Une compagnie de la liste est illisible.');
      const nom = normaliser(c.nom);
      if (!nom) throw new Error('Une compagnie de la liste n’a pas de nom.');
      if (nom.includes('/')) throw new Error('Le nom de la compagnie « ' + nom + ' » ne peut pas porter de « / ».');
      if (vus.has(nom)) throw new Error('La compagnie « ' + nom + ' » est deux fois dans la liste.');
      vus.add(nom);
      const brutes = Array.isArray(c.classes) ? c.classes.map(String) : [], classes = P().CABINES.filter(cab => brutes.includes(cab));
      const aCompleter = Array.isArray(c.aCompleter) ? classes.filter(cab => c.aCompleter.includes(cab)) : [];
      const fixe = c.fixe && typeof c.fixe === 'object' && !Array.isArray(c.fixe);
      return { nom, classes, ...(aCompleter.length ? { aCompleter } : {}), ...(fixe ? { fixe: lireFixe(c.fixe, classes, nom), ...lireDepart(c, nom) } : {}) };
    });
  }

  /** Les jours d'une semaine, du lundi (1) au dimanche (7). */
  const JOURS = [1, 2, 3, 4, 5, 6, 7];
  /** L'heure d'une commande fixe, tant qu'on ne l'a pas choisie. */
  const HEURE_FIXE = '12:00';
  /**
   * Les commandes fixes d'une compagnie, classe par classe : une quantité par jour, les jours où elle existe (tous, au
   * départ), l'heure où elle doit être prête. Une classe hors de la compagnie n'en a pas ; une valeur illisible refuse
   * la liste en disant quoi corriger.
   */
  function lireFixe(brut, classes, nom) {
    const out = {};
    for (const cab of classes) {
      const f = brut[cab]; if (!f || typeof f !== 'object') continue;
      const q = Number(f.quantite ?? 0);
      if (!Number.isInteger(q) || q < 0 || q > 99999) throw new Error(nom + ' : la quantité fixe d’une classe est un nombre entier, de 0 à 99 999.');
      const jours = Array.isArray(f.jours) ? JOURS.filter(j => f.jours.map(Number).includes(j)) : JOURS.slice();
      const heure = String(f.heure ?? HEURE_FIXE).trim();
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(heure)) throw new Error(nom + ' : l’heure d’une commande fixe s’écrit HH:MM (« ' + heure + ' »).');
      out[cab] = { quantite: q, jours, heure };
    }
    return out;
  }

  /**
   * Les deux cases d'une compagnie « Fixe, sans vol » (évolution 27 b) : « Part en camion » (`camion`) et « Revient à la
   * plonge » (`plonge`). Cochées au départ : une valeur absente vaut « cochée », et seule une case décochée s'écrit
   * (`false`). Une autre valeur refuse la liste en disant quoi corriger.
   * « Part en camion » ne s'écrit plus dans la liste (évolution 28 c) : décochée, la compagnie est dans la liste des
   * compagnies que le handling ne charge pas (`sansChargement`), un seul réglage. Une sauvegarde d'avant qui porte
   * `camion: false` est lue en y mettant la compagnie (`camionsDecoches`) ; le champ n'est plus gardé.
   */
  const CASES_DU_DEPART = { camion: 'Part en camion', plonge: 'Revient à la plonge' };
  function lireDepart(c, nom) {
    const out = {};
    for (const [k, libelle] of Object.entries(CASES_DU_DEPART)) {
      if (c[k] === undefined || c[k] === true) continue;
      if (c[k] !== false) throw new Error(nom + ' : « ' + libelle + ' » est cochée ou non (true ou false).');
      if (k !== 'camion') out[k] = false;
    }
    return out;
  }
  /**
   * Les compagnies « Fixe, sans vol » d'une liste brute (une sauvegarde d'avant l'évolution 28 c) dont « Part en camion »
   * est décochée (`camion: false`) : elles vont dans `sansChargement`. @returns {string[]} leurs noms
   */
  function camionsDecoches(brut) {
    return (Array.isArray(brut) ? brut : []).filter(c => c && c.fixe && typeof c.fixe === 'object' && !Array.isArray(c.fixe) && c.camion === false)
      .map(c => normaliser(c.nom)).filter(Boolean);
  }
  /** Le plus long délai propre d'une compagnie, en minutes : 12 heures, comme celui des Réglages (évolution 52). */
  const DELAI_MAX = 720;
  /**
   * Les délais propres des compagnies (évolution 52 b), lus et mis au propre : { NORD: 300, EST: 0 }, des minutes
   * entières de 0 à 720 entre l'heure où les repas de la compagnie sont prêts et le départ (0 : prêts à l'heure du
   * départ). Une compagnie absente suit le délai des Réglages. Absents : {}. Refusés en entier, avec ce qu'il faut
   * corriger, s'ils ne sont pas un objet, si un nom est vide ou porte une barre « / », ou si une valeur sort des bornes.
   * @returns {Object<string, number>} les noms dans l'ordre
   */
  function lireDelais(brut) {
    if (brut === undefined || brut === null) return {};
    if (typeof brut !== 'object' || Array.isArray(brut)) throw new Error('Les délais des compagnies : un objet { compagnie: minutes } est attendu.');
    const entrees = Object.entries(brut);
    if (entrees.length > MAX_COMPAGNIES) throw new Error('Des délais pour ' + MAX_COMPAGNIES + ' compagnies au plus.');
    const out = new Map();
    for (const [k, v] of entrees) {
      const nom = normaliser(k);
      if (!nom || nom.includes('/')) throw new Error('Le délai d’une compagnie sans nom, ou dont le nom porte une « / » : « ' + k + ' ».');
      if (!Number.isInteger(v) || v < 0 || v > DELAI_MAX) throw new Error(nom + ' : repas prêts de 0 à 720 minutes avant le départ, en minutes entières.');
      if (out.has(nom)) throw new Error('Le délai de ' + nom + ' est donné deux fois.');
      out.set(nom, v);
    }
    return Object.fromEntries([...out].sort((a, b) => a[0].localeCompare(b[0])));
  }
  /** Les compagnies que le handling ne charge pas, d'un état : un ensemble de noms. */
  const sansCamionDe = etat => new Set((etat && Array.isArray(etat.sansChargement) ? etat.sansChargement : []).map(normaliser));

  /** Les commandes d'une liste : « NORD/BC »… */
  const idsDeLaListe = liste => new Set((liste || []).flatMap(c => c.classes.map(cab => P().idClasse(c.nom, cab))));
  /** Les commandes que porte un programme de vols (tous ses jours) : celles de ses départs. */
  const idsDuProgramme = vols => new Set(P().classesDeVols(vols || []).map(c => c.id));
  /** Les compagnies d'un programme de vols : celles de toutes ses lignes, départs et retours. */
  const compagniesDuProgramme = vols => new Set((vols || []).map(v => normaliser(v && v.cie)).filter(Boolean));

  const memes = (a, b) => a.length === b.length && a.every((x, i) => JSON.stringify(x) === JSON.stringify(b[i]));

  const enSet = ids => (ids instanceof Set ? ids : new Set(ids || []));
  const idDe = c => P().idClasse(c.cie, c.cabine);
  /** Les commandes d'un lot d'équipe (une liste, ou `{ classes }`). */
  const classesDuLot = lot => (Array.isArray(lot) ? lot : (lot && Array.isArray(lot.classes) ? lot.classes : []));
  /** La compagnie d'une case d'un service par compagnie (« NORD/@ARM » → « NORD ») ; une commande d'un repas : null. */
  const cieDeCase = id => { const t = String(id), i = t.indexOf('/@'); return i > 0 ? normaliser(t.slice(0, i)) : null; };

  /**
   * Les compagnies que nomme un service par compagnie (retouche 40.1 c) : une case « NOM/@… » cochée dans une équipe, ou
   * des minutes à son nom dans les catégories d'un service.
   */
  function compagniesDesServices(etat) {
    const e = etat || {}, out = new Set();
    for (const a of Array.isArray(e.ateliers) ? e.ateliers : []) for (const l of (a && Array.isArray(a.lots) ? a.lots : []))
      for (const id of classesDuLot(l)) { const c = cieDeCase(id); if (c) out.add(c); }
    const cats = e.categories && typeof e.categories === 'object' ? e.categories : {};
    for (const liste of Object.values(cats)) for (const k of (Array.isArray(liste) ? liste : []))
      for (const c of Object.keys((k && k.minutes && typeof k.minutes === 'object') ? k.minutes : {})) if (c !== '*' && normaliser(c)) out.add(normaliser(c));
    return out;
  }

  /**
   * Les équipes que lit le calcul avec une liste (retouche 40.1 c) : une compagnie qui n'est pas dans la liste (`noms`) n'y
   * garde aucune case « NOM/@… ». Un lot qui n'avait que celles-là s'en va (une équipe qui n'a plus rien à préparer, le
   * calcul le dit). Ses réglages restent dans l'état : seul le calcul ne les lit pas. Les mêmes équipes (le même tableau)
   * quand rien n'est retiré.
   */
  function equipesDeLaListe(ateliers, noms) {
    if (!Array.isArray(ateliers)) return ateliers;
    const hors = id => { const c = cieDeCase(id); return c !== null && !noms.has(c); };
    if (!ateliers.some(a => a && Array.isArray(a.lots) && a.lots.some(l => classesDuLot(l).some(hors)))) return ateliers;
    return ateliers.map(a => {
      if (!a || !Array.isArray(a.lots) || !a.lots.some(l => classesDuLot(l).some(hors))) return a;
      const lots = a.lots.filter(l => !classesDuLot(l).length || !classesDuLot(l).every(hors))
        .map(l => (Array.isArray(l) ? l.filter(id => !hors(id)) : { ...l, classes: classesDuLot(l).filter(id => !hors(id)) }));
      return { ...a, lots };
    });
  }

  /**
   * L'état que le calcul lit : sans liste, l'état lui-même ; avec une liste, ses classes retirées et ajoutées tirées de
   * la liste et des commandes du programme (`idsProgramme`, tous ses jours), et ses équipes sans les cases « NOM/@… » des
   * compagnies hors de la liste (retouche 40.1 c, `equipesDeLaListe`). Rien n'est modifié en place ; quand la traduction
   * ne change rien (juste après « En faire ma liste »), l'état lui-même est rendu.
   */
  function etatEffectif(etat, idsProgramme) {
    if (!etat || !Array.isArray(etat.compagnies)) return etat;
    const L = idsDeLaListe(etat.compagnies), prog = enSet(idsProgramme);
    const X = Array.isArray(etat.exclues) ? etat.exclues : [], A = Array.isArray(etat.ajoutees) ? etat.ajoutees : [];
    // Retirées : celles d'avant qui ne sont pas dans la liste, puis chaque classe du programme hors de la liste.
    const exclues = X.filter(x => !L.has(x)), dejaX = new Set(X);
    for (const x of [...prog].sort()) if (!L.has(x) && !dejaX.has(x)) exclues.push(x);
    // Ajoutées : celles d'avant qui sont dans la liste (les classes ajoutées à la main avant la liste, calculées comme
    // avant), puis chaque classe d'une compagnie aux commandes fixes qu'aucun départ ne porte (partie d). Une classe d'une
    // compagnie « Avec des vols » qu'aucun vol ne porte ne donne rien au calcul (retouche 40.1 a, `sansVol`).
    const ajoutees = A.filter(c => L.has(idDe(c))), dejaA = new Set(A.map(idDe));
    for (const c of etat.compagnies) if (c.fixe) for (const cab of c.classes) {
      const x = P().idClasse(c.nom, cab);
      if (!prog.has(x) && !dejaA.has(x)) ajoutees.push({ cie: c.nom, cabine: cab });
    }
    const ateliers = equipesDeLaListe(etat.ateliers, new Set(etat.compagnies.map(c => c.nom)));
    if (memes(exclues, X) && memes(ajoutees, A) && ateliers === etat.ateliers) return etat;
    return { ...etat, exclues, ajoutees, ...(ateliers === etat.ateliers ? {} : { ateliers }) };
  }

  /**
   * Les classes de la liste qui ne se calculent pas (retouche 40.1 a) : celles d'une compagnie « Avec des vols » qu'aucun
   * vol du programme ne porte (`idsProgramme`, tous ses jours), hors les classes ajoutées à la main. Elles restent dans la
   * liste : la page les propose dans les équipes, les chemins, le tableau des temps et « Commandes », sans les calculer.
   * Sans liste, aucune. @returns {Array<{cie:string, cabine:string}>}
   */
  function sansVol(etat, idsProgramme) {
    if (!etat || !Array.isArray(etat.compagnies)) return [];
    const prog = enSet(idsProgramme), A = new Set((Array.isArray(etat.ajoutees) ? etat.ajoutees : []).map(idDe)), out = [];
    for (const c of etat.compagnies) if (!c.fixe) for (const cab of c.classes) {
      const x = P().idClasse(c.nom, cab);
      if (!prog.has(x) && !A.has(x)) out.push({ cie: c.nom, cabine: cab });
    }
    return out;
  }

  /**
   * La liste que fait un programme (avant la retouche 42.1 g, « En faire ma liste ») : la liste telle qu'elle est
   * aujourd'hui. `listeDesReglages` l'ajoute aux réglages quand un programme importé est chargé. Les compagnies du programme (tous ses jours, départs
   * et retours) et celles des classes ajoutées, rangées par nom ; chacune avec ses commandes d'aujourd'hui — les classes
   * du programme moins les retirées, plus les ajoutées. Une compagnie dont toutes les classes sont retirées y est, sans
   * classe : ses vols restent dans le programme (ses retours vont à la plonge). Une compagnie qu'un service par compagnie
   * nomme (une case « NOM/@… » dans une équipe, des minutes à son nom) y est aussi, même sans vol ni classe : avec la
   * liste, sa case reste dans le calcul, et le résultat ne change pas (retouche 40.1 c).
   */
  function listeDesVols(vols, etat) {
    const e = etat || {}, X = new Set((e.exclues || []).map(String));
    const commandes = new Set([...idsDuProgramme(vols)].filter(x => !X.has(x)));
    for (const c of e.ajoutees || []) { const x = P().idClasse(c.cie, c.cabine); if (!X.has(x)) commandes.add(x); }
    const noms = new Set([...compagniesDuProgramme(vols), ...(e.ajoutees || []).map(c => normaliser(c.cie)), ...compagniesDesServices(e)]);
    return [...noms].filter(Boolean).sort().map(nom => ({ nom, classes: P().CABINES.filter(cab => commandes.has(P().idClasse(nom, cab))) }));
  }

  const objet = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  /** Une commande « NOM/CAB » nommée par un réglage, ou null : une case d'un service par compagnie (« NOM/@… »), une clé de
   *  toutes les compagnies (« * »), une classe inconnue. */
  function commandeDe(id) {
    const t = String(id ?? ''), i = t.lastIndexOf('/');
    if (i <= 0 || t.includes('/@')) return null;
    const cie = normaliser(t.slice(0, i)), cab = t.slice(i + 1).trim().toUpperCase();
    return cie && cie !== '*' && P().CABINES.includes(cab) ? P().idClasse(cie, cab) : null;
  }

  /**
   * Les commandes que nomment les réglages d'une unité (retouche 42.1 g) : chaque compagnie × classe qu'une équipe prépare
   * (ses lots), qui a un chemin à elle (`parcoursClasse`) ou un temps par vol à elle (le barème des temps par vol,
   * `bareme`), ou qui est une classe ajoutée à la main. Les classes retirées n'y sont pas. Un ensemble d'identifiants.
   */
  function commandesDesReglages(etat, bareme) {
    const e = etat || {}, X = new Set((Array.isArray(e.exclues) ? e.exclues : []).map(String)), out = new Set();
    const noter = id => { const x = commandeDe(id); if (x && !X.has(x)) out.add(x); };
    for (const a of Array.isArray(e.ateliers) ? e.ateliers : []) for (const l of (a && Array.isArray(a.lots) ? a.lots : [])) classesDuLot(l).forEach(noter);
    Object.keys(objet(e.parcoursClasse)).forEach(noter);
    for (const table of Object.values(objet(bareme))) Object.keys(objet(table)).forEach(noter);
    for (const c of Array.isArray(e.ajoutees) ? e.ajoutees : []) if (c) noter(String(c.cie ?? '') + '/' + c.cabine);
    return out;
  }

  /**
   * « En faire ma liste » (retouche 42.1 g) : la liste se fait sur les réglages de l'unité, sans attendre aucun vol. Ses
   * commandes sont celles que nomment ses réglages (`commandesDesReglages`) ; ses compagnies, celles de ces commandes et
   * des classes ajoutées, et chaque compagnie qui a une case ou des minutes dans un service par compagnie
   * (`compagniesDesServices`), même sans classe. Rangées par nom.
   * `vols` : le programme importé chargé, ou rien — jamais le programme d'exemple, que la page ne passe pas. Ses compagnies
   * (toutes ses lignes, départs et retours) et ses commandes moins les retirées s'y ajoutent (`listeDesVols`) : juste
   * après le geste, l'état effectif est l'état lui-même, et le calcul rend le même résultat, champ par champ.
   * @returns {Array<{nom:string, classes:string[]}>}
   */
  function listeDesReglages(etat, bareme, vols) {
    const e = etat || {}, commandes = commandesDesReglages(e, bareme), noms = compagniesDesServices(e);
    for (const c of Array.isArray(e.ajoutees) ? e.ajoutees : []) if (c) noms.add(normaliser(c.cie));
    for (const c of vols ? listeDesVols(vols, e) : []) { noms.add(c.nom); for (const cab of c.classes) commandes.add(P().idClasse(c.nom, cab)); }
    for (const x of commandes) noms.add(x.slice(0, x.lastIndexOf('/')));
    return [...noms].filter(Boolean).sort().map(nom => ({ nom, classes: P().CABINES.filter(cab => commandes.has(P().idClasse(nom, cab))) }));
  }

  /**
   * La liste après l'import d'un classeur d'équipes qui porte la feuille « Classes » : cette feuille dit, classe par
   * classe, ce qui est retiré et ce qui est ajouté ; la liste la suit. Les compagnies de la liste restent (sans classe si
   * la feuille les retire toutes), dans leur ordre ; celles qu'une commande de la feuille nomme y entrent, à la suite, par nom.
   * Une classe de la liste qu'aucun vol ne porte, et qui ne se calcule pas (retouche 40.1 a), n'est pas dans la feuille :
   * elle reste, sauf si la feuille la retire.
   * @param liste         la liste d'avant l'import
   * @param idsProgramme  les commandes que porte le programme de vols (tous ses jours)
   * @param etat          l'état importé : ses `exclues` et `ajoutees` viennent de la feuille
   */
  function listeApresClasseur(liste, idsProgramme, etat) {
    const e = etat || {}, X = new Set((e.exclues || []).map(String)), prog = enSet(idsProgramme);
    const commandes = new Set([...prog].filter(x => !X.has(x)));
    for (const c of e.ajoutees || []) { const x = P().idClasse(normaliser(c.cie), c.cabine); if (!X.has(x)) commandes.add(x); }
    for (const x of idsDeLaListe(liste)) if (!prog.has(x) && !X.has(x)) commandes.add(x);
    const avant = (liste || []).map(c => c.nom), deja = new Set(avant);
    const neufs = [...new Set([...commandes].map(x => x.slice(0, x.lastIndexOf('/'))))].filter(n => n && !deja.has(n)).sort();
    return [...avant, ...neufs].map(nom => ({ nom, classes: P().CABINES.filter(cab => commandes.has(P().idClasse(nom, cab))) }));
  }

  /* ---- Les commandes fixes (partie d) ------------------------------------------------------------------------------
   * Une compagnie aux commandes fixes (`fixe`) ne dépend d'aucun vol : chaque jour où elle existe, chacune de ses
   * classes donne au calcul un départ, à son heure, avec sa quantité — comme une ligne du programme. Les classes de même
   * heure partent ensemble, comme les classes d'une ligne.
   * Une fois la compagnie « Fixe, sans vol », le programme importé n'est plus regardé pour elle (évolution 28 b) : ses
   * lignes de départ ne comptent ni pour la quantité, ni pour l'heure, ni pour les jours. Ses départs sont ceux de ses
   * commandes fixes, et eux seuls ; un jour non coché n'en donne aucun, même si le programme porte une ligne. Les
   * retours de ses vols (au programme ou à la planche) restent tels quels. */
  const CHAMP_PAX = { BC: 'bc', PC: 'pc', YC: 'yc', CREW: 'crew', SPML: 'spml' };
  const UN_JOUR = 864e5;
  /** Le jour de la semaine d'une date « AAAA-MM-JJ » : 1 (lundi) à 7 (dimanche). */
  const jourDeLaSemaine = d => new Date(d + 'T00:00:00Z').getUTCDay() || 7;
  const enMinutes = h => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
  const lendemain = d => new Date(Date.parse(d + 'T00:00:00Z') + UN_JOUR).toISOString().slice(0, 10);
  /** Les jours d'un programme daté, du premier au dernier ; `[null]` pour un programme sans date (une journée type). */
  function joursDuProgramme(vols) {
    const dates = [...new Set(vols.filter(v => v && v.date).map(v => v.date))].sort();
    if (!dates.length) return [null];
    const out = [];
    for (let d = dates[0]; d <= dates[dates.length - 1]; d = lendemain(d)) out.push(d);
    return out;
  }
  /**
   * Les départs d'une compagnie aux commandes fixes, un jour (`date` ; null pour un programme sans date, où la commande
   * existe si elle a au moins un jour coché) : sa quantité, à son heure, les jours cochés seulement. `sansCamion` : les
   * compagnies que le handling ne charge pas (`sansChargement`) — « Part en camion » décochée (évolution 28 c).
   */
  function departsFixes(c, date, sansCamion) {
    const parHeure = new Map();
    for (const cab of c.classes) {
      const f = (c.fixe || {})[cab] || { quantite: 0, jours: JOURS, heure: HEURE_FIXE };
      const coche = date ? f.jours.includes(jourDeLaSemaine(date)) : f.jours.length > 0;
      const q = coche ? f.quantite : 0;
      if (q > 0) parHeure.set(f.heure, { ...parHeure.get(f.heure), [cab]: q });
    }
    const heures = [...parHeure.keys()].sort();
    return heures.map(h => {
      const pax = parHeure.get(h), v = { id: c.nom + '-FIXE' + (heures.length > 1 ? '-' + h.replace(':', '') : ''), cie: c.nom, sens: 'DEP', avion: '', std: enMinutes(h), sta: null };
      for (const cab of P().CABINES) v[CHAMP_PAX[cab]] = pax[cab] || 0;
      // « Part en camion », « Revient à la plonge » décochés (évolution 27 b) : le moteur les lit sur le départ. « Part en
      // camion » se lit dans `sansChargement`, le seul endroit où il est rangé (évolution 28 c).
      if (sansCamion && sansCamion.has(c.nom)) v.camion = false;
      if (c.plonge === false) v.plonge = false;
      return date ? { ...v, date } : v;
    });
  }

  /* ---- Le rattachement des lignes de l'import (partie e) -----------------------------------------------------------
   * Avec une liste, l'import ne crée plus de compagnie : chaque ligne du programme est rattachée à une compagnie de la
   * liste, par les règles de tri de l'import qui existent (moteur/import-flights.js) :
   *   - sa compagnie est un nom de la liste : elle y reste, telle quelle ;
   *   - sinon, la table des codes compagnie la mène à un nom de la liste : elle y est rattachée ;
   *   - sinon, son code est parmi les ICAO exclus : elle est ignorée ;
   *   - sinon, elle n'est rattachée à rien : elle n'est pas comptée, et « Contrôles » le dit, un point par code.
   * Le nom de la liste passe avant la table : une ligne déjà dans une compagnie de la liste n'en change pas. */
  const SANS_REGLES = { compagnies: {}, icaoExclus: [] };
  /** La clé des règles d'import dans le stockage et dans une sauvegarde complète. */
  const CLE_REGLES = 'ory-import-winrest-v1';
  /**
   * Les lignes d'un programme rattachées à la liste. `regles` : les règles d'import (complètes), ou rien (aucune table,
   * aucun code exclu). Rend les lignes gardées (le programme lui-même quand toutes y sont déjà), leur nombre, celui des
   * lignes ignorées, et les codes non rattachés, rangés par code : { code, vols (lignes), classes (celles de leurs départs) }.
   * Les lignes de départ d'une compagnie « Fixe, sans vol » (évolution 28 b) sont rattachées à elle, mais comptées à part
   * (`fixes`), pas parmi les vols rattachés : elles ne comptent pas (`avecLesFixes` les retire).
   */
  function rattacher(vols, liste, regles) {
    const noms = new Set((liste || []).map(c => c.nom)), R = regles || SANS_REGLES, table = new Map();
    const fixes = new Set((liste || []).filter(c => c && c.fixe).map(c => c.nom));
    for (const [k, v] of Object.entries(R.compagnies || {})) { const c = normaliser(k); if (c && !table.has(c)) table.set(c, normaliser(v)); }
    const exclus = new Set((R.icaoExclus || []).map(normaliser)), hors = new Map(), out = [];
    let rattaches = 0, ignores = 0, lignesFixes = 0;
    const garder = (v, nom) => { out.push(v); if (v.sens === 'DEP' && fixes.has(nom)) lignesFixes++; else rattaches++; };
    for (const v of vols || []) {
      const code = normaliser(v && v.cie), cible = table.get(code);
      if (noms.has(code)) garder(v, code);
      else if (cible && noms.has(cible)) garder({ ...v, cie: cible }, cible);
      else if (exclus.has(code)) ignores++;
      else { if (!hors.has(code)) hors.set(code, []); hors.get(code).push(v); }
    }
    const nonRattaches = [...hors.keys()].sort().map(code => {
      const ids = idsDuProgramme(hors.get(code));
      return { code, vols: hors.get(code).length, classes: P().CABINES.filter(cab => ids.has(P().idClasse(code, cab))) };
    });
    const memesLignes = out.length === (vols || []).length && out.every((v, i) => v === vols[i]);
    return { vols: memesLignes ? vols : out, rattaches, ignores, nonRattaches, fixes: lignesFixes };
  }

  /**
   * Le programme de vols que le calcul lit. Sans liste, le programme lui-même (le même objet). Avec une liste, ses lignes
   * rattachées à la liste (`rattacher`, d'après les règles d'import `regles`) ; puis, s'il y a des compagnies aux
   * commandes fixes, leurs lignes de départ retirées, et leurs départs fixes ajoutés à la fin, jour par jour (évolution
   * 28 b : le programme n'est plus regardé pour elles). Quand rien ne change (la liste d'aujourd'hui, toutes les lignes
   * y sont, aucune commande fixe), le programme lui-même.
   */
  function preparerVols(vols, etat, regles) {
    if (!etat || !Array.isArray(etat.compagnies) || !Array.isArray(vols)) return vols;
    return avecLesFixes(rattacher(vols, etat.compagnies, regles).vols, etat);
  }
  function avecLesFixes(vols, etat) {
    const fixes = etat.compagnies.filter(c => c && c.fixe);
    if (!fixes.length) return vols;
    const noms = new Set(fixes.map(c => c.nom));
    const gardes = vols.filter(v => !(v && v.sens === 'DEP' && noms.has(normaliser(v.cie))));
    // Les jours sont ceux du programme entier : ses lignes, celles des compagnies fixes comprises, disent sa période.
    const sansCamion = sansCamionDe(etat);
    const fin = joursDuProgramme(vols).flatMap(date => fixes.flatMap(c => departsFixes(c, date, sansCamion)));
    if (gardes.length === vols.length && !fin.length) return vols;
    return [...gardes, ...fin];
  }

  /**
   * Les départs des commandes fixes d'un programme préparé (évolution 27 c) : chaque départ d'une compagnie « Fixe, sans
   * vol » de la liste — `preparerVols` a remplacé ses lignes par ses commandes fixes. Le nombre de vols affiché ne les
   * compte pas ; une page qui liste les départs leur garde leur ligne, avec le mot « fixe ». Rend leurs identifiants ;
   * sans liste, ou sans compagnie fixe, aucun.
   */
  function idsDesDepartsFixes(vols, liste) {
    const fixes = new Set((Array.isArray(liste) ? liste : []).filter(c => c && c.fixe).map(c => normaliser(c.nom)));
    if (!fixes.size) return new Set();
    return new Set((vols || []).filter(v => v && (v.sens || 'DEP') === 'DEP' && fixes.has(normaliser(v.cie))).map(v => String(v.id)));
  }

  /**
   * Une sauvegarde complète et ses vols, prêts pour le moteur (les outils) : sans liste, les mêmes objets ; avec une
   * liste, les vols préparés et l'état des équipes qui en porte la traduction (`etatEffectif`). La liste elle-même
   * reste dans l'état : le moteur ne la lit pas.
   */
  function preparerSauvegarde(sauvegarde, vols) {
    const c = sauvegarde && sauvegarde.contenu, brut = c && c['ory-ateliers-v1'];
    if (!brut || typeof brut !== 'object' || brut.compagnies === undefined) return { sauvegarde, vols };
    const etat = { ...brut, compagnies: lire(brut.compagnies) };
    if (!etat.compagnies) return { sauvegarde, vols };
    // « Part en camion » décochée : dans `sansChargement` ; une sauvegarde d'avant le dit encore dans la liste (évolution 28 c).
    etat.sansChargement = [...(Array.isArray(brut.sansChargement) ? brut.sansChargement : []).map(normaliser), ...camionsDecoches(brut.compagnies)];
    // L'état tel que la page le tient : ses retirées sans double, ses ajoutées nommées en majuscules.
    etat.exclues = [...new Set((Array.isArray(brut.exclues) ? brut.exclues : []).map(String))];
    etat.ajoutees = (Array.isArray(brut.ajoutees) ? brut.ajoutees : []).map(x => ({ cie: normaliser(x && x.cie), cabine: x && x.cabine }));
    // Les règles de tri de l'import, gardées dans la sauvegarde (validées comme à la restauration) ; sans elles, aucune.
    const regles = c[CLE_REGLES] === undefined ? null : W().lireEnveloppe(c[CLE_REGLES]);
    const v = preparerVols(vols, etat, regles), eff = etatEffectif(etat, idsDuProgramme(v));
    if (eff === etat && v === vols) return { sauvegarde, vols };
    // Les équipes sans les cases des compagnies hors de la liste (retouche 40.1 c), quand il y en a.
    const ateliers = eff.ateliers === etat.ateliers ? {} : { ateliers: eff.ateliers };
    return { sauvegarde: { ...sauvegarde, contenu: { ...c, 'ory-ateliers-v1': { ...brut, exclues: eff.exclues, ajoutees: eff.ajoutees, ...ateliers } } }, vols: v };
  }

  /**
   * Évolution 55 (f) : les repas d'une classe que sa compagnie n'a pas cochée — ils sortent du calcul. Par compagnie de la
   * liste (une compagnie aux commandes fixes n'en a pas : ses vols sont ses commandes fixes), chaque classe hors de ses
   * classes cochées, et qui n'est pas retirée (une classe retirée, ou dite voulue, est dans `etat.exclues`) : ses repas et
   * ses vols au départ, dans `vols` (la journée du programme préparé). Ne comptent pas : les vols de `o.ignores` (les vols
   * fictifs de l'import, leurs identifiants). Un repas spécial réuni à sa cabine par les règles d'import est compté dans
   * sa cabine : il n'est pas un repas spécial du vol. Sans liste, aucune.
   * @returns {Array<{cie:string, classes:Array<{cabine:string, repas:number, vols:number}>, repas:number, vols:number}>}
   */
  function classesNonCochees(etat, vols, o = {}) {
    if (!etat || !Array.isArray(etat.compagnies)) return [];
    const X = new Set((Array.isArray(etat.exclues) ? etat.exclues : []).map(String)), ignores = enSet(o.ignores);
    const par = new Map(etat.compagnies.filter(c => c && !c.fixe).map(c => [c.nom, { c, classes: new Map(), vols: new Set() }]));
    for (const v of Array.isArray(vols) ? vols : []) {
      if (!v || (v.sens || 'DEP') !== 'DEP' || ignores.has(String(v.id))) continue;
      const x = par.get(normaliser(v.cie));
      if (!x) continue;
      for (const cab of P().CABINES) {
        const n = Number(v[CHAMP_PAX[cab]]) || 0;
        if (n <= 0 || x.c.classes.includes(cab) || X.has(P().idClasse(x.c.nom, cab))) continue;
        const k = x.classes.get(cab) || { cabine: cab, repas: 0, vols: 0 };
        k.repas += n; k.vols++; x.classes.set(cab, k); x.vols.add(String(v.id));
      }
    }
    return [...par.values()].filter(x => x.classes.size).map(x => {
      const classes = P().CABINES.filter(c => x.classes.has(c)).map(c => x.classes.get(c));
      return { cie: x.c.nom, classes, repas: classes.reduce((n, k) => n + k.repas, 0), vols: x.vols.size };
    });
  }

  const api = { MAX_COMPAGNIES, DELAI_MAX, JOURS, HEURE_FIXE, normaliser, lire, lireFixe, lireDelais, camionsDecoches, idsDeLaListe, idsDuProgramme, compagniesDuProgramme, etatEffectif, sansVol, listeDesVols, commandesDesReglages, listeDesReglages, listeApresClasseur, rattacher, preparerVols, idsDesDepartsFixes, preparerSauvegarde, classesNonCochees };
  if (enNode) module.exports = api;
  else root.OrlyCompagnies = api;
})(typeof window !== 'undefined' ? window : globalThis);
