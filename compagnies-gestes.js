/* ==========================================================================
 *  LES GESTES SUR UNE COMPAGNIE (version 1, évolution 26 c)
 *
 *  L'ajouter « comme une autre » ou en partant de zéro, la renommer, la
 *  retirer, lui ajouter ou lui ôter une classe. Une compagnie se nomme à
 *  plusieurs endroits de l'état des équipes (`ory-ateliers-v1`) et des temps
 *  par vol (`ory-modele-v1`, son barème) :
 *    - la liste des compagnies, les classes retirées et ajoutées ;
 *    - le chemin de chaque classe (`parcoursClasse`, « NORD/BC ») ;
 *    - les équipes : ce qu'elles préparent (`lots`), leurs heures propres
 *      (`minutes`) et les débits du robot (`debits`), commande par commande ;
 *      les compagnies qu'elles servent (`compagnies`, `longs`) ; leurs réglages
 *      par compagnie (`CHAMPS_PAR_COMPAGNIE`) ; la règle ⚡ (`condition.cie`) ;
 *    - les catégories d'un service (leurs minutes par compagnie) ;
 *    - les compagnies sans chargement en camion (`sansChargement`) ;
 *    - le délai propre d'une compagnie (`delaisCompagnies`, évolution 52 b) ;
 *    - les temps par vol de chaque service (le barème, « NORD/BC »).
 *
 *  « Comme une autre » copie, classe par classe, ce que le modèle a : son
 *  chemin, l'équipe de chaque étape (un lot à part, juste après celui du
 *  modèle), ses heures propres et ses débits, ses temps par vol ; et, pour la
 *  compagnie, ses réglages par compagnie, les équipes qui la servent, ses
 *  catégories, le chargement en camion ou non et son délai propre. Les fournisseurs viennent du
 *  chemin : copier le chemin les copie ; ceux qu'une commande du modèle règle
 *  autrement que son chemin (`fournisseursCommandes`, évolution 33) se copient
 *  avec elle. Une classe que le modèle n'a pas suit
 *  le chemin habituel de sa classe et est marquée « à compléter ». La règle ⚡
 *  d'une équipe (« si NORD a assez de vols ») reste au modèle.
 *
 *  Une compagnie « Fixe, sans vol » (partie d) : ses commandes fixes, classe
 *  par classe — une quantité par jour, ses jours, son heure de départ ; et,
 *  pour la compagnie, « Part en camion » et « Revient à la plonge »
 *  (évolution 27 b), cochées au départ. « Part en camion » décochée : la
 *  compagnie est dans la liste des compagnies que le handling ne charge pas
 *  (`sansChargement`), un seul réglage (évolution 28 c).
 *
 *  Après chaque geste, les classes retirées et ajoutées d'avant suivent la
 *  liste (`aligner`) : le code d'avant, qui ne lit pas la liste, lit les mêmes
 *  commandes. Une commande ôtée de la liste (sa compagnie retirée, sa classe
 *  ôtée) emporte ses fournisseurs à elle (évolution 33). Module pur : rien
 *  n'est modifié en place ; testé en Node.
 * ==========================================================================*/
