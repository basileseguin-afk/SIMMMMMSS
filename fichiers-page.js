/* « Fichiers » : les classeurs Excel, au même endroit (version 1, évolution 22).
 *
 * Un tableau, une ligne par classeur, une colonne par sens : « Importer »,
 * « Exporter », « Classeur vide à remplir ». Un sens qui n'existe pas se dit
 * « sans objet ».
 *
 * Rien n'est réécrit : chaque classeur a déjà ses boutons, construits par le
 * module qui sait l'écrire et le relire (ateliers.js, reglages.js et
 * flow-center.js — ces deux-là communs avec la version 2, et laissés tels
 * quels). Le tableau les reprend par leur identifiant, avec leurs gestes : le
 * même clic donne le même fichier, le même import le même état. Seul leur mot
 * change, pour dire le sens de la colonne ; leur infobulle dit toujours ce que
 * le classeur contient.
 *
 * Évolution 22 (b) : les classeurs des pages que « Services et équipes » a
 * reprises. Évolution 22 (e) : tous les classeurs — le programme des vols,
 * les retours, les équipes et les chemins, les horaires, les temps par vol,
 * les résultats de la journée et de la période, les liens. Trois façons de
 * remplir une cellule :
 *   - un identifiant : l'élément qui existe déjà dans la page y est rangé ;
 *   - `declenche` : un bouton neuf, qui clique un élément resté à sa place
 *     (l'import des vols reste aussi sur « Programme ») ;
 *   - `geste` : un bouton neuf, qui appelle un geste que la page fournit
 *     (`gestes`), avec son état : un geste qui ne peut pas se faire est grisé,
 *     et dit pourquoi ;
 *   - `lien` : un lien vers une autre page, à un endroit (`lieu`) : il garde
 *     son mot et son allure de lien (évolution 32 : « Dans Calage → »).
 *
 * Évolution 32 (seconde moitié) : la rangée du classeur des mois passés (son nom depuis l'évolution 45 d).
 * Retouche 50b.1 : la place que l'outil prend dans le navigateur
 * (`direPlace`) ; la question de « Remettre l'outil à zéro »
 * (`questionRemise`, `demanderRemise`) et ce qu'elle efface
 * (`estEntreeDeLOutil`, `entreesAEffacer`).
 *
 * PROMPT 45c (g) : la page a deux vues, « Sauvegarde » et « Classeurs Excel »
 * (`VUES`, `vueDuLieu`, `poserVues`, `montrerVue`) ; un lien venu d'ailleurs
 * (`data-lieu="classeurs"`) ouvre les classeurs. Ce que l'outil garde dans ce
 * navigateur se dit en une rangée (`direGarde`). Dans le tableau, un classeur
 * vide est un lien ; « Importer » et « Exporter » restent des boutons.
 */
