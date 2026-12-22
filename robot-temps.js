/* ==========================================================================
 *  L'ONGLET « TEMPS PAR VOL » D'UN SERVICE ROBOT (version 1, évolution 54 e)
 *  ------------------------------------------------------------------------
 *  Dans le moteur, la durée de la ligne d'un robot vaut ses plateaux ÷ son
 *  débit ; les temps par vol du service ne servent qu'au nombre de ses
 *  personnes, entre son minimum et ses postes de travail. L'onglet le dit :
 *  un tableau de cinq colonnes, une rangée par commande du robot (par
 *  commande et par robot, avec le nom de l'équipe, quand le service en a
 *  plusieurs) :
 *    Commande | Plateaux par vol | Débit, plateaux / h | Durée d'un vol |
 *    Temps par vol des personnes, en heures
 *  sous deux titres : « La ligne : combien de temps » (colonnes 2 à 4) et
 *  « Autour : combien de personnes » (colonne 5).
 *  — « Plateaux par vol » et « Durée d'un vol » sont calculés (règle 14, du
 *    texte) : la moyenne des vols de la journée chargée, celle que le calcul
 *    lit, et « — » sans vol (une exception voulue à l'évolution 22 b,
 *    docs/decisions.md) ; ce sont les nombres du récap des temps.
 *  — « Débit » écrit la clé de la fiche du robot (`debits`, par le champ
 *    `recap-debit` que reglages.js écoute) ; vide, le débit du robot, repris,
 *    en italique.
 *  — « Temps par vol des personnes » écrit le barème du service, comme avant
 *    (le champ `heures` de reglages.js, sa clé `data-cle`) : « Une valeur par
 *    classe » et la rangée « Autres compagnies » (une valeur par compagnie et
 *    par classe) restent, pour lui seul. Les champs d'ailleurs restent liés
 *    (règle 3) : la fiche du robot, la fiche d'une commande, le récap.
 *  Les fonctions sans navigateur se testent sous Node
 *  (tests/robot-temps.test.cjs). Aucune donnée de l'unité.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const NODE = typeof module !== 'undefined' && module.exports && typeof window === 'undefined';
  const P = () => (NODE ? require('./moteur/production.js') : root.MoteurProduction);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nombre = x => String(Math.round((+x || 0) * 10) / 10).replace('.', ',');
  const fini = Number.isFinite;

  /** Les mots de l'onglet, les mêmes dans la fiche d'une commande et le récap des temps (évolution 54 e). */
  const MOTS = Object.freeze({
    ligne: 'La ligne : combien de temps',
    autour: 'Autour : combien de personnes',
    commande: 'Commande',
    plateaux: 'Plateaux par vol',
    debit: 'Débit, plateaux / h',
    duree: 'Durée d’un vol',
    temps: 'Temps par vol des personnes, en heures',
    // Les deux moitiés de la phrase : chacune dit, à côté de son champ (le récap des temps, la fiche d'une commande),
    // ce qu'il règle.
    debitDit: 'le débit donne la durée de la ligne',
    tempsDit: 'le temps par vol des personnes donne leur nombre',
    phrase: 'Le débit donne la durée de la ligne ; le temps par vol des personnes donne leur nombre.',
    autres: 'Autres compagnies'
  });

  /** Une durée en minutes, comme ailleurs dans l'outil : « 48 min », « 1 h 12 ». */
  function duree(m) {
    if (!fini(m)) return '—';
    const n = Math.round(m);
    return n < 60 ? n + ' min' : Math.floor(n / 60) + ' h ' + String(n % 60).padStart(2, '0');
  }

  /**
   * Le temps par vol des personnes d'une commande dans le barème du service : la clé que son champ écrit, sa valeur
   * saisie, celle qu'il reprend. Par classe : la valeur de toutes les compagnies (`*` / classe), ou la sienne si elle en a
   * une ; par compagnie et par classe : la sienne, vide, elle reprend celle des « Autres compagnies ».
   * @returns {{cle:string, saisi:number|null, repris:number|null}}
   */
  function tempsDe(ligne, id, parCompagnie) {
    const i = String(id).lastIndexOf('/'), cie = id.slice(0, i), cab = id.slice(i + 1), l = ligne || {};
    const propre = P().cleBareme(cie, cab), commune = P().cleBareme(P().TOUTES, cab);
    const v = k => (fini(+l[k]) && l[k] !== null && l[k] !== '' ? +l[k] : null);
    if (parCompagnie || v(propre) !== null) return { cle: propre, saisi: v(propre), repris: v(commune) };
    return { cle: commune, saisi: v(commune), repris: null };
  }

  const cabineDe = id => String(id).slice(String(id).lastIndexOf('/') + 1);

  /**
   * Les rangées : une par commande de chaque robot du service (par commande et par robot). Elles se rangent par classe,
   * dans l'ordre des cabines, puis par valeur du temps : les commandes qui partagent un même temps par vol des personnes
   * (une valeur par classe) se suivent, et leur champ est un seul champ, sur toutes leurs rangées (règle 3).
   * @param {object} o
   *   robots      les équipes Robot du service ({ id, nom, debit, debits, lots }) ;
   *   classes     les commandes de la journée, comme le calcul les lit ({ id, pax, vols: [] }) ;
   *   bareme      le barème du service ({ clé : minutes par vol }) ;
   *   parCompagnie  vrai : une valeur par compagnie et par classe.
   * @returns {Array<{commande:string, libelle:string, equipe:{id:string, nom:string}, vols:number, plateaux:number|null,
   *   debit:number, debitPropre:number|null, debitRobot:number, duree:number|null, temps:{cle:string, saisi:number|null,
   *   repris:number|null}, groupe:number}>}  `groupe` : le nombre de rangées que le champ du temps couvre, sur la
   *   première rangée de son groupe ; 0 sur les suivantes.
   */
  function rangees(o) {
    const parId = new Map((o.classes || []).map(c => [c.id, c])), brut = [];
    for (const a of o.robots || []) {
      for (const id of [...new Set((a.lots || []).flat())]) {
        const c = parId.get(id), vols = c ? (c.vols || []).length : 0, plateaux = vols ? (+c.pax || 0) / vols : null;
        const propre = a.debits && +a.debits[id] > 0 ? +a.debits[id] : null, debitRobot = +a.debit || 0, debit = propre || debitRobot;
        brut.push({ commande: id, libelle: P().libelleClasse(id), equipe: { id: a.id, nom: a.nom }, vols, plateaux, debit, debitPropre: propre, debitRobot,
          duree: plateaux !== null && debit > 0 ? plateaux / debit * 60 : null, temps: tempsDe(o.bareme, id, o.parCompagnie) });
      }
    }
    const rang = c => { const i = (P().CABINES || []).indexOf(c); return i < 0 ? 99 : i; }, premiere = new Map();
    brut.forEach((l, i) => { if (!premiere.has(l.temps.cle)) premiere.set(l.temps.cle, i); });
    const out = brut.map((l, i) => ({ l, i })).sort((x, y) => rang(cabineDe(x.l.commande)) - rang(cabineDe(y.l.commande))
      || premiere.get(x.l.temps.cle) - premiere.get(y.l.temps.cle) || x.i - y.i).map(x => x.l);
    out.forEach((l, i) => {
      if (i && out[i - 1].temps.cle === l.temps.cle) { l.groupe = 0; return; }
      let n = 1;
      while (i + n < out.length && out[i + n].temps.cle === l.temps.cle) n++;
      l.groupe = n;
    });
    return out;
  }

  /** Les classes des commandes du robot, dans l'ordre des cabines : la rangée « Autres compagnies » de chacune. */
  function classesDe(lignes) {
    const vues = new Set(lignes.map(l => cabineDe(l.commande)));
    return (P().CABINES || []).filter(c => vues.has(c));
  }

  /** Le champ du temps par vol des personnes : il écrit le barème, comme avant (reglages.js, `heures`). */
  function champTemps(service, t, lib, verrou) {
    const h = m => P().versHeures(m);
    return `<input type="number" min="0" step="any" value="${t.saisi !== null ? h(t.saisi) : ''}" placeholder="${t.repris !== null ? esc(P().heuresFr(t.repris)) : 'à saisir'}"
      data-rg-champ="heures" data-service="${esc(service)}" data-cle="${esc(t.cle)}"${t.saisi === null && t.repris === null ? ' class="rg-manque"' : ''}
      aria-label="${esc(MOTS.temps + ' : ' + lib)}"${verrou ? ' disabled' : ''}>`;
  }

  /**
   * Le tableau, en HTML : les deux titres, les cinq colonnes, une rangée par commande et par robot ; le champ du temps
   * couvre les rangées qui le partagent. Par compagnie et par classe, une rangée « Autres compagnies » suit chaque classe,
   * pour le temps seul.
   * @param {ReturnType<typeof rangees>} lignes
   * @param {{service:string, nomService?:string, parCompagnie?:boolean, bareme?:object, verrou?:boolean}} o
   */
  function tableau(lignes, o) {
    const verrou = !!o.verrou, plusieurs = new Set(lignes.map(l => l.equipe.id)).size > 1;
    const rangee = l => {
      const lib = l.libelle + (plusieurs ? ' · ' + l.equipe.nom : '');
      const debit = `<input type="number" min="1" step="10" value="${l.debitPropre !== null ? l.debitPropre : ''}" placeholder="${esc(nombre(l.debitRobot))}"
        data-rg-champ="recap-debit" data-atelier="${esc(l.equipe.id)}" data-classe="${esc(l.commande)}"
        aria-label="${esc(MOTS.debit + ' : ' + lib)}" title="Vide : le débit du robot (${esc(nombre(l.debitRobot))})"${verrou ? ' disabled' : ''}>`;
      const partage = lignes.filter(m => m.temps.cle === l.temps.cle).map(m => m.libelle + (plusieurs ? ' · ' + m.equipe.nom : ''));
      const temps = l.groupe ? `<td class="rt-champ rt-autour" data-rt="temps"${l.groupe > 1 ? ` rowspan="${l.groupe}"` : ''}>${
        champTemps(o.service, l.temps, [...new Set(partage)].join(', '), verrou)}</td>` : '';
      return `<tr data-rt-commande="${esc(l.commande)}" data-rt-equipe="${esc(l.equipe.id)}"><th scope="row">${esc(l.libelle)}${
        plusieurs ? ` <small class="rt-equipe">${esc(l.equipe.nom)}</small>` : ''}</th>
        <td class="num rt-calcule" data-rt="plateaux">${l.plateaux !== null ? esc(nombre(l.plateaux)) : '—'}</td>
        <td class="rt-champ" data-rt="debit">${debit}</td>
        <td class="num rt-calcule" data-rt="duree">${esc(duree(l.duree))}</td>${temps}</tr>`;
    };
    const autres = cab => {
      const cle = P().cleBareme(P().TOUTES, cab), v = (o.bareme || {})[cle], nom = (P().NOM_CABINE || {})[cab] || cab;
      const t = { cle, saisi: fini(+v) && v !== null && v !== '' ? +v : null, repris: null };
      return `<tr class="rg-autres" data-rt-autres="${esc(cab)}"><th scope="row" title="Valeur de toute compagnie qui n’a pas la sienne">${esc(MOTS.autres)} · ${esc(nom)}</th>
        <td colspan="3"></td><td class="rt-champ rt-autour" data-rt="temps">${champTemps(o.service, t, MOTS.autres + ' · ' + nom, verrou)}</td></tr>`;
    };
    const corps = o.parCompagnie
      ? classesDe(lignes).map(cab => lignes.filter(l => cabineDe(l.commande) === cab).map(rangee).join('') + autres(cab)).join('')
      : lignes.map(rangee).join('');
    return `<div class="table-scroll"><table class="svc-table rt-table" data-clavier>
      <caption class="sr-only">${esc('Les commandes de ses robots' + (o.nomService ? ', ' + o.nomService : ''))}</caption>
      <thead><tr class="rt-groupes"><td></td><th scope="colgroup" colspan="3" class="rt-g-ligne">${esc(MOTS.ligne)}</th><th scope="colgroup" class="rt-g-autour">${esc(MOTS.autour)}</th></tr>
        <tr><th scope="col">${esc(MOTS.commande)}</th><th scope="col" class="num">${esc(MOTS.plateaux)}</th><th scope="col">${esc(MOTS.debit)}</th>
          <th scope="col" class="num">${esc(MOTS.duree)}</th><th scope="col" class="rt-autour">${esc(MOTS.temps)}</th></tr></thead>
      <tbody>${corps || '<tr><td colspan="5" class="mini-note">Aucune commande dans ses robots.</td></tr>'}</tbody></table></div>`;
  }

  /**
   * Sous le tableau, par robot : « Débit vide : celui du robot (300). Personnes : de 3 à 5, réglé dans la fiche du robot → ».
   * Des personnes calculées : de son minimum à ses postes de travail ; un effectif constant : son nombre (le temps par
   * vol des personnes ne joue alors pas).
   * @param {Array<{id:string, nom:string, debit:number, personnes:number, personnesMin?:number, personnesMax?:number}>} robots
   * @param {(id:string) => boolean} calcule  l'effectif du robot se calcule-t-il (d'après les temps par vol) ?
   */
  function notes(robots, calcule) {
    const plusieurs = robots.length > 1;
    return robots.map(a => {
      const min = a.personnesMin === undefined ? 1 : +a.personnesMin, max = fini(+a.personnesMax) && a.personnesMax !== null ? +a.personnesMax : null;
      const pers = calcule && calcule(a.id) ? (max !== null && max > min ? 'de ' + nombre(min) + ' à ' + nombre(max) : max !== null ? nombre(max) : 'au moins ' + nombre(min))
        : nombre(a.personnes) + ', constant';
      const debut = plusieurs ? `« ${esc(a.nom)} » : débit vide` : 'Débit vide';
      return `<p class="mini-note rt-note" data-rt-note="${esc(a.id)}">${debut} : celui du robot (${esc(nombre(a.debit))}). Personnes : ${esc(pers)}, `
        + `<button type="button" class="lien-discret" data-se-equipe="${esc(a.id)}">réglé dans la fiche du robot →</button></p>`;
    }).join('');
  }

  /** Le choix « Une valeur par classe » / « Une valeur par compagnie et par classe », pour le temps seul (reglages.js l'écoute). */
  function mode(service, nomService, parCompagnie, verrou) {
    const b = (m, oui, texte) => `<button type="button" class="btn btn-sm" data-rg-action="mode" data-mode="${m}" data-service="${esc(service)}" aria-pressed="${oui}"${verrou ? ' disabled' : ''}>${texte}</button>`;
    return `<div class="rg-mode rt-mode" role="group" aria-label="${esc('Temps par vol des personnes de ' + (nomService || service))}">`
      + b('classe', !parCompagnie, 'Une valeur par classe') + b('compagnie', !!parCompagnie, 'Une valeur par compagnie et par classe') + '</div>';
  }

  /**
   * L'onglet entier : la phrase, le tableau, la note de chaque robot, le choix de saisie du temps.
   * @param {object} o  { service, nomService, robots, classes, bareme, parCompagnie, calcule, verrou }
   */
  function html(o) {
    const lignes = rangees(o);
    // `fa-garde` : la note sous le tableau reste dans l'onglet (la maquette), elle ne part pas derrière le « ? ».
    return `<div class="rt-cadre fa-garde" data-service="${esc(o.service)}"><p class="rt-phrase">${esc(MOTS.phrase)}</p>${
      tableau(lignes, { service: o.service, nomService: o.nomService, parCompagnie: o.parCompagnie, bareme: o.bareme, verrou: o.verrou })}${
      notes(o.robots || [], o.calcule)}${mode(o.service, o.nomService, o.parCompagnie, o.verrou)}</div>`;
  }

  const api = { MOTS, duree, tempsDe, rangees, classesDe, tableau, notes, mode, html };
  if (NODE) module.exports = api;
  else root.OrlyRobotTemps = api;
})(typeof window !== 'undefined' ? window : globalThis);