(function (root) {
  'use strict';
  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const P = () => (enNode ? require('./moteur/production.js') : root.MoteurProduction);
  const CO = () => (enNode ? require('./compagnies.js') : root.OrlyCompagnies);

  /** Les réglages d'une équipe qui se donnent par compagnie (« * » : toutes) : une valeur par nom de compagnie. */
  const CHAMPS_PAR_COMPAGNIE = ['durees', 'allers', 'retours', 'volsCamion', 'minutesVol', 'escale', 'quaiDepart', 'quaiRetour', 'quaiParVol', 'dechargement'];
  /** Les listes de compagnies d'une équipe : celles qu'elle sert, les long-courriers du handling. */
  const LISTES_DE_COMPAGNIES = ['compagnies', 'longs'];
  /** Les réglages d'une équipe qui se donnent par commande (« NORD/BC ») : ses heures propres, les débits du robot. */
  const CHAMPS_PAR_COMMANDE = ['minutes', 'debits'];

  const clone = x => JSON.parse(JSON.stringify(x));
  /** Un objet aux clés rangées : les délais des compagnies s'écrivent dans l'ordre des noms, comme `lireDelais` les lit. */
  const trie = o => Object.fromEntries(Object.entries(o).sort((a, b) => a[0].localeCompare(b[0])));
  const nom = c => CO().normaliser(c);
  /** La compagnie d'une commande (« NORD/BC », « NORD/@ARM ») et ce qui suit. */
  const couper = id => { const t = String(id), i = t.lastIndexOf('/'); return i > 0 ? [t.slice(0, i), t.slice(i + 1)] : [t, '']; };
  const estObjet = o => !!o && typeof o === 'object' && !Array.isArray(o);

  /**
   * Un nom de compagnie neuf, mis au propre, ou une erreur qui dit quoi corriger : vide, une barre « / », trop long, déjà
   * dans la liste (`noms`, hors `sauf`, l'ancien nom d'une compagnie qu'on renomme).
   */
  function nomNeuf(brut, noms, sauf) {
    const n = nom(brut);
    if (!n) throw new Error('Nommez la compagnie.');
    if (String(brut ?? '').trim().length > 40) throw new Error('Un nom de compagnie tient en 40 caractères.');
    if (n.includes('/')) throw new Error('Le nom d’une compagnie ne porte pas de « / ».');
    if (n === '*') throw new Error('« * » veut dire « toutes les compagnies » : choisissez un autre nom.');
    if ((noms || []).some(x => x === n && x !== sauf)) throw new Error('La compagnie ' + n + ' est déjà dans la liste.');
    return n;
  }

  /**
   * Les commandes que copie « comme une autre » : celles des classes communes, et chaque case « MODÈLE/@… » que portent
   * les équipes (leurs lots, leurs heures propres, leurs débits) ou le barème, quel que soit le service par compagnie
   * (retouche 40.1 c ; avant, la case de l'armement seule).
   */
  function correspondance(modele, neuf, cabines, etat, bareme) {
    const m = new Map(cabines.map(cab => [P().idClasse(modele, cab), P().idClasse(neuf, cab)]));
    if (!m.size) return m;
    const cases = new Set([modele + '/@ARM']);
    const voir = id => { const [c, suite] = couper(id); if (c === modele && suite.startsWith('@')) cases.add(c + '/' + suite); };
    for (const a of (etat && Array.isArray(etat.ateliers) ? etat.ateliers : [])) {
      for (const l of (a && Array.isArray(a.lots) ? a.lots : [])) (Array.isArray(l) ? l : (l && l.classes) || []).forEach(voir);
      for (const k of CHAMPS_PAR_COMMANDE) if (a && estObjet(a[k])) Object.keys(a[k]).forEach(voir);
    }
    for (const t of Object.values(bareme || {})) if (estObjet(t)) Object.keys(t).forEach(voir);
    for (const id of [...cases].sort()) m.set(id, neuf + '/' + couper(id)[1]);
    return m;
  }

  /** Dans les équipes : un lot à part pour la compagnie neuve, juste après chaque lot du modèle qui porte une de ses commandes. */
  function copierLots(lots, ids) {
    const out = [];
    for (const lot of lots || []) {
      out.push(lot);
      const neufs = [].concat(lot).filter(id => ids.has(id)).map(id => ids.get(id));
      if (neufs.length) out.push(neufs);
    }
    return out;
  }

  /** Une équipe, avec les réglages du modèle copiés pour la compagnie neuve. */
  function copierEquipe(a, modele, neuf, ids) {
    const b = { ...a, lots: copierLots(a.lots, ids) };
    for (const k of CHAMPS_PAR_COMMANDE) if (estObjet(a[k])) {
      const t = { ...a[k] };
      for (const [de, vers] of ids) if (de in a[k]) t[vers] = a[k][de];
      b[k] = t;
    }
    for (const k of CHAMPS_PAR_COMPAGNIE) if (estObjet(a[k]) && modele in a[k]) b[k] = { ...a[k], [neuf]: a[k][modele] };
    for (const k of LISTES_DE_COMPAGNIES) if (Array.isArray(a[k]) && a[k].includes(modele) && !a[k].includes(neuf)) b[k] = [...a[k], neuf];
    return b;
  }

  /**
   * « Comme une autre compagnie » : la compagnie neuve reprend les réglages du modèle, classe par classe.
   * @param {object} etat     l'état des équipes
   * @param {object} bareme   les temps par vol ({ service: { « NORD/BC »: minutes } })
   * @param {{modele:string, nom:string, cabines:string[], classesModele:string[]}} o
   *   cabines : les classes de la compagnie neuve ; classesModele : celles du modèle
   * @returns {{etat:object, bareme:object, communes:string[], aCompleter:string[]}}
   */
  function copier(etat, bareme, o) {
    const modele = nom(o.modele), neuf = nom(o.nom), cab = P().CABINES.filter(c => (o.cabines || []).includes(c));
    const communes = cab.filter(c => (o.classesModele || []).includes(c)), aCompleter = cab.filter(c => !communes.includes(c));
    const ids = correspondance(modele, neuf, communes, etat, bareme);
    const e = clone(etat), b = clone(bareme || {});
    if (communes.length) {
      const pc = e.parcoursClasse || {};
      for (const [de, vers] of ids) if (pc[de]) pc[vers] = pc[de];
      if (Object.keys(pc).length) e.parcoursClasse = pc;
      // Les fournisseurs qu'une commande du modèle règle autrement que son chemin (évolution 33) : la copie les a aussi.
      const fc = estObjet(e.fournisseursCommandes) ? e.fournisseursCommandes : null;
      if (fc) for (const [de, vers] of ids) if (estObjet(fc[de])) fc[vers] = clone(fc[de]);
      e.ateliers = (e.ateliers || []).map(a => copierEquipe(a, modele, neuf, ids));
      for (const [service, liste] of Object.entries(e.categories || {}))
        e.categories[service] = (liste || []).map(k => (k && estObjet(k.minutes) && modele in k.minutes ? { ...k, minutes: { ...k.minutes, [neuf]: k.minutes[modele] } } : k));
      if (Array.isArray(e.sansChargement) && e.sansChargement.includes(modele) && !e.sansChargement.includes(neuf)) e.sansChargement = [...e.sansChargement, neuf];
      // Le délai propre du modèle (évolution 52 b), s'il en a un.
      if (estObjet(e.delaisCompagnies) && modele in e.delaisCompagnies) e.delaisCompagnies = trie({ ...e.delaisCompagnies, [neuf]: e.delaisCompagnies[modele] });
      for (const table of Object.values(b)) if (estObjet(table)) for (const [de, vers] of ids) if (de in table) table[vers] = table[de];
    }
    return { etat: e, bareme: b, communes, aCompleter };
  }

  /** Un identifiant de commande (ou un nom de compagnie) avec le nouveau nom, quand il nomme l'ancien. */
  const renommerId = (id, ancien, neuf) => { const [c, suite] = couper(id); return c === ancien ? (suite ? neuf + '/' + suite : neuf) : id; };
  const renommerCles = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [f(k), v]));

  /** Une équipe, sa compagnie renommée partout où elle la nomme. */
  function renommerEquipe(a, ancien, neuf) {
    const id = x => renommerId(x, ancien, neuf), cie = x => (x === ancien ? neuf : x);
    const b = { ...a, lots: (a.lots || []).map(l => [].concat(l).map(id)) };
    for (const k of CHAMPS_PAR_COMMANDE) if (estObjet(a[k])) b[k] = renommerCles(a[k], id);
    for (const k of CHAMPS_PAR_COMPAGNIE) if (estObjet(a[k])) b[k] = renommerCles(a[k], cie);
    for (const k of LISTES_DE_COMPAGNIES) if (Array.isArray(a[k])) b[k] = a[k].map(cie);
    if (a.condition && a.condition.cie === ancien) b.condition = { ...a.condition, cie: neuf };
    return b;
  }

  /**
   * Renommer une compagnie : partout où l'état des équipes et le barème la nomment. Ses réglages restent les siens.
   * @returns {{etat:object, bareme:object}}
   */
  function renommer(etat, bareme, ancienBrut, neufBrut) {
    const ancien = nom(ancienBrut), neuf = nom(neufBrut);
    const id = x => renommerId(x, ancien, neuf), cie = x => (x === ancien ? neuf : x);
    const e = clone(etat), b = clone(bareme || {});
    if (Array.isArray(e.compagnies)) e.compagnies = e.compagnies.map(c => (c.nom === ancien ? { ...c, nom: neuf } : c));
    e.exclues = (e.exclues || []).map(id);
    e.ajoutees = (e.ajoutees || []).map(c => ({ ...c, cie: cie(c.cie) }));
    if (estObjet(e.parcoursClasse)) e.parcoursClasse = renommerCles(e.parcoursClasse, id);
    if (estObjet(e.fournisseursCommandes)) e.fournisseursCommandes = renommerCles(e.fournisseursCommandes, id);
    e.ateliers = (e.ateliers || []).map(a => renommerEquipe(a, ancien, neuf));
    for (const [service, liste] of Object.entries(e.categories || {}))
      e.categories[service] = (liste || []).map(k => (k && estObjet(k.minutes) ? { ...k, minutes: renommerCles(k.minutes, cie) } : k));
    if (Array.isArray(e.sansChargement)) e.sansChargement = e.sansChargement.map(cie);
    if (estObjet(e.delaisCompagnies)) e.delaisCompagnies = trie(renommerCles(e.delaisCompagnies, cie));
    for (const [service, table] of Object.entries(b)) if (estObjet(table)) b[service] = renommerCles(table, id);
    return { etat: e, bareme: b };
  }

  /**
   * Les classes retirées et ajoutées d'avant, alignées sur la liste (celles que le calcul lit) : le code d'avant, qui ne
   * lit pas la liste, lit alors les mêmes commandes. Sans liste, l'état lui-même.
   * Évolution 55 (f) : avec l'état d'avant le geste (`avant`, qui a sa liste), les classes retirées ne sont plus que celles
   * que l'utilisateur a retirées : les retirées d'avant qui restent hors de la liste, et les classes du programme que ce
   * geste ôte de la liste. Une classe du programme que sa compagnie n'a jamais cochée n'y entre plus : elle n'est pas
   * retirée, « Contrôles » dit ses repas (`classesNonCochees`). Le calcul n'en dépend pas (`etatEffectif` la retire).
   */
  function aligner(etat, idsProgramme, avant) {
    const eff = CO().etatEffectif(etat, idsProgramme);
    if (eff === etat) return etat;
    return { ...etat, exclues: avant && Array.isArray(avant.compagnies) ? retireesParLUtilisateur(etat, idsProgramme, avant) : eff.exclues.slice(),
      ajoutees: eff.ajoutees.map(c => ({ ...c })) };
  }
  /** Les classes que l'utilisateur a retirées après un geste (voir `aligner`). */
  function retireesParLUtilisateur(etat, idsProgramme, avant) {
    const L = CO().idsDeLaListe(etat.compagnies), avantL = CO().idsDeLaListe(avant.compagnies);
    const exclues = (Array.isArray(etat.exclues) ? etat.exclues : []).map(String).filter(x => !L.has(x)), deja = new Set(exclues);
    for (const x of [...new Set(idsProgramme || [])].map(String).sort()) if (!L.has(x) && avantL.has(x) && !deja.has(x)) exclues.push(x);
    return [...new Set(exclues)];
  }

  /**
   * La liste d'un état : la sienne, ou, pour une unité d'avant, celle de « En faire ma liste », faite sur ses réglages
   * (retouche 42.1 g, `listeDesReglages`). `vols` : le programme importé, ou rien (jamais le programme d'exemple). La page
   * passe l'état avec cette liste déjà faite, temps par vol compris (sim.js) ; ici, sans le barème, ils n'y entrent pas.
   */
  function listeDe(etat, vols) {
    return Array.isArray(etat.compagnies) ? etat.compagnies : CO().listeDesReglages(etat, null, vols || null);
  }

  /**
   * Ajouter une compagnie à la liste, avec ses classes. Une unité d'avant reçoit d'abord sa liste (`listeDe`).
   * @param {{nom:string, cabines:string[], fixe?:boolean, aCompleter?:string[]}} o
   */
  function ajouterALaListe(etat, vols, o) {
    const liste = listeDe(etat, vols), cabines = P().CABINES.filter(c => (o.cabines || []).includes(c));
    const aCompleter = cabines.filter(c => (o.aCompleter || []).includes(c));
    const c = { nom: nom(o.nom), classes: cabines, ...(aCompleter.length ? { aCompleter } : {}), ...(o.fixe ? { fixe: {} } : {}) };
    return { ...etat, compagnies: [...liste.filter(x => x.nom !== c.nom), c] };
  }

  /**
   * L'état `e` (une copie), sans les fournisseurs propres (évolution 33) des commandes que `part` désigne : une commande
   * retirée emporte ses choix. Une liste vidée part, comme `valider` la laisse ; sans rien à retirer, `e` tel quel.
   */
  function sansLesFournisseursDe(e, part) {
    const fc = estObjet(e.fournisseursCommandes) ? e.fournisseursCommandes : null;
    if (!fc || !Object.keys(fc).some(part)) return e;
    const garde = Object.fromEntries(Object.entries(fc).filter(([id]) => !part(id)));
    if (Object.keys(garde).length) return { ...e, fournisseursCommandes: garde };
    const { fournisseursCommandes, ...reste } = e;
    return reste;
  }

  /**
   * Retirer une compagnie de la liste. Ses réglages restent (ses vols, s'il y en a, ne comptent plus) : « Annuler » la rend.
   * Ses commandes emportent leurs fournisseurs à elles (évolution 33).
   */
  function retirerDeLaListe(etat, vols, nomBrut) {
    const n = nom(nomBrut);
    return sansLesFournisseursDe({ ...etat, compagnies: listeDe(etat, vols).filter(c => c.nom !== n) }, id => couper(id)[0] === n);
  }

  /**
   * Ajouter ou ôter une classe d'une compagnie de la liste ; ôtée, elle n'est plus « à compléter », et emporte ses
   * fournisseurs à elle (évolution 33).
   */
  function classe(etat, vols, nomBrut, cabine, dedans) {
    const n = nom(nomBrut), part = id => !dedans && id === P().idClasse(n, cabine);
    return sansLesFournisseursDe({ ...etat, compagnies: listeDe(etat, vols).map(c => {
      if (c.nom !== n) return c;
      const classes = P().CABINES.filter(x => (x === cabine ? dedans : c.classes.includes(x)));
      const aCompleter = (c.aCompleter || []).filter(x => classes.includes(x) && (dedans || x !== cabine));
      const { aCompleter: _, ...reste } = c;
      return { ...reste, classes, ...(aCompleter.length ? { aCompleter } : {}) };
    }) }, part);
  }

  /** « C'est complet » : la classe d'une compagnie n'est plus à compléter. */
  function complete(etat, nomBrut, cabine) {
    const n = nom(nomBrut);
    if (!Array.isArray(etat.compagnies)) return etat;
    return { ...etat, compagnies: etat.compagnies.map(c => {
      if (c.nom !== n || !(c.aCompleter || []).includes(cabine)) return c;
      const { aCompleter, ...reste } = c, garde = aCompleter.filter(x => x !== cabine);
      return { ...reste, ...(garde.length ? { aCompleter: garde } : {}) };
    }) };
  }

  /* ---- Les commandes fixes (partie d) ---------------------------------------------------------------------------- */

  /**
   * Une compagnie « Avec des vols » (`fixe` faux) ou « Fixe, sans vol ». Ses réglages fixes restent tant qu'elle l'est ;
   * repassée « Avec des vols », ils partent, avec ses deux cases (« Annuler » les rend). « Part en camion » décochée
   * (évolution 28 c) : la compagnie quitte la liste des compagnies que le handling ne charge pas si un handling la charge,
   * comme à la relecture d'une sauvegarde ; sinon elle y reste (ses vols, sans chargement, c'est voulu).
   */
  function typeDeCommandes(etat, vols, nomBrut, fixe) {
    const n = nom(nomBrut), liste = listeDe(etat, vols), avant = liste.find(c => c.nom === n);
    const out = { ...etat, compagnies: liste.map(c => {
      if (c.nom !== n || !!c.fixe === !!fixe) return c;
      const { fixe: _, camion: _c, plonge: _p, ...reste } = c;
      return fixe ? { ...reste, fixe: {} } : reste;
    }) };
    const sans = Array.isArray(etat.sansChargement) ? etat.sansChargement : [];
    if (fixe || !avant || !avant.fixe || !sans.includes(n) || !chargeeParUnHandling(etat, n)) return out;
    const reste = sans.filter(x => x !== n);
    if (reste.length) out.sansChargement = reste; else delete out.sansChargement;
    return out;
  }
  /** Un handling de l'unité charge-t-il la compagnie `n` ? Sa liste de compagnies vide : il les charge toutes. */
  function chargeeParUnHandling(etat, n) {
    return (etat.ateliers || []).some(a => a && a.type === 'handling' && (!(a.compagnies || []).length || a.compagnies.map(nom).includes(n)));
  }

  /**
   * « Part en camion » (`{ camion }`) et « Revient à la plonge » (`{ plonge }`) d'une compagnie « Fixe, sans vol »
   * (évolution 27 b). « Revient à la plonge » : cochée, la case ne s'écrit pas (une valeur absente vaut « cochée ») ;
   * décochée, `false`. « Part en camion » se range dans la liste des compagnies que le handling ne charge pas
   * (`sansChargement`), un seul réglage (évolution 28 c) : décochée, la compagnie y entre ; cochée, elle en sort.
   */
  function reglerDepart(etat, vols, nomBrut, o) {
    const n = nom(nomBrut), liste = listeDe(etat, vols), c = liste.find(x => x.nom === n);
    if (!c || !c.fixe) throw new Error(n + ' n’a pas de commandes fixes : choisissez d’abord « Fixe, sans vol ».');
    const cases = Object.keys(o || {}).filter(k => k === 'camion' || k === 'plonge');
    if (!cases.length || cases.some(k => typeof o[k] !== 'boolean')) throw new Error('« Part en camion » et « Revient à la plonge » se cochent ou se décochent.');
    const { camion: _c, ...neuf } = c;
    if (cases.includes('plonge')) { if (o.plonge) delete neuf.plonge; else neuf.plonge = false; }
    const out = { ...etat, compagnies: liste.map(x => (x.nom === n ? neuf : x)) };
    if (!cases.includes('camion')) return out;
    const sans = (Array.isArray(etat.sansChargement) ? etat.sansChargement : []).filter(x => x !== n).concat(o.camion ? [] : [n]).sort();
    if (sans.length) out.sansChargement = sans; else delete out.sansChargement;
    return out;
  }

  /** La commande fixe d'une classe, telle que le calcul la lit : celle de la compagnie, ou celle de départ. */
  function fixeDe(c, cabine) {
    const f = (c && c.fixe && c.fixe[cabine]) || {};
    return { quantite: f.quantite ?? 0, jours: Array.isArray(f.jours) ? f.jours.slice() : CO().JOURS.slice(), heure: f.heure || CO().HEURE_FIXE };
  }

  const QUANTITE_MAX = 99999;
  /**
   * Régler la commande fixe d'une classe : `{ quantite }` (par jour), `{ heure }` (« HH:MM ») ou `{ jour, coche }` (1 :
   * lundi … 7 : dimanche). Une valeur fausse est refusée : l'erreur dit quoi faire.
   */
  function reglerFixe(etat, vols, nomBrut, cabine, o) {
    const n = nom(nomBrut), liste = listeDe(etat, vols), c = liste.find(x => x.nom === n);
    if (!c || !c.fixe) throw new Error(n + ' n’a pas de commandes fixes : choisissez d’abord « Fixe, sans vol ».');
    if (!c.classes.includes(cabine)) throw new Error(n + ' n’a pas cette classe : cochez-la d’abord.');
    const f = fixeDe(c, cabine);
    if ('quantite' in o) {
      const t = String(o.quantite ?? '').trim(), q = Number(t);
      if (!/^\d+$/.test(t) || q > QUANTITE_MAX) throw new Error('La quantité par jour est un nombre entier, de 0 à 99 999.');
      f.quantite = q;
    }
    if ('heure' in o) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(o.heure))) throw new Error('Une heure est attendue : tapez par exemple 0430, 4:30 ou 4h30.');
      f.heure = String(o.heure);
    }
    if ('jour' in o) {
      if (!CO().JOURS.includes(o.jour)) throw new Error('Un jour de la semaine est attendu : de 1 (lundi) à 7 (dimanche).');
      f.jours = CO().JOURS.filter(j => (j === o.jour ? !!o.coche : f.jours.includes(j)));
    }
    return { ...etat, compagnies: liste.map(x => (x.nom === n ? { ...x, fixe: { ...x.fixe, [cabine]: f } } : x)) };
  }

  /* ---- Le délai d'une compagnie (évolution 52 b) ------------------------------------------------------------------ */

  /** Le refus d'un délai de compagnie : ce qu'il faut faire, en moins de douze mots. */
  const REFUS_DELAI = 'Refusé : de 0 à 720 minutes, ou vide.';
  /**
   * « Repas prêts combien de minutes avant le départ ? » d'une compagnie : un nombre entier de 0 à 720 (0 : prêts à
   * l'heure du départ), gardé dans `delaisCompagnies` ; vide, la compagnie suit le délai des Réglages et sort de la table
   * (vidée, la table part). Une autre valeur est refusée : l'erreur dit quoi faire. La liste des compagnies n'en change
   * pas : le délai se règle sur toute unité, avec ou sans liste.
   */
  function reglerDelai(etat, nomBrut, valeur) {
    const n = nom(nomBrut), t = String(valeur ?? '').trim();
    if (!n) throw new Error('Nommez la compagnie.');
    if (t !== '' && (!/^\d+$/.test(t) || Number(t) > CO().DELAI_MAX)) throw new Error(REFUS_DELAI);
    const garde = { ...(estObjet(etat.delaisCompagnies) ? etat.delaisCompagnies : {}) };
    if (t === '') delete garde[n]; else garde[n] = Number(t);
    const { delaisCompagnies: _, ...reste } = etat;
    return Object.keys(garde).length ? { ...reste, delaisCompagnies: trie(garde) } : reste;
  }

  const api = { CHAMPS_PAR_COMPAGNIE, LISTES_DE_COMPAGNIES, CHAMPS_PAR_COMMANDE, REFUS_DELAI, nomNeuf, copier, renommer, aligner, listeDe,
    ajouterALaListe, retirerDeLaListe, classe, complete, typeDeCommandes, fixeDe, reglerFixe, reglerDepart, reglerDelai };
  if (enNode) module.exports = api;
  else root.OrlyCompagniesGestes = api;
})(typeof window !== 'undefined' ? window : globalThis);