(function (root) {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* Les sens, dans l'ordre des colonnes. */
  const SENS = [
    { id: 'importer', nom: 'Importer' },
    { id: 'exporter', nom: 'Exporter' },
    { id: 'vide', nom: 'Classeur vide à remplir', mot: 'Classeur vide' }
  ];

  /* Les classeurs, dans l'ordre des lignes. `importer`, `exporter`, `vide` : ce qui remplit la cellule (voir l'en-tête). */
  const CLASSEURS = [
    { id: 'vols', nom: 'Programme des vols', note: 'Les départs et les retours d’un jour, ou un programme daté. L’import se fait aussi sur la page « Programme ».',
      importer: [{ declenche: '#imp-vols', id: 'fi-vols-import' }], exporter: ['exp-vols'],
      vide: [{ id: 'csv-template', nom: 'Un jour (CSV)' }, { id: 'csv-template-date', nom: 'Programme daté (CSV)' }] },
    { id: 'retours', nom: 'Retours', note: 'La planche retour : quand chaque vol revient à l’unité, pour la plonge.',
      importer: [{ geste: 'planche-importer', id: 'fi-planche-import' }], exporter: [{ geste: 'planche-exporter', id: 'fi-planche-export' }],
      vide: [{ geste: 'planche-vide', id: 'fi-planche-vide' }] },
    { id: 'equipes-chemins', nom: 'Équipes et chemins', note: 'Les équipes, ce qu’elles préparent et les chemins, feuille par feuille.',
      importer: ['at-import-btn', 'at-import'], exporter: ['at-export'] },
    { id: 'horaires', nom: 'Horaires des équipes', note: 'L’heure de début de chaque équipe, dans un petit classeur à modifier puis réimporter.',
      importer: [{ declenche: '#at-import', id: 'fi-horaires-import' }], exporter: ['at-export-horaires'] },
    { id: 'equipes', nom: 'Équipes et horaires', note: 'Toutes les équipes d’un coup : jour, heure de début, personnes, commandes dans l’ordre.',
      importer: ['rc-import-btn', 'rc-import'], exporter: ['rc-export'] },
    { id: 'temps', nom: 'Temps par vol, vue d’ensemble', note: 'Tous les temps par vol d’un coup : une compagnie par bloc, ses classes, un service par colonne.',
      importer: ['rg-recap-import-btn', 'rg-recap-import'], exporter: ['rg-recap-export'] },
    { id: 'etude', nom: 'Temps par vol, service par service', note: 'L’étude de temps de l’unité, prête à remplir : une ligne par service, compagnie et classe, et les réglages du rythme.',
      importer: ['rg-import-btn', 'rg-import'], exporter: ['rg-export'] },
    { id: 'journee', nom: 'Résultats de la journée', note: 'La journée calculée : son classeur Excel (la charge des équipes, les vols, les réponses), ou son fichier JSON (les départs, les commandes, le journal).',
      exporter: [{ geste: 'journee-classeur', id: 'fi-journee-classeur', nom: 'Exporter (Excel)' }, { geste: 'journee-json', id: 'fi-journee-json', nom: 'Exporter (JSON)' }] },
    { id: 'periode', nom: 'Résultats de la période', note: 'La période simulée : chaque jour de travail, chaque équipe, chaque vol.',
      exporter: [{ geste: 'periode', id: 'fi-periode' }] },
    { id: 'liens', nom: 'Liens entre services', note: 'Qui livre qui dans l’unité (un fichier JSON).',
      importer: ['fc-import-button', 'fc-import'], exporter: ['fc-export'] },
    // Évolution 32 (seconde moitié) : les mois passés s'ajoutent dans la page « Calage », panneau « Ajouter des mois ».
    { id: 'apprentissage', nom: 'Classeur des mois passés', note: 'Les vols et les heures réelles de mois passés, pour le calage.',
      importer: [{ lien: 'rg-calage', lieu: 'ajouter', id: 'fi-apprentissage-import', nom: 'Dans Calage →' }],
      vide: [{ geste: 'apprentissage-vide', id: 'fi-apprentissage-vide' }] }
  ];

  const SANS_OBJET = '<span class="fi-sans">sans objet</span>';
  const normal = x => (typeof x === 'string' ? { id: x } : x || {});

  /**
   * Le tableau des classeurs, ses cellules vides : `poser` y range les boutons. Un sens qu'un classeur n'a pas dit
   * « sans objet ».
   * @param {{id: string, nom: string, note?: string, importer?: Array, exporter?: Array, vide?: Array}[]} classeurs
   * @returns {string} du HTML
   */
  function tableau(classeurs = CLASSEURS) {
    return `<div class="table-scroll"><table class="svc-table fi-classeurs"><caption class="sr-only">Les classeurs Excel</caption>
      <thead><tr><th scope="col">Classeur</th>${SENS.map(s => `<th scope="col">${esc(s.nom)}</th>`).join('')}</tr></thead>
      <tbody>${classeurs.map(c => `<tr data-classeur="${esc(c.id)}"><th scope="row">${esc(c.nom)}${c.note ? `<small>${esc(c.note)}</small>` : ''}</th>${
        SENS.map(s => `<td data-fi-sens="${s.id}">${(c[s.id] || []).length ? '' : SANS_OBJET}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  /**
   * Un bouton prend le mot de sa colonne (ou le sien) et nomme son classeur ; son pictogramme reste. `lien` : il se lit
   * comme un lien (un classeur vide, PROMPT 45c g), sans pictogramme.
   */
  function nommer(e, doc, mot, classeur, lien) {
    const ico = !lien && e.querySelector && e.querySelector('svg');
    e.textContent = '';
    if (ico) e.appendChild(ico);
    e.appendChild(doc.createTextNode(mot));
    e.setAttribute('aria-label', mot + ' : ' + classeur.nom);
    if (!e.classList) return;
    // Un classeur vide : un lien discret (texte foncé souligné, charte règle 13).
    if (lien) { e.classList.remove('btn', 'btn-sm', 'btn-play'); e.classList.add('lien-discret'); return; }
    // Dans le tableau, les autres boutons ont la même taille (un lien discret, un grand bouton y deviennent un petit bouton).
    e.classList.remove('lien-discret', 'btn-play'); e.classList.add('btn', 'btn-sm');
  }

  /**
   * Dessine le tableau dans `hote` et y range les boutons de chaque classeur. Un bouton dit le sens de sa colonne et
   * nomme son classeur ; un sens dont le bouton manque dit « sans objet ».
   * @param {HTMLElement} hote
   * @param {Document} doc
   * @param {object[]} classeurs
   * @param {Object<string, {faire: Function, etat?: Function}>} gestes  les gestes que la page fournit ; `etat()` rend
   *   `{ ok: boolean, raison?: string }` : un geste qui ne peut pas se faire est grisé, et dit pourquoi
   */
  function poser(hote, doc, classeurs = CLASSEURS, gestes = {}) {
    if (!hote || !doc) return;
    hote.innerHTML = tableau(classeurs);
    for (const c of classeurs) for (const s of SENS) {
      const cellule = hote.querySelector(`tr[data-classeur="${c.id}"] td[data-fi-sens="${s.id}"]`);
      if (!cellule) continue;
      let pose = 0;
      for (const x of (c[s.id] || []).map(normal)) {
        const mot = x.nom || s.mot || s.nom;
        if (x.lien) {
          // Un lien vers une autre page (évolution 32) : la page le suit par son `data-page` et son `data-lieu`.
          const b = doc.createElement('button');
          b.type = 'button'; b.className = 'lien-discret'; if (x.id) b.id = x.id;
          b.dataset.page = x.lien; if (x.lieu) b.dataset.lieu = x.lieu;
          // Son nom, comme celui des autres boutons du tableau : « Importer dans Calage : Classeur des mois passés ».
          const ou = mot.replace(/\s*→$/, '');
          b.textContent = mot; b.setAttribute('aria-label', s.nom + ' ' + ou.charAt(0).toLowerCase() + ou.slice(1) + ' : ' + c.nom);
          cellule.appendChild(b); pose++;
          continue;
        }
        if (x.declenche || x.geste) {
          // Un bouton neuf : il clique un élément resté à sa place, ou appelle un geste de la page.
          if (x.declenche && !doc.querySelector(x.declenche)) continue;
          if (x.geste && !(gestes[x.geste] && typeof gestes[x.geste].faire === 'function')) continue;
          const b = doc.createElement('button');
          b.type = 'button'; b.className = 'btn btn-sm'; if (x.id) b.id = x.id;
          if (x.declenche) b.dataset.fiDeclenche = x.declenche; else b.dataset.fiGeste = x.geste;
          nommer(b, doc, mot, c, s.id === 'vide');
          cellule.appendChild(b); pose++;
          continue;
        }
        const e = doc.getElementById(x.id);
        if (!e) continue;
        if (e.tagName === 'BUTTON') nommer(e, doc, mot, c, s.id === 'vide');
        cellule.appendChild(e); pose++;
      }
      if (!pose) cellule.innerHTML = SANS_OBJET;
    }
    if (!hote._fiLie) {
      hote._fiLie = true;
      hote.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('[data-fi-declenche],[data-fi-geste]');
        if (!b || b.disabled) return;
        if (b.dataset.fiDeclenche) { const cible = doc.querySelector(b.dataset.fiDeclenche); if (cible) cible.click(); return; }
        const g = gestes[b.dataset.fiGeste]; if (g) g.faire();
      });
    }
    maj(hote, gestes);
  }

  /** L'état des gestes : un geste qui ne peut pas se faire maintenant est grisé, et sa raison se lit dessous. */
  function maj(hote, gestes = {}) {
    if (!hote || !hote.querySelectorAll) return;
    for (const b of hote.querySelectorAll('[data-fi-geste]')) {
      const g = gestes[b.dataset.fiGeste], e = g && typeof g.etat === 'function' ? g.etat() : { ok: true };
      b.disabled = !e.ok;
      const suivant = b.nextElementSibling;
      let r = suivant && suivant.classList.contains('fi-raison') && !suivant.classList.contains('fi-verrou') ? suivant : null;
      if (e.ok || !e.raison) { if (r) r.remove(); b.removeAttribute('aria-describedby'); continue; }
      if (!r) { r = b.ownerDocument.createElement('small'); r.className = 'fi-raison'; r.id = (b.id || 'fi-' + b.dataset.fiGeste) + '-raison'; b.after(r); }
      r.textContent = e.raison; b.setAttribute('aria-describedby', r.id);
    }
  }

  /**
   * La lecture seule (évolution 22 f) : « Restaurer » et tous les « Importer » sont grisés, avec la raison — sa phrase
   * sous « Restaurer » (`raison`), son mot dans chaque cellule du tableau (`mot`, « Paramétrage verrouillé ») ; les
   * exports et les classeurs vides marchent. À rappeler après `maj` ; `oui` faux rend tout.
   * @param {Document} doc
   * @param {HTMLElement} hote  le tableau des classeurs
   */
  function verrouiller(doc, hote, oui, raison, mot) {
    if (!doc) return;
    const dire = (apres, id, texte) => {
      let r = doc.getElementById(id);
      if (!oui) { if (r) r.remove(); return null; }
      if (!r) { r = doc.createElement('small'); r.className = 'fi-raison fi-verrou'; r.id = id; }
      r.textContent = texte; apres.after(r); return r;
    };
    const griser = (e, r) => {
      if (oui) { if (!e.disabled) e.dataset.fiVerrou = '1'; e.disabled = true; if (r && e.tagName === 'BUTTON') e.setAttribute('aria-describedby', r.id); }
      else if (e.dataset.fiVerrou) { e.disabled = false; delete e.dataset.fiVerrou; if (e.tagName === 'BUTTON') e.removeAttribute('aria-describedby'); }
    };
    for (const cellule of (hote && hote.querySelectorAll ? hote.querySelectorAll('td[data-fi-sens="importer"]') : [])) {
      const controles = [...cellule.querySelectorAll('button,input')]; if (!controles.length) continue;
      const r = dire(controles[controles.length - 1], 'fi-verrou-' + cellule.parentElement.dataset.classeur, mot || raison);
      for (const e of controles) {
        griser(e, r);
        // Le champ resté à sa place (l'import des vols, sur « Programme ») se ferme avec le bouton qui le clique.
        const cible = e.dataset.fiDeclenche ? doc.querySelector(e.dataset.fiDeclenche) : null; if (cible) griser(cible, null);
      }
    }
    const restaurer = doc.getElementById('sauvegarde-import-btn'), champ = doc.getElementById('sauvegarde-import');
    // « Remettre l'outil à zéro » (retouche 50b.1) : grisé comme « Restaurer », et la même phrase dit pourquoi.
    const zero = doc.getElementById('sauvegarde-zero');
    if (restaurer) { const r = dire(restaurer.parentElement, 'fi-verrou-restaurer', raison); griser(restaurer, r); if (zero) griser(zero, r); }
    if (champ) griser(champ, null);
  }

  /** La date de la dernière sauvegarde, dite en clair ; sans sauvegarde, la page le dit. */
  function direSauvegarde(iso) {
    const t = iso ? new Date(iso) : null, deux = n => String(n).padStart(2, '0');
    if (!t || !Number.isFinite(t.getTime())) return 'Aucune sauvegarde faite depuis ce navigateur.';
    return 'Dernière sauvegarde faite depuis ce navigateur : le ' + deux(t.getDate()) + '/' + deux(t.getMonth() + 1) + '/' + t.getFullYear()
      + ' à ' + deux(t.getHours()) + ':' + deux(t.getMinutes()) + '.';
  }

  /* ---- la place prise, la remise à zéro (évolution 32, seconde moitié) ---------------------------------------- */

  const MO = 1024 * 1024;
  /** Des caractères gardés (le navigateur en compte un pour chacun), en Mo, à deux décimales : « 0,52 Mo ». */
  const enMo = n => (Math.max(0, n || 0) / MO).toFixed(2).replace('.', ',') + ' Mo';
  /**
   * Ce que le navigateur garde, en mots : l'unité, ses horaires des vols, les vols chargés, les mois passés, les
   * calages — ce qui n'y est pas ne se dit pas. `articles` : « les 6 mois passés et les 3 calages » (la question) ; sinon
   * « 6 mois passés et 3 calages ». `horaires` (évolution 38) : les horaires des vols ne sont pas à leurs défauts.
   * @param {{horaires?:boolean, vols?:boolean, mois?:number, calages?:number}} o
   */
  function ceQuiVit(o, articles) {
    const compte = (n, un, plusieurs, seul) => (articles ? (n > 1 ? 'les ' + n + ' ' + plusieurs : seul) : n + ' ' + (n > 1 ? plusieurs : un));
    const l = ['l’unité'];
    if (o.horaires) l.push('les horaires des vols');
    if (o.vols) l.push('les vols chargés');
    if (o.mois > 0) l.push(compte(o.mois, 'mois passé', 'mois passés', 'le mois passé'));
    if (o.calages > 0) l.push(compte(o.calages, 'calage', 'calages', 'le calage'));
    return l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0];
  }
  /**
   * La place que l'outil prend dans ce navigateur (la carte « Sauvegarder tout votre travail », retouche 50b.1) :
   * « Dans ce navigateur : 0,52 Mo sur 5 Mo environ. » — un seul nombre, arrondi au centième.
   * @param {{caracteres?:number}} o  `caracteres` : `OrlyMoisAppris.place(…).total`
   */
  function direPlace(o = {}) {
    return 'Dans ce navigateur : ' + enMo(o.caracteres) + ' sur 5 Mo environ.';
  }
  const deux = n => String(n).padStart(2, '0');
  /**
   * Les textes de la question « Remettre l'outil à zéro ? » : ce qui sera effacé, et ce qui serait perdu depuis la
   * dernière sauvegarde (`derniere`, ISO ; aucune : tout).
   * @param {{horaires?:boolean, vols?:boolean, mois?:number, calages?:number, derniere?:string|null}} o
   * @returns {{titre:string, efface:string, perte:string}}
   */
  function questionRemise(o = {}) {
    const t = o.derniere ? new Date(o.derniere) : null, date = t && Number.isFinite(t.getTime())
      ? 'du ' + deux(t.getDate()) + '/' + deux(t.getMonth() + 1) + '/' + t.getFullYear() + ' à ' + deux(t.getHours()) + ':' + deux(t.getMinutes()) : null;
    return { titre: 'Remettre l’outil à zéro ?',
      efface: 'Tout ce que ce navigateur garde sera effacé : ' + ceQuiVit(o, true) + '. L’outil repart vide, comme au premier jour.',
      perte: 'Cela ne se défait pas. ' + (date ? 'Votre dernière sauvegarde date ' + date + ' ; ce que vous avez fait depuis serait perdu.'
        : 'Aucune sauvegarde n’a été faite depuis ce navigateur ; tout serait perdu.') };
  }
  /**
   * Les réponses de la question, dans l'ordre des boutons : la seule pleine d'abord, « Annuler » en dernier. La remise
   * se fait en deux temps (PROMPT 45a f) : « Tout sauvegarder » télécharge le fichier et la question reste ouverte ;
   * son bouton plein devient alors « Remettre à zéro » (`APRES_SAUVEGARDE`).
   */
  const REPONSES_REMISE = [
    { valeur: 'sauver', texte: 'Tout sauvegarder', plein: true },
    { valeur: 'effacer', texte: 'Remettre à zéro sans sauvegarder' },
    { valeur: 'non', texte: 'Annuler' }
  ];
  /** Le second temps : le bouton plein, une fois la sauvegarde téléchargée. */
  const APRES_SAUVEGARDE = { valeur: 'remettre', texte: 'Remettre à zéro' };
  /** Ce que la question dit une fois la sauvegarde téléchargée, à l'heure `t` (une Date, l'heure de ce navigateur). */
  function direTelechargee(t) {
    return 'Sauvegarde téléchargée à ' + deux(t.getHours()) + ':' + deux(t.getMinutes()) + '. Vérifiez qu’elle est bien enregistrée.';
  }
  /**
   * La question, la seule fenêtre par-dessus la page (le `dialog.question` des autres questions) : trois boutons. Le
   * clavier commence sur « Annuler » (le geste ne se défait pas) ; Échap annule.
   * « Tout sauvegarder » appelle `o.sauvegarder()` (vrai : le fichier est parti) et ne ferme pas la question : elle dit
   * l'heure du téléchargement, son bouton plein devient « Remettre à zéro », le clavier revient sur « Annuler ». Rien
   * n'est effacé avant un second clic. Sans `o.sauvegarder`, le bouton répond 'sauver' (le geste d'avant).
   * @param {{sauvegarder?:Function, maintenant?:Function}} [o]  `maintenant` : l'heure (une Date), pour les tests
   * @returns {Promise<'remettre'|'effacer'|'sauver'|null>}
   */
  function demanderRemise(doc, textes, o = {}) {
    return new Promise(resolve => {
      const retour = doc.activeElement, d = doc.createElement('dialog');
      d.className = 'question'; d.id = 'question-remise';
      d.setAttribute('aria-labelledby', 'remise-titre'); d.setAttribute('aria-describedby', 'remise-efface remise-perte');
      d.innerHTML = `<form method="dialog"><h2 id="remise-titre">${esc(textes.titre)}</h2>
        <p id="remise-efface">${esc(textes.efface)}</p><p id="remise-perte">${esc(textes.perte)}</p>
        <p id="remise-sauvee" role="status" hidden></p>
        <div class="question-boutons">${REPONSES_REMISE.map(r => `<button type="submit" class="btn${r.plein ? ' btn-play' : ''}" value="${r.valeur}">${esc(r.texte)}</button>`).join('')}</div></form>`;
      doc.body.appendChild(d);
      const plein = d.querySelector('[value=sauver]');
      if (typeof o.sauvegarder === 'function') plein.addEventListener('click', e => {
        if (plein.value !== 'sauver') return;   // le second temps : « Remettre à zéro » répond
        e.preventDefault();
        if (o.sauvegarder() !== true) return;   // rien n'est parti : la question reste telle quelle
        const t = typeof o.maintenant === 'function' ? o.maintenant() : new Date();
        // La dernière sauvegarde est celle-ci : la phrase d'avant sur ce qui serait perdu n'a plus cours.
        d.querySelector('#remise-perte').textContent = 'Cela ne se défait pas.';
        const dit = d.querySelector('#remise-sauvee'); dit.textContent = direTelechargee(t); dit.hidden = false;
        d.setAttribute('aria-describedby', 'remise-efface remise-perte remise-sauvee');
        plein.value = APRES_SAUVEGARDE.valeur; plein.textContent = APRES_SAUVEGARDE.texte;
        // Le clavier ne reste pas sur un bouton qui efface : il revient sur « Annuler », le temps de vérifier le fichier.
        d.querySelector('[value=non]').focus();
      });
      d.addEventListener('close', () => {
        const v = d.returnValue; d.remove();
        if (retour && retour.isConnected && typeof retour.focus === 'function') retour.focus({ preventScroll: true });
        resolve(v === 'remettre' || v === 'effacer' || v === 'sauver' ? v : null);
      }, { once: true });
      d.showModal();
      d.querySelector('[value=non]').focus();
    });
  }
  /** Les entrées que l'outil écrit dans le navigateur (« ory-… », « orly-… »), préférences comprises ; le tiroir de la version 2 (« ory-v2:… ») n'en est pas. */
  const ENTREE_DE_L_OUTIL = /^(ory|orly)-/;
  const estEntreeDeLOutil = k => typeof k === 'string' && ENTREE_DE_L_OUTIL.test(k) && k.indexOf('ory-v2:') !== 0;
  /**
   * Les entrées à effacer, dans l'ordre : celles de l'outil, la révision (« ory-revision ») en dernier. Le garde des
   * onglets (stockage.js) refuse d'effacer une donnée quand la révision n'est plus là : il croit qu'un autre onglet a écrit.
   * @param {string[]} cles  les clés du navigateur
   */
  function entreesAEffacer(cles) {
    const l = (cles || []).filter(estEntreeDeLOutil);
    return l.filter(k => k !== 'ory-revision').concat(l.filter(k => k === 'ory-revision'));
  }

  /**
   * Ce que l'outil garde dans ce navigateur, en une rangée de la vue « Sauvegarde » (PROMPT 45c g) : « Ce que l'outil
   * garde dans ce navigateur : l'unité, les vols chargés et 2 calages. »
   * @param {{horaires?:boolean, vols?:boolean, mois?:number, calages?:number}} o
   */
  function direGarde(o = {}) {
    return 'Ce que l’outil garde dans ce navigateur : ' + ceQuiVit(o) + '.';
  }

  /* ---- les deux vues de la page (PROMPT 45c g) ------------------------------------------------------------------- */

  /** Les vues de « Fichiers », dans l'ordre de la barre : [clé, titre, identifiant de son panneau]. */
  const VUES = [['sauvegarde', 'Sauvegarde', 'fi-sauvegarde'], ['classeurs', 'Classeurs Excel', 'fichiers-classeurs']];
  /** La vue d'un endroit demandé par un lien : « classeurs » ouvre les classeurs ; tout autre, la sauvegarde. */
  const vueDuLieu = lieu => (VUES.some(v => v[0] === lieu) ? lieu : VUES[0][0]);

  /**
   * Montre la vue `k` dans `hote` (le bloc de la page) : son panneau se montre, l'autre se cache ; la barre la presse.
   * @returns {string} la vue montrée
   */
  function montrerVue(hote, k) {
    if (!hote || !hote.querySelector) return null;
    const vue = vueDuLieu(k);
    for (const [cle, , id] of VUES) { const p = hote.querySelector('#' + id); if (p) p.hidden = cle !== vue; }
    for (const b of hote.querySelectorAll('[data-fi-vue]')) b.setAttribute('aria-pressed', String(b.dataset.fiVue === vue));
    hote.dataset.fiMontre = vue;
    return vue;
  }

  /**
   * Pose la barre des vues en tête de `hote`, une fois (la barre de « Liste · Étapes », fiches-aide.js), et montre la
   * sauvegarde. Un clic sur la barre change de vue ; le clavier reste sur son bouton.
   */
  function poserVues(hote, doc) {
    if (!hote || !doc || hote.querySelector('.fi-vues')) return;
    const FA = root.OrlyFichesAide;
    if (!FA || !FA.barre) return;
    const t = doc.createElement('template');
    t.innerHTML = FA.barre(VUES.map(v => [v[0], v[1]]), VUES[0][0], 'data-fi-vue', 'Ce que montre la page');
    const barre = t.content.firstElementChild;
    barre.classList.add('fi-vues');
    hote.insertBefore(barre, hote.firstChild);
    barre.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-fi-vue]'); if (!b) return;
      montrerVue(hote, b.dataset.fiVue); b.focus();
    });
    montrerVue(hote, VUES[0][0]);
  }

  const api = { SENS, CLASSEURS, tableau, poser, maj, verrouiller, direSauvegarde, enMo, ceQuiVit, direPlace, questionRemise, REPONSES_REMISE,
    APRES_SAUVEGARDE, direTelechargee, demanderRemise, estEntreeDeLOutil, entreesAEffacer, direGarde, VUES, vueDuLieu, montrerVue, poserVues };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyFichiers = api;
})(typeof window !== 'undefined' ? window : globalThis);
