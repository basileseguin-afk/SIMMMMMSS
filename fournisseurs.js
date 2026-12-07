/* ==========================================================================
 *  LES FOURNISSEURS (version 1, évolution 24 a ; évolution 33) — commande par
 *  commande, étape par étape
 *
 *  Un FOURNISSEUR est un service de mise à disposition où rien n'arrive : aucun
 *  lien n'y entre, dans aucun chemin (le magasin, la réception). Une mise à
 *  disposition qui reçoit d'un autre service reste une étape comme les autres.
 *
 *  Évolution 33 (décision du 07/12) : les fournisseurs se règlent dans la
 *  fiche d'une commande, étape par étape. Au départ, une commande se fournit
 *  chez ceux que les liens de son chemin disent ; cocher ou décocher vaut pour
 *  elle seule (`reglerCommande`, une exception gardée dans
 *  `etat.fournisseursCommandes`, que le calcul lit en assemblant ses arguments,
 *  moteur/journee.js). « Faire pareil pour les autres commandes du service »
 *  (`reglerPourToutes`) écrit le lien « fournisseur → étape » dans chaque
 *  chemin où l'étape est (`regler`), ou le retire de tous, et efface les
 *  exceptions de ce fournisseur à cette étape. Le tableau « Qui se fournit
 *  où » de « Chemins » (évolution 24 a), qui réglait les clients d'un
 *  fournisseur une fois pour toute l'unité, n'existe plus.
 *
 *  L'état d'un client se lit dans les liens (`etatClient`) :
 *    oui     le lien est dans tous les chemins où il est une étape ;
 *    non     dans aucun ;
 *    partie  dans une partie seulement : c'est permis (une commande, un
 *            chemin, peut se fournir autrement qu'un autre), et rien ne bouge.
 *
 *  LA LISTE, pour la suite : `etat.fournisseurs = { fournisseur: [clients] }`,
 *  gardée avec les équipes et les chemins (donc dans la sauvegarde). Elle
 *  retient ce qui est coché ; elle sert au service coché qui n'est dans aucun
 *  chemin : il recevra ses liens en y entrant. Une sauvegarde d'avant n'en a
 *  pas, et n'en reçoit pas tant qu'on ne coche rien. Le code d'avant (et la
 *  version 2) ne la lit pas : il lit les liens, et rend le même résultat.
 *
 *  SEULS LES GESTES DES FOURNISSEURS CHANGENT UN LIEN DE FOURNISSEUR. Après chaque geste sur
 *  l'unité, `suivre` y veille, chemin par chemin : une étape déjà dans un
 *  chemin y garde ce qu'elle avait ; une étape qui y entre reçoit le lien de
 *  ses fournisseurs si elle est cochée, aucun si elle est décochée, même
 *  quand l'insertion en devine un ; un client en partie ne bouge pas. Un
 *  chemin dupliqué porte les liens de son modèle ; un chemin créé vide reçoit
 *  ses étapes une à une.
 *
 *  Module pur (testé en Node) : parcours.js et unite.js, communs avec la
 *  version 2, ne sont pas modifiés.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const NODE = typeof module !== 'undefined' && module.exports && typeof window === 'undefined';
  const P = NODE ? require('./moteur/production.js') : root.MoteurProduction;
  const PC = NODE ? require('./parcours.js') : root.OrlyParcours;
  /** L'assemblage du calcul (moteur/journee.js) : le chemin d'une commande, ses fournisseurs réglés comme elle le dit. */
  const J = () => (NODE ? require('./moteur/journee.js') : root.OrlyJournee);
  const objet = x => !!x && typeof x === 'object' && !Array.isArray(x);
  /** Une commande : « NORD/BC » (une compagnie, une classe), comme la clé de son chemin (`parcoursClasse`). */
  const ID_COMMANDE = /^[^/]{1,40}\/[A-Z]+$/;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nomDe = o => (o && typeof o.nom === 'function' ? o.nom : id => id);
  /** La nature d'un service : celle que la page donne (`o.nature`), sinon celle de ses équipes, ou devinée à son nom. */
  const dispo = (etat, s, o) => (o && typeof o.nature === 'function' ? o.nature(s) : PC.natureService(etat, s, nomDe(o)(s))) === 'dispo';
  const cle = (f, s) => f + '>' + s;

  /** Les services dont on parle : ceux de l'unité (`o.services`), puis ceux des équipes et des chemins. */
  function connus(etat, o) {
    const ids = new Set();
    const voir = s => { if (typeof s === 'string' && s) ids.add(s); };
    for (const s of (o && o.services) || []) voir(s);
    for (const a of etat.ateliers || []) voir(a && a.service);
    for (const p of etat.parcours || []) for (const s of P.servicesDuParcours(p)) voir(s);
    return [...ids];
  }

  /** Les services qui reçoivent d'un autre, dans un chemin au moins. */
  function recoivent(etat) {
    const out = new Set();
    for (const p of etat.parcours || []) for (const a of P.arcsDuParcours(p)) out.add(a.to);
    return out;
  }

  /**
   * Un fournisseur : un service de mise à disposition où rien n'arrive, dans aucun chemin.
   * @param {object} etat  l'unité (équipes, chemins)
   * @param {{nom?: Function, nature?: Function}} [o]  `nom(id)` : le nom du service (sa nature se devine à son nom quand il
   *   n'a pas d'équipe) ; `nature(id)` : sa nature, quand la page la connaît mieux (un service encore sans équipe)
   */
  function estFournisseur(etat, service, o) {
    return dispo(etat, service, o) && !recoivent(etat).has(service);
  }

  /** Les fournisseurs de l'unité, dans l'ordre de ses services. */
  function fournisseurs(etat, o) {
    const recu = recoivent(etat);
    return connus(etat, o).filter(s => !recu.has(s) && dispo(etat, s, o));
  }

  /** Où chaque service est une étape, et où se trouve chaque lien : par chemin (son identifiant). */
  function releve(etat) {
    const presents = new Map(), liens = new Map();
    const ajouter = (m, k, id) => { const l = m.get(k); if (l) l.push(id); else m.set(k, [id]); };
    for (const p of etat.parcours || []) {
      for (const s of P.servicesDuParcours(p)) ajouter(presents, s, p.id);
      for (const a of P.arcsDuParcours(p)) ajouter(liens, cle(a.from, a.to), p.id);
    }
    return { presents, liens };
  }

  /** La liste garde-t-elle ce client ? */
  const garde = (etat, f, s) => { const l = etat.fournisseurs && etat.fournisseurs[f]; return Array.isArray(l) && l.includes(s); };

  /**
   * L'état d'un client chez un fournisseur.
   * @returns {{etat: 'oui'|'non'|'partie', n: number, m: number, avec: string[], sans: string[], garde: boolean}}
   *   m : les chemins où le service est une étape ; n : ceux qui portent le lien ; avec, sans : leurs identifiants ;
   *   garde : la liste le retient. Dans aucun chemin, c'est la liste qui dit s'il est coché.
   */
  function etatClient(etat, f, s, r) {
    const rel = r || releve(etat), dans = rel.presents.get(s) || [], avec = (rel.liens.get(cle(f, s)) || []).slice();
    const sans = dans.filter(id => !avec.includes(id)), m = dans.length, n = avec.length, g = garde(etat, f, s);
    return { etat: !m ? (g ? 'oui' : 'non') : n === m ? 'oui' : n === 0 && !g ? 'non' : 'partie', n, m, avec, sans, garde: g };
  }

  /**
   * La liste gardée, mise au propre : { fournisseur: [clients] } — chaque client une fois, jamais le fournisseur
   * lui-même ; ni liste vide, ni valeur qui n'est pas un service.
   */
  function lire(brut) {
    const out = {};
    if (!brut || typeof brut !== 'object' || Array.isArray(brut)) return out;
    for (const [f, liste] of Object.entries(brut).slice(0, 200)) {
      if (!f || f.length > 160 || !Array.isArray(liste)) continue;
      const l = [...new Set(liste.filter(s => typeof s === 'string' && s && s.length <= 160 && s !== f))].slice(0, 500);
      if (l.length) out[f] = l;
    }
    return out;
  }

  /** Retenir, ou oublier, un client dans la liste. Une liste vide ne se garde pas. */
  function retenir(etat, f, s, oui) {
    const l = lire(etat.fournisseurs), liste = (l[f] || []).filter(x => x !== s);
    if (oui) liste.push(s);
    if (liste.length) l[f] = liste; else delete l[f];
    if (Object.keys(l).length) etat.fournisseurs = l; else delete etat.fournisseurs;
  }

  /** Le lien « f → s » dans chaque chemin où `s` est une étape ; le fournisseur y entre. */
  function ecrire(etat, f, s) {
    for (const p of etat.parcours || []) {
      if (!P.servicesDuParcours(p).includes(s)) continue;
      p.noeuds = Array.isArray(p.noeuds) ? p.noeuds : [];
      p.liens = Array.isArray(p.liens) ? p.liens : [];
      if (!p.noeuds.includes(f)) p.noeuds.push(f);
      if (!P.arcsDuParcours(p).some(a => a.from === f && a.to === s)) p.liens.push({ de: f, vers: s });
    }
  }

  /** Le lien « f → s » retiré de tous les chemins. `sortir` : un fournisseur sans client dans un chemin en sort. */
  function effacer(etat, f, s, sortir) {
    for (const p of etat.parcours || []) {
      if (!Array.isArray(p.liens) || !p.liens.some(l => l.de === f && l.vers === s)) continue;
      p.liens = p.liens.filter(l => !(l.de === f && l.vers === s));
      if (sortir && !p.liens.some(l => l.de === f || l.vers === f)) p.noeuds = (p.noeuds || []).filter(x => x !== f);
    }
  }

  /* Ce que `regler` a réglé pendant le geste en cours : `suivre` ne le défait pas. */
  const REGLES = new WeakMap();

  /**
   * Le lien « f → s » dans chaque chemin où `s` est une étape (`oui`), ou dans aucun, pour toute l'unité : le geste de
   * « Faire pareil pour les autres commandes du service » (`reglerPourToutes`, évolution 33 ; avant, le tableau). Modifie `etat` : les liens de ses chemins, et la liste.
   * @returns {boolean} l'unité a changé
   */
  function regler(etat, f, s, oui) {
    if (!f || !s || f === s) return false;
    const avant = JSON.stringify([etat.parcours, etat.fournisseurs || null]);
    if (oui) ecrire(etat, f, s); else effacer(etat, f, s, true);
    retenir(etat, f, s, !!oui);
    if (!REGLES.has(etat)) REGLES.set(etat, new Set());
    REGLES.get(etat).add(cle(f, s));
    return JSON.stringify([etat.parcours, etat.fournisseurs || null]) !== avant;
  }

  /**
   * Après un geste sur l'unité : seuls les gestes des fournisseurs (`regler`) changent un lien de fournisseur. Chemin par chemin, pour chaque
   * fournisseur et chaque étape :
   *   - l'étape était déjà dans ce chemin : elle y garde ce qu'elle avait — son lien, ou pas de lien (une étape
   *     insérée entre elle et son fournisseur, ou retirée à côté d'elle, n'y change rien) ;
   *   - elle vient d'y entrer (une étape ajoutée) : un client coché reçoit son lien, un service décoché n'en reçoit
   *     pas ; un client en partie reste comme le geste l'a laissé.
   * Un chemin né de ce geste est pris tel quel : créé vide, il n'a pas encore d'étape (elles y entreront une à une) ;
   * dupliqué, il porte les liens de son modèle — ceux d'un client coché y sont donc.
   * Ce que `regler` vient de régler ne bouge pas. Un fournisseur qui perd dans ce geste son dernier client d'un
   * chemin en sort ; un client coché qui sort de tous les chemins reste coché : la liste le retient.
   * @param {object} avant  l'unité d'avant le geste
   * @param {object} apres  l'unité d'après : modifiée ici
   * @param {{services?: string[], nom?: Function, nature?: Function}} [o]
   * @returns {boolean} `apres` a été retouchée
   */
  function suivre(avant, apres, o) {
    const regles = REGLES.get(apres) || new Set();
    REGLES.delete(apres);
    // Un geste qui ne touche à aucun chemin ne peut déplacer aucun lien : rien à suivre (une heure, un effectif…).
    if (JSON.stringify(avant.parcours || []) === JSON.stringify(apres.parcours || [])) return false;
    const d = fournisseurs(avant, o);
    if (!d.length) return false;
    const encore = new Set(fournisseurs(apres, o)), suivis = d.filter(f => encore.has(f));
    if (!suivis.length) return false;
    const texte = JSON.stringify([apres.parcours, apres.fournisseurs || null]);
    const ra = releve(avant), connu = new Map();
    const etatAvant = (f, s) => { const k = cle(f, s); if (!connu.has(k)) connu.set(k, etatClient(avant, f, s, ra).etat); return connu.get(k); };
    const cheminsAvant = new Map((avant.parcours || []).map(x => [x.id, x]));
    for (const p of apres.parcours || []) {
      const pa = cheminsAvant.get(p.id);
      if (!pa) continue;
      const etapesAvant = new Set(P.servicesDuParcours(pa)), arcsAvant = P.arcsDuParcours(pa);
      const liensAvant = new Set(arcsAvant.map(a => cle(a.from, a.to))), fournissait = new Set(arcsAvant.map(a => a.from));
      for (const f of suivis) {
        for (const s of P.servicesDuParcours(p)) {
          if (s === f || regles.has(cle(f, s))) continue;
          const e = etapesAvant.has(s) ? null : etatAvant(f, s);
          const veut = e === null ? liensAvant.has(cle(f, s)) : e === 'oui' ? true : e === 'non' ? false : null;
          if (veut === null) continue;
          const a = (p.liens || []).some(l => l.de === f && l.vers === s);
          if (veut && !a) {
            p.noeuds = Array.isArray(p.noeuds) ? p.noeuds : []; p.liens = Array.isArray(p.liens) ? p.liens : [];
            if (!p.noeuds.includes(f)) p.noeuds.push(f);
            p.liens.push({ de: f, vers: s });
          } else if (!veut && a) p.liens = p.liens.filter(l => !(l.de === f && l.vers === s));
        }
        // Sans client dans ce chemin, alors qu'il en avait : il en sort.
        if (fournissait.has(f) && Array.isArray(p.noeuds) && p.noeuds.includes(f) && !(p.liens || []).some(l => l.de === f || l.vers === f))
          p.noeuds = p.noeuds.filter(x => x !== f);
      }
    }
    // Un client coché qui n'est plus une étape d'aucun chemin : la liste le retient, il retrouvera ses liens en y revenant.
    const ici = releve(apres).presents;
    for (const f of suivis) for (const s of ra.presents.keys()) {
      if (s !== f && !ici.has(s) && !regles.has(cle(f, s)) && etatAvant(f, s) === 'oui') retenir(apres, f, s, true);
    }
    return JSON.stringify([apres.parcours, apres.fournisseurs || null]) !== texte;
  }

  /* ---- les fournisseurs d'une commande (évolution 33) -------------------------------------------------------------
   * Au départ, une commande se fournit, à chaque étape de son chemin, chez les fournisseurs que ses liens disent.
   * Cocher ou décocher dans sa fiche vaut pour elle seule : une exception à son chemin, gardée avec l'unité
   * (`fournisseursCommandes = { commande: { étape: { fournisseur: vrai | faux } } }`), que le calcul lit en assemblant
   * ses arguments (moteur/journee.js). Seul ce qui s'écarte du chemin se garde. */

  /** Au plus : de commandes réglées, d'étapes réglées par commande, de fournisseurs réglés par étape. */
  const MAX_COMMANDES = 2000, MAX_ETAPES = 200, MAX_FOURNISSEURS = 50;
  /** Un nom de service qu'une exception peut porter : ni vide, ni trop long, ni un nom réservé des objets. */
  const nomPermis = x => !!x && x.length <= 160 && x !== '__proto__' && x !== 'constructor' && x !== 'prototype';
  /** Le chemin boucle-t-il (une étape attendrait, par ses amonts, sa propre sortie) ? */
  const boucle = p => P.cycles(P.fournisseurs(P.arcsDuParcours(p)), new Set(P.servicesDuParcours(p))).length > 0;
  /** Cette exception ferme-t-elle une boucle que le chemin n'a pas ? (un lien ajouté vers l'amont de l'étape) */
  const fermeUneBoucle = (p, parEtape) => { const q = J().cheminAvecSesFournisseurs(p, parEtape); return !!q && boucle(q) && !boucle(p); };

  /**
   * Les exceptions, mises au propre : une commande « NORD/BC », une étape de son chemin, un fournisseur, vrai ou faux.
   * Avec `etat` (ses chemins, déjà validés), ce qui ne change rien part : une commande sans chemin, une étape qui n'est
   * plus dans son chemin, un choix égal à ce que son chemin dit ; et un lien ajouté qui ferait boucler son chemin.
   * Au-delà des plafonds, la sauvegarde est refusée, et l'erreur dit lequel.
   */
  function lireCommandes(brut, etat) {
    const out = {};
    if (!objet(brut)) return out;
    const cmds = Object.keys(brut).filter(cmd => ID_COMMANDE.test(cmd) && objet(brut[cmd]));
    if (cmds.length > MAX_COMMANDES) throw new Error('Fournisseurs par commande : au plus ' + MAX_COMMANDES + ' commandes réglées.');
    for (const cmd of cmds) {
      const p = etat ? J().cheminSuivi(etat, cmd) : null;
      if (etat && !p) continue;
      const services = p ? P.servicesDuParcours(p) : null, liens = p ? new Set(P.arcsDuParcours(p).map(a => cle(a.from, a.to))) : null;
      const etapes = Object.keys(brut[cmd]).filter(s => nomPermis(s) && objet(brut[cmd][s]));
      if (etapes.length > MAX_ETAPES) throw new Error('Fournisseurs de ' + cmd + ' : au plus ' + MAX_ETAPES + ' étapes réglées.');
      const e = {};
      for (const s of etapes) {
        if (services && !services.includes(s)) continue;
        const parF = brut[cmd][s], noms = Object.keys(parF).filter(f => nomPermis(f) && f !== s && typeof parF[f] === 'boolean');
        if (noms.length > MAX_FOURNISSEURS) throw new Error('Fournisseurs de ' + cmd + ', étape ' + s + ' : au plus ' + MAX_FOURNISSEURS + '.');
        const g = {};
        for (const f of noms) {
          const oui = parF[f];
          if (liens && liens.has(cle(f, s)) === oui) continue;
          if (p && oui && fermeUneBoucle(p, { ...e, [s]: { ...g, [f]: true } })) continue;
          g[f] = oui;
        }
        if (Object.keys(g).length) e[s] = g;
      }
      if (Object.keys(e).length) out[cmd] = e;
    }
    return out;
  }

  /** Le chemin d'une commande donne-t-il ce lien ? */
  const cheminDit = (etat, cmd, s, f) => { const p = J().cheminSuivi(etat, cmd); return !!p && P.arcsDuParcours(p).some(a => a.from === f && a.to === s); };
  /** Ce que la commande dit d'elle-même à cette étape, hors de son chemin : { fournisseur: vrai | faux }. */
  const exceptions = (etat, cmd, s) => { const e = objet(etat.fournisseursCommandes) && objet(etat.fournisseursCommandes[cmd]) ? etat.fournisseursCommandes[cmd][s] : null; return objet(e) ? e : {}; };

  /** La commande se fournit-elle chez `f` à l'étape `s` ? Ce qu'elle dit, sinon ce que dit son chemin. */
  function seFournit(etat, cmd, s, f) {
    const e = exceptions(etat, cmd, s);
    return typeof e[f] === 'boolean' ? e[f] : cheminDit(etat, cmd, s, f);
  }

  /** L'étape `s` de la commande est-elle réglée autrement que son chemin (et que les commandes qui le suivent) ? */
  function pasCommeSonChemin(etat, cmd, s) {
    const e = exceptions(etat, cmd, s);
    return Object.keys(e).some(f => typeof e[f] === 'boolean' && e[f] !== cheminDit(etat, cmd, s, f));
  }

  /**
   * Cocher (`oui`) ou décocher un fournisseur à une étape, pour cette commande seule. Égal à ce que dit son chemin, le
   * choix ne se garde pas. Modifie `etat`.
   * @returns {boolean} l'unité a changé
   */
  function reglerCommande(etat, cmd, s, f, oui) {
    if (!ID_COMMANDE.test(String(cmd)) || !nomPermis(s) || !nomPermis(f) || s === f) return false;
    const p = J().cheminSuivi(etat, cmd);
    if (!p || !P.servicesDuParcours(p).includes(s)) return false;
    // Un lien qui ferait boucler son chemin ne se coche pas (un fournisseur, où rien n'arrive, n'en ferme jamais).
    if (oui && fermeUneBoucle(p, { ...((etat.fournisseursCommandes || {})[cmd] || {}), [s]: { ...exceptions(etat, cmd, s), [f]: true } })) return false;
    const avant = JSON.stringify(etat.fournisseursCommandes || null);
    const tout = objet(etat.fournisseursCommandes) ? { ...etat.fournisseursCommandes } : {};
    const parEtape = { ...(objet(tout[cmd]) ? tout[cmd] : {}) }, g = { ...(objet(parEtape[s]) ? parEtape[s] : {}) };
    if (cheminDit(etat, cmd, s, f) === !!oui) delete g[f]; else g[f] = !!oui;
    if (Object.keys(g).length) parEtape[s] = g; else delete parEtape[s];
    if (Object.keys(parEtape).length) tout[cmd] = parEtape; else delete tout[cmd];
    if (Object.keys(tout).length) etat.fournisseursCommandes = tout; else delete etat.fournisseursCommandes;
    return JSON.stringify(etat.fournisseursCommandes || null) !== avant;
  }

  /** Les commandes (parmi `commandes`) dont le chemin a l'étape `s`. */
  function commandesDe(etat, s, commandes) {
    return (commandes || []).filter(id => { const p = J().cheminSuivi(etat, id); return !!p && P.servicesDuParcours(p).includes(s); });
  }

  /**
   * « Faire pareil pour les autres commandes » : `f` fournit l'étape `s` (ou non) dans chaque commande dont le chemin a
   * cette étape. Le lien s'écrit dans chaque chemin où `s` est une étape (ou en part), comme `regler` ; plus aucune
   * commande ne s'en écarte, pour ce fournisseur à cette étape. Modifie `etat`.
   * @param {string[]} commandes  les commandes de la liste, pour dire lesquelles ont changé
   * @returns {{changees: string[]}} les commandes de la liste dont le choix a changé
   */
  function reglerPourToutes(etat, s, f, oui, commandes) {
    if (!nomPermis(s) || !nomPermis(f) || s === f) return { changees: [] };
    const avant = new Map(commandesDe(etat, s, commandes).map(id => [id, seFournit(etat, id, s, f)]));
    regler(etat, f, s, !!oui);
    const tout = objet(etat.fournisseursCommandes) ? etat.fournisseursCommandes : null;
    if (tout) {
      for (const cmd of Object.keys(tout)) {
        const g = objet(tout[cmd]) ? tout[cmd][s] : null;
        if (!objet(g) || !Object.prototype.hasOwnProperty.call(g, f)) continue;
        delete g[f];
        if (!Object.keys(g).length) delete tout[cmd][s];
        if (!Object.keys(tout[cmd]).length) delete tout[cmd];
      }
      if (!Object.keys(tout).length) delete etat.fournisseursCommandes;
    }
    return { changees: [...avant].filter(([id, v]) => v !== seFournit(etat, id, s, f)).map(([id]) => id) };
  }

  /* ---- ce que la page en montre ---------------------------------------------------------------------------------- */

  /**
   * Un chemin, ses étapes d'un côté, ses fournisseurs de l'autre (évolution 24 b) : le schéma ne dessine que les
   * premières, chacune avec la pastille de ses fournisseurs.
   * @returns {{etapes: string[], fournisseurs: string[], clients: Object<string, string[]>}}
   *   clients : pour chaque étape cliente, ses fournisseurs dans ce chemin (dans l'ordre des fournisseurs du chemin)
   */
  function duChemin(etat, p, o) {
    const tous = new Set(fournisseurs(etat, o)), services = P.servicesDuParcours(p), fs = services.filter(s => tous.has(s)), clients = {};
    for (const f of fs) for (const a of P.arcsDuParcours(p)) {
      if (a.from !== f) continue;
      if (!clients[a.to]) clients[a.to] = [];
      if (!clients[a.to].includes(f)) clients[a.to].push(f);
    }
    return { etapes: services.filter(s => !tous.has(s)), fournisseurs: fs, clients };
  }

  /** Les clients d'un fournisseur (cochés, ou en partie), dans l'ordre des services : [{id, nom, etat, n, m}]. */
  function clientsDe(etat, f, services, o) {
    const r = releve(etat);
    return (services || []).filter(s => s && s.id && s.id !== f).map(s => ({ id: s.id, nom: s.nom || nomDe(o)(s.id), ...etatClient(etat, f, s.id, r) }))
      .filter(c => c.etat !== 'non').map(c => ({ id: c.id, nom: c.nom, etat: c.etat, n: c.n, m: c.m }));
  }

  /**
   * La fiche d'un fournisseur, dans « Services et équipes » : ses clients (les étapes qu'il fournit dans au moins un
   * chemin), qui se lisent, et le lien vers la fiche d'une commande, où ils se règlent (évolution 33).
   */
  function clientsHTML(clients) {
    const liste = (clients || []).map(c => esc(c.nom)).join(', ');
    return `<div class="mu-besoin fo-clients"><h4>Ses clients</h4>
      <p class="fo-clients-liste">${liste || '<span class="mini-note">Aucun client pour l’instant.</span>'}</p>
      <p class="fo-vers"><button type="button" class="lien-fort" data-fo-ouvrir title="Les fournisseurs se règlent commande par commande, dans sa fiche">Régler dans la fiche d’une commande →</button></p></div>`;
  }

  const api = { estFournisseur, fournisseurs, releve, etatClient, lire, regler, suivre, duChemin, clientsDe, clientsHTML,
    ID_COMMANDE, lireCommandes, seFournit, pasCommeSonChemin, reglerCommande, commandesDe, reglerPourToutes };
  if (NODE) module.exports = api;
  else root.OrlyFournisseurs = api;
})(typeof window !== 'undefined' ? window : globalThis);
