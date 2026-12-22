/* « Commandes » : la fiche d'une commande (version 1, évolution 28 d).
 *
 * Une commande se réglait en passant par son chemin (« Chemins »), puis par chaque équipe (« Services et équipes »).
 * Sa fiche réunit, à un seul endroit, ce qui la règle :
 *   - l'en-tête : sa compagnie, sa classe, et ce qu'elle vaut le jour affiché (« 4 vols ce jour, prête avant 09:30 »,
 *     « aucun vol ce jour », « fixe : 80 par jour, départ 11:00 ») ;
 *   - « Son chemin », à choisir ; combien d'autres commandes le suivent ; un lien qui l'ouvre dans « Chemins » ;
 *   - une rangée par étape de son chemin, dans l'ordre : l'équipe qui la prépare (ou « Choisir une équipe… », et
 *     l'étape « à compléter »), le temps par vol (le champ même du tableau de tous les temps), ses fournisseurs, et ce
 *     que l'étape demande sur la journée ;
 *   - le total par vol et sur la journée ; ses gestes : « Copier d'une autre commande », « Retirer du programme » (sur
 *     toute unité), « Ôter de la liste » (avec la liste des compagnies), chacun dit en quelques mots ce qu'il fait
 *     (retouche 45b.1 c), « Comparer avec
 *     les autres commandes ».
 *
 * « Se fournit chez » (évolution 33) : la fiche est le seul endroit où les fournisseurs d'une commande se règlent. À
 * chaque étape qui n'est pas un fournisseur, une case par fournisseur de l'unité, cochée s'il fournit cette étape pour
 * cette commande (`OrlyFournisseurs.seFournit`) ; une étape réglée autrement que son chemin le dit : « pas comme son
 * chemin ». Les étapes sont celles du chemin que le calcul lit pour elle (`OrlyJournee.cheminDeLaCommande`).
 *
 * Rien ne se règle autrement qu'ailleurs : le chemin s'écrit comme dans « Chemins » (`OrlyParcours.choisirChemin`),
 * l'équipe comme dans « Chemins » (`OrlyParcours.affecter`), le temps par vol par le champ du tableau de tous les temps
 * (`data-rg-champ="recap"`, que reglages.js écoute). Les valeurs viennent du récap des temps (`OrlyEchanges.recapManMinutes`).
 *
 * `modele`, `html` et `copier` sont purs (testés en Node) ; la page (commandes-page.js) les pose et les relie.
 */
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports && typeof window === 'undefined';
  const P = () => (NODE ? require('./moteur/production.js') : root.MoteurProduction);
  const PC = () => (NODE ? require('./parcours.js') : root.OrlyParcours);
  const FO = () => (NODE ? require('./fournisseurs.js') : root.OrlyFournisseurs);
  const J = () => (NODE ? require('./moteur/journee.js') : root.OrlyJournee);
  const CP = () => (NODE ? require('./commandes-page.js') : root.OrlyCommandesPage);
  // Les mots d'un robot (évolution 54 e) : ceux de l'onglet « Temps par vol » de son service (robot-temps.js).
  const MR = () => ((NODE ? require('./robot-temps.js') : root.OrlyRobotTemps) || {}).MOTS || {};

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pl = (n, s, p) => n + ' ' + (n > 1 ? (p || s + 's') : s);
  const clone = x => JSON.parse(JSON.stringify(x));
  /** Une équipe qui prépare des commandes, une à une (pas une plonge, un handling, une mise à disposition, un appui). */
  const fabrique = a => !!a && (a.type === 'manuel' || a.type === 'robot' || !a.type);
  /** Une équipe qui sert toutes les commandes de son service, sans qu'on les lui confie. */
  const sertTout = a => !!a && (a.type === 'dispo' || a.type === 'lavage' || a.type === 'handling');
  const hhmm = m => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
  /** Des minutes de travail en heures, « 0,75 h » ; sur la journée, au centième. */
  const heures = (m, dec) => P().heuresFr(m, dec) + ' h';
  const cabineDe = id => String(id).slice(String(id).lastIndexOf('/') + 1);
  const cieDe = id => String(id).slice(0, String(id).lastIndexOf('/'));

  /**
   * Ce que la commande vaut le jour affiché : « 4 vols ce jour, prête avant 09:30 », « aucun vol ce jour », ou, pour
   * une commande fixe, « fixe : 80 par jour, départ 11:00 ».
   * @param {object|null} classe  la commande de la journée (`Sim.ateliers.classes`), avec ses vols et son échéance
   * @param {{quantite:number, heure:string}|null} fixe  sa commande fixe
   */
  function ligneDuJour(classe, fixe) {
    if (fixe) return 'fixe : ' + (+fixe.quantite || 0) + ' par jour, départ ' + fixe.heure;
    const n = classe && classe.calcul !== false ? (classe.vols || []).length : 0;
    if (!n) return 'aucun vol ce jour';
    return pl(n, 'vol') + ' ce jour' + (Number.isFinite(classe.echeance) ? ', prête avant ' + hhmm(classe.echeance) : '');
  }

  /**
   * Les équipes d'un service qui ont la commande ; à défaut, celle qui la fait à la chaîne, ou celle qui sert tout. Une
   * commande d'une équipe conditionnelle est aussi à son équipe « sinon » (le calcul en décide chaque jour) ; dans un
   * service par compagnie (l'armement), l'équipe qui coche sa compagnie.
   * @returns {{genre:'equipe'|'chaine'|'commune'|'aucune', equipes:{id,nom}[], choix:{id,nom}[]}}  choix : les équipes
   *   du service qui peuvent la recevoir
   */
  function equipeDeLEtape(etat, service, id) {
    const cp = CP(), ats = cp && cp.equipesPossibles ? cp.equipesPossibles(etat.ateliers || []) : (etat.ateliers || []);
    const e = { ...etat, ateliers: ats }, du = ats.filter(a => a && a.service === service);
    const cats = (etat.categories || {})[service], ids = cats ? cats.map(k => cieDe(id) + '/@' + k.id) : [id];
    const choix = cats ? [] : du.filter(fabrique).map(a => ({ id: a.id, nom: a.nom }));
    const ont = du.filter(a => fabrique(a) && (a.lots || []).some(l => (Array.isArray(l) ? l : []).some(x => ids.includes(x))));
    if (ont.length) return { genre: 'equipe', equipes: ont.map(a => ({ id: a.id, nom: a.nom })), choix };
    const chaine = cats ? null : PC().fusionneePar(e, service, id);
    if (chaine) return { genre: 'chaine', equipes: [{ id: chaine.id, nom: chaine.nom, service: chaine.service }], choix };
    const communes = du.filter(sertTout);
    if (communes.length) return { genre: 'commune', equipes: communes.map(a => ({ id: a.id, nom: a.nom, type: a.type })), choix };
    return { genre: 'aucune', equipes: [], choix };
  }

  /**
   * Les étapes d'un chemin, dans son ordre : chacune après celles qui lui mènent ; entre deux étapes possibles, celle qui
   * vient d'abord dans le chemin tel qu'il est écrit (« Chemins » les liste ainsi). Un chemin qui boucle garde ses
   * dernières étapes dans cet ordre-là.
   */
  function ordre(p) {
    const services = P().servicesDuParcours(p), arcs = P().arcsDuParcours(p).filter(a => services.includes(a.from) && services.includes(a.to));
    const entrants = new Map(services.map(s => [s, 0]));
    for (const a of arcs) entrants.set(a.to, entrants.get(a.to) + 1);
    const out = [], prets = services.filter(s => !entrants.get(s));
    while (prets.length) {
      prets.sort((a, b) => services.indexOf(a) - services.indexOf(b));
      const s = prets.shift(); out.push(s);
      for (const a of arcs) if (a.from === s) { entrants.set(a.to, entrants.get(a.to) - 1); if (!entrants.get(a.to)) prets.push(a.to); }
    }
    return out.concat(services.filter(s => !out.includes(s)));
  }

  /**
   * Le temps par vol d'une étape, tel que la fiche le montre. `c` : la cellule du récap des temps (echanges.js) pour
   * cette commande et ce service ; `cie` : celle de la ligne de sa compagnie, pour un service par compagnie.
   * @returns {{genre:string, minutes?:number|null, commun?:number|null, equipe?:object, atelier?:string, debit?:number,
   *   debitRobot?:number, propre?:boolean}}
   */
  function tempsDeLEtape(o, service, c, cie) {
    if (o.estFournisseur && o.estFournisseur(service)) return { genre: 'fournisseur' };
    const du = (o.etat.ateliers || []).filter(a => a && a.service === service), handling = du.find(a => a.type === 'handling');
    if (handling) return { genre: 'handling', equipe: { id: handling.id, nom: handling.nom } };
    if (!c || c.source === 'hors') {
      // Pas de colonne au tableau de tous les temps : la plonge (ses durées de lavage, dans la fiche de son équipe), une
      // mise à disposition, une équipe constante (elle ne dépend pas des vols).
      const lavage = du.find(a => a.type === 'lavage');
      if (lavage) return { genre: 'lavage', equipe: { id: lavage.id, nom: lavage.nom } };
      if (du.length && du.every(a => a.type === 'dispo')) return { genre: 'dispo' };
      if (du.length && du.every(a => a.type === 'appui')) return { genre: 'appui' };
      if (du.some(a => (o.constantes || []).includes(a.id))) return { genre: 'constant' };
      return { genre: 'aucun' };
    }
    if (c.source === 'compagnie') {
      const k = cie || {};
      return { genre: 'compagnie', minutes: k.parVol ?? null, commun: k.commun ?? null, propre: k.source === 'propre' };
    }
    if (c.source === 'constant') return { genre: 'constant', equipe: c.equipe };
    if (c.source === 'robot') return { genre: 'robot', equipe: c.equipe, debit: c.debit, debitRobot: c.debitRobot, propre: !!c.debitPropre };
    if (c.source === 'case') return { genre: 'case', minutes: c.parVol, atelier: c.atelier };
    // Un robot dont l'effectif se calcule (évolution 54 e) : ce temps par vol donne ses personnes, il le dit.
    return { genre: c.source, minutes: c.parVol, commun: c.source === 'commun' ? c.parVol : null, ...(c.equipe && c.equipe.type === 'robot' ? { robot: true } : {}) };
  }

  /**
   * La fiche d'une commande.
   * @param {object} o
   *   etat         l'unité (équipes, chemins) ;
   *   id           la commande, « NORD/BC » ;
   *   classe       la commande de la journée, ou rien (aucun vol ce jour) ; fixe : sa commande fixe ({quantite, heure}) ;
   *   ligne        sa ligne du récap des temps ({ cellules, parVol, jour, vols }) ; ligneCie : celle de sa compagnie ;
   *   noms         { service: son nom } ; fournisseurs : les options de fournisseurs.js (ou rien : aucune case) ;
   *   trous        les étapes de son chemin où personne ne la prépare (celles de « Contrôles ») ;
   *   commandes    les commandes de la liste (pour compter celles qui suivent le même chemin) ;
   *   constantes   les équipes qui ne dépendent pas des vols (`Sim.ateliers.constantes()`).
   * @returns {object} le modèle de la fiche
   */
  function modele(o) {
    const etat = o.etat || {}, id = o.id, pc = PC(), F = FO();
    const flux = pc.fluxDe(etat, id), noms = o.noms || {}, nom = s => noms[s] || s;
    const opts = o.fournisseurs || null;
    const estFournisseur = opts && F ? s => F.estFournisseur(etat, s, opts) : () => false;
    // Les fournisseurs de l'unité, dans l'ordre de ses services : une case chacun, à chaque étape qui n'en est pas un.
    const tous = opts && F ? F.fournisseurs(etat, opts) : [];
    // Les étapes : celles du chemin que le calcul lit pour elle — le sien, ses fournisseurs réglés comme elle le dit.
    const vu = flux && J() ? J().cheminDeLaCommande(etat, id) || flux : flux;
    const cellules = (o.ligne && o.ligne.cellules) || {}, cie = (o.ligneCie && o.ligneCie.cellules) || {};
    const trous = new Set(o.trous || []);
    const etapes = vu ? ordre(vu).map(s => {
      const temps = tempsDeLEtape({ etat, estFournisseur, constantes: o.constantes }, s, cellules[s], cie[s]);
      const c = cellules[s];
      const jour = temps.genre === 'propre' || temps.genre === 'commun' || temps.genre === 'manque' || temps.genre === 'case' ? (c && c.jour != null ? c.jour : null) : null;
      const fournit = temps.genre === 'fournisseur' ? null : tous.map(f => ({ id: f, nom: nom(f), oui: F.seFournit(etat, id, s, f) }));
      return { service: s, nom: nom(s), equipe: equipeDeLEtape(etat, s, id), aCompleter: trous.has(s), temps, jour,
        fournisseurs: fournit, pasCommeSonChemin: !!(fournit && fournit.length) && F.pasCommeSonChemin(etat, id, s) };
    }) : [];
    const autres = flux ? (o.commandes || []).filter(x => x !== id && (pc.fluxDe(etat, x) || {}).id === flux.id).length : 0;
    return { id, cie: cieDe(id), cabine: cabineDe(id), jour: ligneDuJour(o.classe || null, o.fixe || null),
      chemin: flux ? { id: flux.id, nom: flux.nom } : null, autres, etapes,
      total: { parVol: o.ligne ? o.ligne.parVol : 0, jour: o.ligne ? o.ligne.jour : 0 } };
  }

  /* ---- le dessin -------------------------------------------------------------------------------------------- */

  /**
   * « Se fournit chez » : une case par fournisseur de l'unité, cochée s'il fournit l'étape pour cette commande ; « — »
   * à l'étape d'un fournisseur, ou sans fournisseur dans l'unité. Une étape réglée autrement que son chemin le dit.
   */
  function celluleFournisseurs(e, m, verrou) {
    if (!e.fournisseurs || !e.fournisseurs.length) return '—';
    const cases = e.fournisseurs.map(f => `<label class="cf-fournisseur"><input type="checkbox" data-cf-fournisseur="${esc(f.id)}" data-service="${esc(e.service)}"
      aria-label="${esc(f.nom)} fournit ${esc(e.nom)} pour ${esc(P().libelleClasse(m.id))}"${f.oui ? ' checked' : ''}${verrou ? ' disabled' : ''}>${esc(f.nom)}</label>`).join('');
    return cases + (e.pasCommeSonChemin ? '<span class="cf-ecart">pas comme son chemin</span>' : '');
  }

  /** Un lien de la fiche : un vrai lien (du texte souligné), qui mène ailleurs sans rien régler. */
  const lien = (attrs, texte, titre) => `<a href="#" class="cf-lien" ${attrs}${titre ? ` title="${esc(titre)}"` : ''}>${esc(texte)}</a>`;

  function celluleEquipe(e, m, verrou) {
    const q = e.equipe, cmd = esc(m.id), s = esc(e.service);
    const liens = q.equipes.map(a => lien(`data-cf-equipe="${esc(a.id)}" data-service="${esc(a.service || e.service)}"`, a.nom, 'Ouvrir la fiche de « ' + a.nom + ' »')).join(', ');
    if (q.genre === 'equipe' || q.genre === 'commune') return liens;
    if (q.genre === 'chaine') return liens + ' <small class="cf-note">d’un bloc</small>';
    if (!e.aCompleter) return '—';
    const choix = q.choix.length
      ? `<select data-cf-choisir="${s}" data-commande="${cmd}" aria-label="Choisir une équipe pour ${esc(P().libelleClasse(m.id))} à ${esc(e.nom)}"${verrou ? ' disabled' : ''}>
          <option value="">Choisir une équipe…</option>${q.choix.map(a => `<option value="${esc(a.id)}">${esc(a.nom)}</option>`).join('')}</select>`
      : '<small class="cf-note">aucune équipe dans ce service</small>';
    return '<span class="cf-afaire">à compléter : pas d’équipe</span><br>' + choix;
  }

  function celluleTemps(e, m, o) {
    const t = e.temps, lib = P().libelleClasse(m.id) + ' · ' + e.nom, verrou = o.verrou ? ' disabled' : '';
    const motsRobot = t.robot ? ` title="${esc(MR().tempsDit || 'le temps par vol des personnes donne leur nombre')}"` : '';
    const champ = (valeur, classe) => `<input type="number" min="0" step="any" class="cf-saisi${classe ? ' ' + classe : ''}" value="${valeur == null ? '' : P().versHeures(valeur)}"
      placeholder="à saisir" data-rg-champ="recap" data-service="${esc(e.service)}" data-classe="${esc(m.id)}" aria-label="${
        t.robot ? esc((MR().temps || 'Temps par vol des personnes, en heures') + ' : ' + lib) : 'Temps par vol, en heures : ' + esc(lib)}"${motsRobot}${verrou}> h`;
    switch (t.genre) {
      case 'fournisseur': return '<span class="cf-note">toujours ouvert</span>';
      case 'handling': return 'les camions, réglés par compagnie · ' + lien(`data-cf-equipe="${esc(t.equipe.id)}" data-service="${esc(e.service)}"`, 'ses réglages');
      case 'lavage': return 'ses durées de lavage · ' + lien(`data-cf-equipe="${esc(t.equipe.id)}" data-service="${esc(e.service)}"`, 'ses réglages');
      case 'dispo': return '<span class="cf-note">mise à disposition : pas de temps par vol</span>';
      case 'appui': return '<span class="cf-note">équipe d’appui : pas de temps par vol</span>';
      case 'propre': case 'manque': return champ(t.minutes);
      case 'commun':
        if ((o.modifier || []).includes(e.service)) return champ(t.minutes, 'cf-neuf');
        return `<span class="cf-repris"${motsRobot}>${esc(heures(t.minutes))}</span> comme les autres ${esc(P().nomCabine ? P().nomCabine(m.cabine) : m.cabine)} · `
          + lien(`data-cf-modifier="${esc(e.service)}"`, 'modifier', 'Lui donner son temps par vol, à elle');
      case 'case': return `${esc(heures(t.minutes))} <small class="cf-note">fixé par « ${esc(t.atelier)} »</small>`;
      case 'robot': return `<input type="number" min="1" step="10" class="cf-saisi" value="${t.propre ? t.debit : ''}" placeholder="${esc(t.debitRobot)}"
          data-rg-champ="recap-debit" data-atelier="${esc(t.equipe.id)}" data-classe="${esc(m.id)}" aria-label="${esc((MR().debit || 'Débit, plateaux / h') + ' : ' + lib)}"
          title="${esc(MR().debitDit || 'le débit donne la durée de la ligne')} ; vide : le débit du robot (${esc(t.debitRobot)} pl/h)"${verrou}> pl/h`;
      case 'constant': return '<span class="cf-note">constant : ne dépend pas des vols</span>';
      case 'compagnie': return `<input type="number" min="0" step="any" class="cf-saisi" value="${t.propre ? P().versHeures(t.minutes) : ''}"
          placeholder="${t.commun != null ? esc(P().heuresFr(t.commun)) : 'à saisir'}" data-rg-champ="recap-cie" data-service="${esc(e.service)}" data-cie="${esc(m.cie)}"
          aria-label="Temps par vol de ${esc(m.cie)}, en heures : ${esc(e.nom)}"${verrou}> h <small class="cf-note">pour ${esc(m.cie)}</small>`;
      default: return '—';
    }
  }

  /**
   * La fiche, en HTML.
   * @param {object} m  le modèle (`modele`)
   * @param {{verrou?:boolean, modifier?:string[], selectChemin?:string, copiables?:{id:string, libelle:string}[],
   *   modele?:string, retirer?:boolean}} o
   *   modifier : les étapes dont on a demandé « modifier » ; selectChemin : la liste de ses chemins (OrlyParcours.selectChemin) ;
   *   copiables : les autres commandes de la liste, pour « Copier d'une autre commande », et `modele` celle qui y est
   *   choisie ; retirer : faux sans liste des compagnies — « Ôter de la liste » n'y est pas, « Retirer du programme »
   *   y est toujours (retouche 45b.1 c)
   */
  function html(m, o = {}) {
    const verrou = o.verrou ? ' disabled' : '';
    const rangee = e => `<tr data-cf-etape="${esc(e.service)}"${e.aCompleter ? ' class="cf-trou"' : ''}><th scope="row">${esc(e.nom)}</th>
      <td>${celluleEquipe(e, m, o.verrou)}</td><td class="cf-temps">${celluleTemps(e, m, o)}</td>
      <td class="cf-fournit">${celluleFournisseurs(e, m, o.verrou)}</td>
      <td class="cf-num">${e.jour == null ? '—' : esc(heures(e.jour, 2))}</td></tr>`;
    const table = m.etapes.length
      ? `<table class="cf-table"><caption class="sr-only">Les étapes de son chemin</caption>
          <thead><tr><th scope="col">Étape</th><th scope="col">Équipe qui la prépare</th><th scope="col">Temps par vol</th><th scope="col">Se fournit chez</th><th scope="col">Sur la journée</th></tr></thead>
          <tbody>${m.etapes.map(rangee).join('')}</tbody></table>`
      : '<p class="cf-note">Aucun chemin : choisissez-en un.</p>';
    const autres = m.chemin ? (m.autres ? 'suivi aussi par ' + pl(m.autres, 'autre commande', 'autres commandes') : 'suivi par elle seule') : '';
    const copiables = o.copiables || [];
    return `<article class="cf" data-cf="${esc(m.id)}" aria-label="La fiche de ${esc(P().libelleClasse(m.id))}">
      <h2 class="cf-titre"><span class="co-nom">${esc(m.cie)}</span> <span class="co-classe">${esc(P().nomCabine ? P().nomCabine(m.cabine) : m.cabine)}</span></h2>
      <p class="cf-jour">${esc(m.jour)}</p>
      <p class="cf-chemin"><label>Son chemin ${o.selectChemin || ''}</label>${autres ? ` <span class="cf-note">${esc(autres)}</span>` : ''}${m.chemin ? ' · ' + lien('data-cf-voir-chemin', 'Voir ce chemin') : ''}</p>
      ${table}
      <p class="cf-total">Total par vol <b>${esc(heures(m.total.parVol || 0))}</b> · Sur la journée <b>${esc(heures(m.total.jour || 0, 2))}</b></p>
      <p class="cf-gestes">${copiables.length ? `<label>Copier d’une autre commande <select data-cf-modele${verrou}>${copiables.map(c => `<option value="${esc(c.id)}"${c.id === o.modele ? ' selected' : ''}>${esc(c.libelle)}</option>`).join('')}</select></label>
        <button type="button" class="btn btn-sm" data-cf-action="copier"${verrou}>Copier</button>` : ''}
        ${lien('data-cf-action="comparer"', 'Comparer avec les autres commandes')}</p>
      ${retraits(o.retirer !== false, verrou)}
    </article>`;
  }

  /**
   * Ses deux façons de la retirer (retouche 45b.1 c), chacune avec ce qu'elle fait, en moins de douze mots :
   *   « Retirer du programme » : le geste des rangées d'avant le prompt 45b et de « Chemins » (ateliers.js
   *   `supprimerClasse`) — plus aucune équipe ne la prépare ; avec la liste, elle en sort aussi ;
   *   « Ôter de la liste » (avec la liste seulement) : sa classe quitte la liste de sa compagnie ; les équipes gardent sa
   *   préparation, qui revient avec elle.
   * Une commande retirée se remet depuis « Chemins » (ou « Détails › Commandes ») ; avec la liste, aussi en recochant sa
   * classe.
   */
  function retraits(avecListe, verrou) {
    const geste = (action, mot, dit) => `<p class="cf-retrait"><button type="button" class="btn btn-sm" data-cf-action="${action}"${verrou}>${mot}</button>
      <span class="cf-note" data-cf-dit="${action}">${dit}</span></p>`;
    return `<div class="cf-retraits">${geste('retirer-programme', 'Retirer du programme', avecListe
      ? 'Sort de la liste ; aucune équipe ne la prépare plus.' : 'Sort du programme ; aucune équipe ne la prépare plus.')}${avecListe
      ? geste('retirer', 'Ôter de la liste', 'Sort de la liste ; ses équipes gardent sa préparation.') : ''}</div>`;
  }

  /* ---- « Copier d'une autre commande » ---------------------------------------------------------------------- */

  /** Les réglages d'une équipe qui se donnent par commande : ses heures propres, les débits d'un robot. */
  const PAR_COMMANDE = ['minutes', 'debits'];

  /**
   * La commande `cible` prend le chemin de `source`, ses fournisseurs à chaque étape (évolution 33), ses équipes à chaque
   * étape et ses temps : les mêmes, étape par étape. Un temps égal à la valeur de toutes les compagnies de sa classe la suit (comme le champ du tableau de tous
   * les temps) ; sinon il devient le sien. Les étapes hors de son nouveau chemin gardent leurs temps.
   * @param {{etat:object, bareme:object, complet:object, detail?:object}} x  l'unité, le barème (`Sim.reglages.etat`),
   *   le barème complet (`baremeComplet()`, les salles reprennent celui de leur service) et le mode de saisie par service
   * @returns {{etat:object, bareme:object, detail:object}} des copies
   */
  function copier(x, source, cible) {
    const p = P(), pc = PC(), etat = clone(x.etat || {}), bareme = clone(x.bareme || {}), detail = clone(x.detail || {});
    if (!source || !cible || source === cible) return { etat, bareme, detail };
    // 1. Le chemin : celui que suit la source.
    const flux = pc.fluxDe(etat, source), propre = pc.cheminDe(etat, source);
    const habituel = (etat.parcoursCabine || {})[cabineDe(cible)];
    pc.choisirChemin(etat, cible, propre ? propre.id : flux && flux.id !== habituel ? flux.id : '');
    // 1 bis. Ses fournisseurs : ce que la source règle autrement que son chemin, la cible le règle de même (évolution 33).
    const fc = etat.fournisseursCommandes && typeof etat.fournisseursCommandes === 'object' ? etat.fournisseursCommandes : {};
    if (fc[source]) fc[cible] = clone(fc[source]); else delete fc[cible];
    if (Object.keys(fc).length) etat.fournisseursCommandes = fc; else delete etat.fournisseursCommandes;
    // 2. Les équipes : la cible est là où est la source, et nulle part ailleurs ; ses réglages d'équipe la suivent.
    for (const a of etat.ateliers || []) {
      if (!fabrique(a)) continue;
      const avait = (a.lots || []).some(l => l.includes(source));
      a.lots = (a.lots || []).map(l => l.filter(id => id !== cible)).filter(l => l.length);
      if (avait) a.lots.push([cible]);
      for (const k of PAR_COMMANDE) {
        if (!a[k] || typeof a[k] !== 'object') continue;
        if (Object.prototype.hasOwnProperty.call(a[k], source)) a[k][cible] = a[k][source]; else delete a[k][cible];
      }
    }
    // 3. Les temps par vol, aux étapes de son chemin.
    const services = flux ? p.servicesDuParcours(flux) : [];
    const [sc, sk, cc, ck] = [cieDe(source), cabineDe(source), cieDe(cible), cabineDe(cible)];
    for (const s of services) {
      const t = (x.complet || {})[s] || bareme[s] || {};
      const v = p.minutesParVol(t, { cie: sc, cabine: sk, id: source });
      const commun = t[p.cleBareme(p.TOUTES, ck)];
      const cle = p.cleBareme(cc, ck);
      if (v == null || (Number.isFinite(commun) && p.versHeures(v) === p.versHeures(commun))) {
        // Rien à écrire : un barème propre perd la valeur de la cible ; un service qui suit son père reste sans barème.
        if (bareme[s]) { delete bareme[s][cle]; if (!Object.keys(bareme[s]).length) delete bareme[s]; }
        continue;
      }
      const ligne = bareme[s] || (bareme[s] = clone((x.complet || {})[s] || {}));
      ligne[cle] = v; detail[s] = 'compagnie';
    }
    return { etat, bareme, detail };
  }

  const api = { ligneDuJour, ordre, equipeDeLEtape, tempsDeLEtape, modele, html, copier };
  if (NODE) module.exports = api;
  else root.OrlyCommandeFiche = api;
})(typeof window !== 'undefined' ? window : globalThis);
