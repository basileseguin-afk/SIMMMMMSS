/* ==========================================================================
 *  LA FICHE D'UNE ÉQUIPE, ALLÉGÉE (version 1, évolution 49 — PROMPT 58)
 *  ------------------------------------------------------------------------
 *  Dans « Services et équipes », la fiche d'une équipe ne perd aucun réglage
 *  utile, mais ne montre que ce qui la distingue :
 *  (a) la présence, les pauses et l'ordre des lots valent pour toute l'unité
 *      (« Réglages ») ; leur champ ne se montre que si l'équipe a sa propre
 *      valeur — les règles d'avant : une présence saisie, des pauses coupées,
 *      un ordre choisi. Sinon, une ligne : « Différent des Réglages pour
 *      cette équipe : + sa présence · + ses pauses · + l'ordre de ses lots »,
 *      un lien par champ qui n'est pas montré. Un lien montre le champ, à la
 *      valeur des Réglages, et ne change rien ; le champ reste là jusqu'à la
 *      fin de la visite de la fiche (`ouverts`). À côté d'un champ qui a sa
 *      valeur, « revenir aux Réglages » l'efface, en un geste qui se défait.
 *  (b) la présence au contrat, un champ du banc d'essai, ne se montre que si
 *      la sauvegarde lui donne une valeur, avec « revenir aux Réglages » qui
 *      l'efface ; de même pour l'encadrement d'un service, dont la présence
 *      suit la règle de (a) : sans valeur, « Leur présence : comme les
 *      équipes · 8 h · changer ». Le calcul lit les mêmes clés qu'avant.
 *  (c) « Effectif » (sa liste) et « Personnes » (son nombre) font une ligne,
 *      « Personnes » : la liste, les mêmes choix et les mêmes clés ; à côté,
 *      le nombre — un champ s'il est saisi, « calculé » sans cadre sinon.
 *  (d) « Comment se compte le lavage ? » se règle dans la fiche du service ;
 *      celle d'une équipe de plonge le dit, en une ligne, avec un lien.
 *  Rien ne se réécrit : les champs sont ceux de la fiche d'avant (ateliers.js),
 *  ôtés ou montrés avec leurs attributs ; les mêmes gestes écrivent les mêmes clés. Les
 *  fonctions sans navigateur se testent sous Node.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /** Les trois réglages de toute l'unité qu'une équipe peut faire autrement (a), dans l'ordre de la ligne. `champ` : son
   *  `data-at-champ` dans la fiche d'avant. */
  const EXCEPTIONS = Object.freeze([
    Object.freeze({ cle: 'presence', champ: 'presence', lien: '+ sa présence', dit: 'sa présence' }),
    Object.freeze({ cle: 'pauses', champ: 'regime', lien: '+ ses pauses', dit: 'ses pauses' }),
    Object.freeze({ cle: 'ordre', champ: 'ordreSouple', lien: '+ l’ordre de ses lots', dit: 'l’ordre de ses lots' })
  ]);
  /**
   * (e) 2 « Emporte du matériel propre (trolleys, porcelaine) », ce que fait le calcul (moteur/production.js, « Le matériel
   * propre : un lot ne part pas sans ce qu'il emporte » : `prendreMateriel`, qui attend le matériel que la plonge crédite).
   */
  const MATERIEL = 'Avant chaque lot, l’équipe prend le matériel propre qu’il lui faut ; s’il en manque, elle attend que la plonge en lave.';
  /** (b) La présence au contrat d'une équipe : montrée seulement avec une valeur, sans lien pour l'ouvrir. */
  const CONTRAT = Object.freeze({ cle: 'contrat', champ: 'presence-contrat', dit: 'sa présence au contrat' });
  const LIGNE = 'Différent des Réglages pour cette équipe :';
  const REVENIR = 'revenir aux Réglages';
  const regimeDe = a => (a && a.regime && typeof a.regime === 'object' ? a.regime : null);
  /** Ses pauses sont-elles coupées ? (La case « Poste avec pauses » décochée.) */
  const pausesCoupees = a => !!a && (a.regime === false || (!!regimeDe(a) && regimeDe(a).actif === false));

  /**
   * L'équipe a-t-elle sa propre valeur pour `cle` ? Les règles de la fiche d'avant : une présence saisie (la note disait
   * « propre à cette équipe »), des pauses coupées, un ordre choisi (souple ou strict) ; (b) une présence au contrat.
   */
  function aSaValeur(a, cle) {
    if (!a) return false;
    if (cle === 'presence') return !pausesCoupees(a) && !!regimeDe(a) && regimeDe(a).presence !== undefined;
    if (cle === 'pauses') return pausesCoupees(a);
    if (cle === 'ordre') return typeof a.ordreSouple === 'boolean';
    if (cle === 'contrat') return Number.isFinite(a.presenceContrat);
    return false;
  }

  /**
   * Ce que la fiche de cette équipe peut montrer de (a) : la présence et les pauses pour toute équipe qui a un poste
   * (pas une mise à disposition) — la présence seulement quand ses pauses suivent les Réglages, comme avant : sans
   * pauses, le poste n'a pas de fin et la présence ne joue pas ; l'ordre de ses lots pour une équipe qui prépare ou un
   * robot.
   */
  function possible(a, cle) {
    if (!a || a.type === 'dispo') return false;
    if (cle === 'presence') return !pausesCoupees(a);
    if (cle === 'pauses') return true;
    if (cle === 'ordre') return a.type === 'manuel' || a.type === 'robot';
    return false;
  }

  /**
   * Ce que la fiche montre et ce que la ligne propose. `ouverts` : les clés qu'un lien a montrées pendant cette visite.
   * @returns {{montres: string[], liens: string[], contrat: boolean}} montres — les champs de (a) visibles ; liens — ceux
   *   que la ligne nomme (ni montrés, ni sans objet) ; contrat — la présence au contrat se montre (b).
   */
  function etat(a, ouverts) {
    const o = ouverts instanceof Set ? ouverts : new Set(ouverts || []);
    const montres = EXCEPTIONS.filter(x => possible(a, x.cle) && (aSaValeur(a, x.cle) || o.has(x.cle))).map(x => x.cle);
    const liens = EXCEPTIONS.filter(x => possible(a, x.cle) && !montres.includes(x.cle)).map(x => x.cle);
    return { montres, liens, contrat: aSaValeur(a, 'contrat') };
  }

  /** La ligne de (a), en HTML ; vide quand tout est montré. Chaque lien porte la clé qu'il montre. */
  function ligneHTML(liens) {
    const l = EXCEPTIONS.filter(x => (liens || []).includes(x.cle));
    if (!l.length) return '';
    return `<p class="se-exceptions">${LIGNE} ${l.map(x => `<a href="#" class="lien-discret" data-se-exception="${x.cle}">${esc(x.lien)}</a>`).join(' · ')}</p>`;
  }

  /** « revenir aux Réglages », à côté du champ `cle` qui a sa valeur. */
  const revenirHTML = cle => `<a href="#" class="lien-discret se-revenir" data-se-revenir="${esc(cle)}">${REVENIR}</a>`;

  /**
   * Efface la valeur propre `cle` de l'équipe `a` (dans un geste qui se défait) : ce qu'écrivait déjà la fiche d'avant
   * quand on vidait le champ, cochait « Poste avec pauses », choisissait « le réglage général ». Les mêmes clés.
   */
  function revenir(a, cle) {
    if (cle === 'presence') { const r = { ...regimeDe(a) }; delete r.presence; a.regime = r; }
    else if (cle === 'pauses') a.regime = { ...(regimeDe(a) || {}), actif: true };
    else if (cle === 'ordre') delete a.ordreSouple;
    else if (cle === 'contrat') delete a.presenceContrat;
    return a;
  }

  /** La notification de « revenir aux Réglages », en moins de douze mots (règle 19). */
  function message(nom, cle) {
    const n = '« ' + nom + ' »';
    if (cle === 'presence') return n + ' : sa présence revient aux Réglages.';
    if (cle === 'pauses') return n + ' : ses pauses reviennent aux Réglages.';
    if (cle === 'ordre') return n + ' : l’ordre de ses lots revient aux Réglages.';
    if (cle === 'contrat') return n + ' : sa présence au contrat est effacée.';
    return n + ' : revient aux Réglages.';
  }

  /**
   * « revenir aux Réglages » sur l'équipe `id`, par le centre des équipes (ateliers.js) : un geste de `changer`, qui
   * s'annule (« Annuler » de la notification, Ctrl+Z). Rien à effacer : rien ne bouge. Rend vrai si le geste a eu lieu.
   */
  function revenirAuxReglages(centre, id, cle) {
    const trouver = () => ((centre && centre.state && centre.state.ateliers) || []).find(x => x.id === id);
    const a = trouver();
    if (!a || !aSaValeur(a, cle)) return false;
    return centre.changer(() => { revenir(trouver(), cle); }, message(a.nom, cle));
  }

  /** Une durée en heures : « 8 h », « 7 h 30 ». */
  const heures = m => { const x = Math.round(+m || 0); return Math.floor(x / 60) + ' h' + (x % 60 ? ' ' + String(x % 60).padStart(2, '0') : ''); };
  /** « 07:30 » : une présence, comme l'écrit le champ de l'encadrement. */
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

  /**
   * (b) L'encadrement d'un service : sa présence se montre si elle a sa valeur, ou si « changer » l'a montrée pendant la
   * visite (`enc-presence`) ; sa présence au contrat, seulement si elle a sa valeur. `x` : { personnes, presence,
   * presenceContrat } (ateliers.js, `encadrementDe`).
   */
  function etatEncadrement(x, ouverts) {
    const o = ouverts instanceof Set ? ouverts : new Set(ouverts || []), e = x || {};
    const propre = Number.isFinite(e.presence);
    return { presence: propre || o.has('enc-presence'), presencePropre: propre, contrat: Number.isFinite(e.presenceContrat) };
  }
  /** La notification de « revenir aux Réglages » pour l'encadrement du service `nom`, en moins de douze mots. */
  const messageEncadrement = (nom, cle) => (cle === 'enc-contrat' ? nom + ' : présence au contrat de l’encadrement effacée.'
    : nom + ' : présence de l’encadrement des Réglages.');

  /**
   * « revenir aux Réglages » pour l'encadrement du service `service` (`enc-presence`, `enc-contrat`), par le centre des
   * équipes : la même écriture que les champs (`regleEncadrementHoraires`), l'autre valeur gardée. Rend vrai si le geste
   * a eu lieu.
   */
  function revenirEncadrement(centre, service, nom, cle) {
    if (!centre || !centre.encadrementDe || !centre.regleEncadrementHoraires) return false;
    const d = centre.encadrementDe(service), e = etatEncadrement(d);
    if (cle === 'enc-presence' ? !e.presencePropre : !e.contrat) return false;
    const p = cle === 'enc-presence' ? '' : (e.presencePropre ? hhmm(d.presence) : '');
    const c = cle === 'enc-contrat' ? '' : (e.contrat ? hhmm(d.presenceContrat) : '');
    return centre.regleEncadrementHoraires(service, p, c, null, messageEncadrement(nom, cle)) !== false;
  }

  /* ---- le navigateur : ranger la fiche d'avant ---------------------------------------------------------------------- */

  /** Le champ `champ` de la fiche (hors du tableau « Ses shifts »), et ce qui le porte : son étiquette. */
  function porteur(bloc, champ) {
    const el = [...bloc.querySelectorAll(`[data-at-champ="${champ}"]`)].find(e => !e.closest('.se-shifts'));
    return el ? { el, label: el.closest('label') || el } : null;
  }
  /** Envelopper `noeuds` (l'étiquette, et la note de la présence) d'un cadre d'exception, avec « revenir aux Réglages ». */
  function envelopper(d, noeuds, cle, avecRetour) {
    const w = d.createElement('div');
    w.className = 'se-exception'; w.dataset.seExceptionChamp = cle;
    noeuds[0].before(w);
    for (const n of noeuds) w.appendChild(n);
    if (avecRetour) w.insertAdjacentHTML('beforeend', ' ' + revenirHTML(cle));
    return w;
  }

  /**
   * (a) et (b) dans la fiche d'une équipe (`bloc`, son article) : les champs sans valeur propre partent, la ligne les
   * remplace ; ceux qui restent ont « revenir aux Réglages » quand ils ont leur valeur. `o` : { ouverts, aide }.
   */
  function poserExceptions(bloc, a, o = {}) {
    const d = bloc.ownerDocument, e = etat(a, o.ouverts), aide = o.aide || [];
    const places = [];
    for (const x of EXCEPTIONS) {
      const p = porteur(bloc, x.champ); if (!p) continue;
      const noeuds = [p.label];
      // La présence : la note qui la suit (« réglage général · 450 min — soit 6,5 h de travail ») part avec elle.
      if (x.cle === 'presence' && p.label.nextElementSibling && p.label.nextElementSibling.matches('.mini-note')) noeuds.push(p.label.nextElementSibling);
      const montre = e.montres.includes(x.cle);
      places.push(p.label);
      if (!montre) { for (const n of noeuds) n.remove(); continue; }
      envelopper(d, noeuds, x.cle, aSaValeur(a, x.cle));
    }
    // (b) La présence au contrat : seulement avec sa valeur, et « revenir aux Réglages » qui l'efface.
    const c = porteur(bloc, CONTRAT.champ);
    if (c && !e.contrat) c.label.remove();
    else if (c) {
      envelopper(d, [c.label], CONTRAT.cle, true);
      aide.push({ titre: 'Présence au contrat', html: 'Au-delà de la présence au contrat, chaque personne fait des heures sup d’office, chaque jour (banc d’essai). '
        + 'Le champ ne se montre que si la sauvegarde lui donne une valeur ; « revenir aux Réglages » l’efface.' });
    }
    const ligne = ligneHTML(e.liens);
    if (ligne) {
      const cases = bloc.querySelector('.at-cases');
      if (cases) cases.insertAdjacentHTML('afterbegin', ligne);
      else if (places.length) bloc.insertAdjacentHTML('beforeend', ligne);
      aide.push({ titre: 'Différent des Réglages', html: 'La présence, les pauses et l’ordre des lots se règlent pour toute l’unité dans « Réglages ». '
        + 'Une équipe peut avoir les siens : un lien montre le champ, à la valeur des Réglages, sans rien changer ; « revenir aux Réglages » efface sa valeur.' });
    }
    return e;
  }

  /**
   * (b) L'encadrement d'un service, dans ses « Réglages avancés » : `box`, l'étiquette `.mu-encadrement-horaires` de
   * unite.js (« Leur présence … au contrat … »). Ses deux champs restent dans une même boîte de cette classe : unite.js lit
   * l'un et l'autre quand l'un change ; un champ qui ne se montre pas y reste, caché. `o` : { ouverts, generale (la
   * présence des Réglages, en minutes) }.
   */
  function poserEncadrement(box, x, o = {}) {
    if (!box) return null;
    const d = box.ownerDocument, e = etatEncadrement(x, o.ouverts);
    const pres = box.querySelector('[data-mu-encadrement-presence]'), con = box.querySelector('[data-mu-encadrement-contrat]');
    if (!pres || !con) return e;
    const note = box.querySelector('small');
    const div = d.createElement('div');
    div.className = 'mu-encadrement-horaires se-encadrement';
    const cache = el => { const s = d.createElement('span'); s.hidden = true; s.appendChild(el); return s; };
    const champ = (el, titre, cle, retour, avec) => {
      const w = d.createElement('div'), l = d.createElement('label');
      w.className = 'se-exception'; w.dataset.seExceptionChamp = cle;
      l.append(titre + ' ', el);
      if (avec) l.appendChild(avec);
      w.appendChild(l);
      if (retour) w.insertAdjacentHTML('beforeend', ' ' + revenirHTML(cle));
      return w;
    };
    const generale = Number.isFinite(o.generale) ? o.generale : null;
    if (e.presence) {
      if (generale !== null) pres.placeholder = hhmm(generale);
      div.appendChild(champ(pres, 'Leur présence', 'enc-presence', e.presencePropre));
    } else {
      const p = d.createElement('p');
      p.className = 'se-encadrement-ligne';
      p.innerHTML = 'Leur présence : comme les équipes · ' + esc(generale !== null ? heures(generale) : 'les Réglages')
        + ' · <a href="#" class="lien-discret" data-se-exception="enc-presence">changer</a>';
      div.append(p, cache(pres));
    }
    // La note (« au-delà du contrat, des heures sup d'office chaque jour ») va avec la présence au contrat, et part sans elle.
    div.appendChild(e.contrat ? champ(con, 'Leur présence au contrat', 'enc-contrat', true, note) : cache(con));
    box.replaceWith(div);
    return e;
  }

  /**
   * (c) « Personnes », une ligne : la liste d'« Effectif » (les mêmes choix, les mêmes clés : `effectif`), puis le nombre
   * — le champ `personnes` s'il est saisi (constant, imposé), « calculé », sans cadre, sinon (règle 14 ; le nombre calculé
   * ne se dit pas ici, évolution 22 b). Une équipe sans cette liste (plonge, handling, mise à disposition) et un robot
   * (« Ses shifts », fiche-robot.js) gardent leurs champs. Rend vrai si la ligne est posée.
   */
  function poserPersonnes(bloc, a, o = {}) {
    if (!a || a.type === 'robot' || a.type === 'dispo') return false;
    const d = bloc.ownerDocument, aide = o.aide || [];
    const eff = porteur(bloc, 'effectif'), pers = porteur(bloc, 'personnes');
    const calc = [...bloc.querySelectorAll('.at-pers-calc')].find(e => !e.closest('.se-shifts'));
    if (!eff || !(pers || calc)) return false;
    const avant = pers ? pers.label : calc, g = d.createElement('div');
    const id = 'se-pers-' + String(a.id).replace(/[^\w-]/g, '_');
    g.className = 'se-personnes' + (avant.classList.contains('mu-eq-pers') ? ' mu-eq-pers' : '');
    g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', id);
    g.innerHTML = `<span class="se-personnes-titre" id="${id}">Personnes</span>`;
    // La liste de choix, telle quelle ; son nom lu dit ce qu'elle règle.
    eff.el.setAttribute('aria-label', 'Personnes : comment se compte leur nombre');
    if (eff.label.title) eff.el.title = eff.label.title;
    g.appendChild(eff.el);
    if (pers) {
      pers.el.setAttribute('aria-label', 'Nombre de personnes');
      g.appendChild(pers.el.closest('.champ-unite') || pers.el);
    } else {
      // Le nombre calculé, tel quel : « calculé » dans son `output` (un résultat, sans cadre ni fond).
      const out = calc.querySelector('output'), t = d.createElement('span'), dit = calc.querySelector('small');
      t.className = 'se-personnes-calcule at-pers-calc'; t.title = calc.title || '';
      t.appendChild(out || Object.assign(d.createElement('output'), { textContent: 'calculé' }));
      g.appendChild(t);
      if (dit) aide.push({ titre: 'Personnes calculées', html: esc('Calculé ' + dit.textContent.trim().replace(/^calculé\s*·?\s*/, '') + '.') });
    }
    // Évolution 55 (g) : constante (son choix, ou celui de son service), elle ne compte aucun temps : la ligne le dit, à
    // côté de son nombre ; l'aide nomme l'autre choix, l'effectif imposé, pour essayer un nombre de personnes.
    if (o.constant) g.insertAdjacentHTML('beforeend', '<small class="se-sans-temps">aucun temps compté</small>');
    avant.before(g);
    if (eff.label !== eff.el) eff.label.remove();
    avant.remove();
    aide.push({ titre: 'Personnes', html: 'Le service choisit pour ses équipes comment se compte leur nombre de personnes ; '
      + 'cette équipe peut faire autrement : sa liste, à côté de son nombre.'
      + (o.constant ? ' Constante, elle garde le nombre saisi et ne compte aucun temps par vol. Pour essayer un nombre de personnes'
        + ' avec les temps par vol, choisissez « Dépend des vols, effectif imposé (essai) ».' : '') });
    return true;
  }

  /**
   * (d) Une équipe de plonge : « Comment se compte le lavage ? » se règle dans la fiche de son service (une seconde vue
   * liée, règle 3). Sa fiche le dit en une ligne, avec sa façon à elle : « Lavage : par vol · se règle dans la fiche du
   * service → ». Rend vrai si la ligne est posée.
   */
  function poserLavage(bloc, a) {
    if (!a || a.type !== 'lavage') return false;
    const p = porteur(bloc, 'plonge-mode'); if (!p) return false;
    const l = bloc.ownerDocument.createElement('p');
    l.className = 'se-lavage-renvoi';
    l.innerHTML = 'Lavage : ' + (a.parVol ? 'par vol' : 'par débit') + ' · <a href="#" class="lien-discret" data-se-lavage-service="'
      + esc(a.service) + '">se règle dans la fiche du service →</a>';
    p.label.replaceWith(l);
    return true;
  }

  /**
   * (c) Ce que règlent les champs qui restent à part, une phrase chacun, derrière le « ? » : « Minimum pour tourner »,
   * « Postes de travail » (une limite), « Personnes sur la journée » d'une mise à disposition ; (e) 2 « Emporte du
   * matériel propre ».
   */
  function aideDesChamps(bloc, a, aide) {
    const borne = a && (a.type === 'robot' || a.tapis === true);
    if (bloc.querySelector('[data-at-champ="personnesMin"]')) aide.push({ titre: 'Minimum pour tourner', html: a && a.type === 'robot'
      ? 'Sous ce nombre de personnes, le robot ne tourne pas.' : 'Sous ce nombre de personnes, renforts compris, la chaîne ne tourne pas.' });
    if (bloc.querySelector('[data-at-champ="personnesMax"]')) aide.push({ titre: 'Postes de travail', html: borne
      ? 'Une limite : l’effectif calculé et les renforts s’arrêtent là ; vide, aucune.' : 'Une limite : les renforts ne portent pas l’équipe au-delà ; vide, aucune.' });
    if (bloc.querySelector('.at-pers-jour [data-at-champ="personnes"]')) aide.push({ titre: 'Personnes sur la journée',
      html: 'Combien de personnes y travaillent en tout sur la journée, une présence chacune ; le calcul n’en dépend pas.' });
    if (bloc.querySelector('[data-at-champ="consomme"]')) aide.push({ titre: 'Emporte du matériel propre', html: esc(MATERIEL) });
  }

  /*
   * Évolution 50 (e) : une liste de la fiche montre son choix en entier. Une case de la grille des champs fait au moins
   * 160 px ; une liste y laisse au moins 122 px à son texte (bord, marges, flèche) ; un caractère en prend 6,5 au plus.
   * Au-delà de LISTE_LARGE caractères, le champ prend deux cases ; au-delà de LISTE_PLEINE, toute la ligne, et la liste
   * la largeur de son choix le plus long.
   */
  const LISTE_LARGE = 18, LISTE_PLEINE = 45;
  /** La place qu'il faut à une liste dont le choix est `texte` : null (une case), 'large' (deux), 'pleine' (la ligne). */
  function placeDeListe(texte) {
    const n = String(texte || '').trim().length;
    return n > LISTE_PLEINE ? 'pleine' : n > LISTE_LARGE ? 'large' : null;
  }
  /** Les champs à liste de la grille (`.at-champs`) : la place de leur choix. Rend le nombre de champs élargis. */
  function listesEnEntier(bloc) {
    let n = 0;
    for (const s of bloc.querySelectorAll('.at-champs select')) {
      const cas = s.closest('.at-champs > *'), o = s.options[s.selectedIndex];
      if (!cas || s.closest('table') || !o) continue;
      const p = placeDeListe(o.textContent);
      if (p) { cas.classList.add('se-liste-' + p); n++; }
    }
    return n;
  }

  /** Tout ranger ; rend l'état de (a). `o` : { ouverts, aide }. */
  function poser(bloc, a, o = {}) {
    if (!bloc || !a) return null;
    listesEnEntier(bloc);
    poserLavage(bloc, a);
    poserPersonnes(bloc, a, o);
    aideDesChamps(bloc, a, o.aide || []);
    return poserExceptions(bloc, a, o);
  }

  const api = { EXCEPTIONS, CONTRAT, LIGNE, REVENIR, MATERIEL, aSaValeur, possible, etat, ligneHTML, revenir, message, revenirAuxReglages,
    heures, hhmm, etatEncadrement, messageEncadrement, revenirEncadrement, poser, poserExceptions, poserEncadrement, poserPersonnes, poserLavage,
    LISTE_LARGE, LISTE_PLEINE, placeDeListe, listesEnEntier };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyFicheEquipe = api;
})(typeof window !== 'undefined' ? window : globalThis);
