/* ==========================================================================
 *  LES QUATRE VUES DE LA PAGE « PÉRIODE » (version 1, évolution 39)
 *  ------------------------------------------------------------------------
 *  Le HTML de chaque vue, d'après ce que lit periode-lecture.js ; les
 *  graphiques qui dépendent de la largeur de leur cadre se peignent après
 *  (periode-graphiques.js, appelé par periode-vue.js). Les nombres restent
 *  en couleur de texte ; la couleur est portée par une marque à côté, et
 *  jamais seule (un mot, une forme). L'accent ne sert qu'à l'action et au
 *  choix.
 *  Fonctions pures, appelées par la page et par les tests.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const PE = () => (enNode ? require('./moteur/periode.js') : root.OrlyPeriode);
  const PL = () => (enNode ? require('./periode-lecture.js') : root.OrlyPeriodeLecture);
  const PG = () => (enNode ? require('./periode-graphiques.js') : root.OrlyPeriodeGraphiques);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fini = x => typeof x === 'number' && Number.isFinite(x);
  /** 1 234,5 : un nombre à la française, `k` décimales au plus (un −0 s'écrit 0). */
  const nombre = (x, k = 1) => (!fini(x) ? '—' : (Math.round(x * 10 ** k) / 10 ** k + 0).toLocaleString('fr-FR', { maximumFractionDigits: k }));
  const pluriel = (n, un, plusieurs) => nombre(n, 0) + ' ' + (Math.abs(n) >= 2 ? plusieurs : un);
  /** « sam. 01/03 ». */
  const jourCourt = d => PL().jourDeSemaine(d) + ' ' + PE().dateCourte(d);
  const heures = min => PG().heures(min);
  const surJours = n => (n ? 'sur ' + pluriel(n, 'jour', 'jours') : 'aucun jour');
  /** Les mots des états d'un jour (le calendrier, sa légende, « Jour par jour ») ; « jamais finies » : évolution 54 (c). */
  const ETATS = { 'sans-souci': 'sans souci', 'heures-sup': 'heures sup', retards: 'retards', 'jamais-finies': 'jamais finies', incomplet: 'incomplet' };
  /** « 1 commande jamais finie », « 3 commandes jamais finies » (évolution 54 c : un mot pour une chose, « jamais finie »). */
  const jamaisFinies = n => pluriel(n, 'commande jamais finie', 'commandes jamais finies');

  /**
   * La bulle d'un jour : le jour et ses valeurs (évolution 39 h). `j` : PL.joursDe(…)[i] ; `calage` : un calage est utilisé,
   * la bulle dit alors aussi le prévu calé et sa fourchette, après les personnes du calcul (RETOUCHE 51.1 a), en ETP
   * comme tout nombre du calage (évolution 44 b).
   */
  function bulleDuJour(j, calage) {
    return jourCourt(j.date) + ' : ' + (fini(j.personnes) ? pluriel(j.personnes, 'personne', 'personnes') : '—')
      + (calage && fini(j.cale) ? ' · d’après les heures réelles ' + j.cale + ' ETP' + (fini(j.p10) ? ' (fourchette ' + j.p10 + ' à ' + j.p90 + ')' : '') : '')
      + ' · heures sup ' + heures(j.heuresSup) + ' · ' + (j.jamais > 0 ? jamaisFinies(j.jamais) + (j.retards > 0 ? ', ' : '') : '')
      + (j.retards > 0 ? pluriel(j.retards, 'commande en retard', 'commandes en retard') : j.jamais > 0 ? '' : 'commandes à l’heure')
      + (fini(j.vols) ? ' · ' + pluriel(j.vols, 'vol', 'vols') : '') + (j.complet ? '' : ' (jour incomplet, hors des totaux)');
  }

  /* ---- « Vue d'ensemble » (évolution 39 c) --------------------------------------------------------------- */

  /** Un chiffre : une marque de sa couleur, son nom, le nombre et son unité, une ligne de contexte, et une ligne de plus. */
  /** Évolution 54 (d) : un total d'heures sup est indicatif ; le mot le suit, dans l'encre secondaire (periode.css). */
  const INDICATIF = '<span class="pv-indicatif">indicatif</span>';
  const chiffre = (code, nom, valeur, unite, contexte, plus = '', indicatif = false) => `<div class="pv-chiffre" data-chiffre="${code}">
      <p class="pv-ch-nom"><span class="pv-marque pv-m-${code}" aria-hidden="true"></span>${esc(nom)}</p>
      <p class="pv-ch-valeur"><b class="pv-ch-nombre">${esc(valeur)}</b> <span class="pv-ch-unite">${esc(unite)}</span>${indicatif ? ' ' + INDICATIF : ''}</p>
      <p class="pv-ch-contexte">${esc(contexte)}</p>${plus}</div>`;
  /** « de 3 à 5 », « chaque jour » : la plage d'une suite de personnes ({ min, max }). */
  const plage = p => (p.min === p.max ? 'chaque jour' : 'de ' + p.min + ' à ' + p.max);
  /**
   * Un calage qui ne couvre qu'une partie des services (RETOUCHE 51.1 a 6) le dit, et la seconde ligne reste sous 12 mots
   * (la règle 8 compte une phrase longue dès 12, évolution 44 b 3) : « calage partiel » ; au survol, le compte et les services qui manquent, trois au plus (évolution 44
   * d) : « Le calage couvre 2 services sur 10 ; aucun de ses groupes ne relie A, B, C et 5 autres. ». `c` :
   * PL.couverture(…) ; rien s'il les couvre tous.
   */
  const partiel = c => (c && c.partiel ? ', calage partiel' : '');
  const surTout = c => (c && c.partiel ? ' title="' + esc('Le calage couvre ' + (c.couverts ? pluriel(c.couverts, 'service', 'services') : 'aucun service') + ' sur ' + nombre(c.total, 0)
    + (c.manquent && c.manquent.length ? ' ; aucun de ses groupes ne relie ' + PL().manquentEnMots(c.manquent) : '') + '.') + '"' : '');
  /**
   * La seconde ligne du premier chiffre, avec un calage utilisé (RETOUCHE 51.1 a 2) : « d'après les heures réelles : 3 ETP »,
   * en ETP comme tout nombre du calage (évolution 44 b), et sa couverture si elle est partielle ; sa marque est celle du
   * prévu calé. Sans plage : la fourchette du calage ne se lit que dans la bulle d'un jour, « (fourchette 3 à 5) »
   * (évolution 46 b).
   */
  const ligneDuCale = (k, c) => `<p class="pv-ch-cale"${surTout(c)}><span class="pv-marque pv-m-cale" aria-hidden="true"></span>d’après les heures réelles : <b>${nombre(k.moyenne, 0)}</b> ETP${esc(partiel(c))}</p>`;

  /**
   * Le quatrième chiffre, quand la période a des commandes jamais finies (évolution 54 c) : il dit les deux — « Commandes »,
   * « 5 en retard », et une seconde ligne, « 3 jamais finies, sur 2 jours », avec sa marque. Sans elles, celui d'avant :
   * « Commandes en retard », « 5 commandes ».
   */
  function chiffreDesCommandes(ch) {
    const r = ch.retards, j = ch.jamais;
    if (!j || !(j.total > 0)) return chiffre('retards', 'Commandes en retard', nombre(r.total, 0), r.total >= 2 ? 'commandes' : 'commande', surJours(r.jours));
    return chiffre('retards', 'Commandes', nombre(r.total, 0), 'en retard', surJours(r.jours),
      `<p class="pv-ch-jamais"><span class="pv-marque pv-m-jamais-finies" aria-hidden="true"></span><b>${nombre(j.total, 0)}</b> ${j.total >= 2 ? 'jamais finies' : 'jamais finie'}, ${surJours(j.jours)}</p>`);
  }
  /**
   * Les quatre chiffres (évolution 39 c 1) : « Personnes par jour », « Jour le plus chargé », « Heures sup », « Commandes en
   * retard » (et jamais finies, évolution 54 c) ; tous du calcul, avec ou sans calage. Avec un calage utilisé, le premier a
   * une seconde ligne, le prévu calé (RETOUCHE 51.1 a). `o` : { calage, couverture }.
   */
  function chiffres(ch, o = {}) {
    const p = ch.personnes, pic = ch.pic;
    return `<div class="pv-chiffres">${[
      chiffre('personnes', 'Personnes par jour', nombre(p.moyenne, 0), 'personnes', p.min === null ? 'aucun jour complet' : p.min === p.max ? 'chaque jour' : plage(p) + ' selon le jour',
        o.calage && ch.cale ? ligneDuCale(ch.cale, o.couverture) : ''),
      chiffre('pic', 'Jour le plus chargé', pic ? nombre(pic.personnes, 0) : '—', 'personnes', pic ? jourCourt(pic.date) + (fini(pic.vols) ? ', ' + pluriel(pic.vols, 'vol', 'vols') : '') : 'aucun jour complet'),
      chiffre('heures-sup', 'Heures sup', ...PG().enDeux(ch.heuresSup.total), surJours(ch.heuresSup.jours), '', true),
      chiffreDesCommandes(ch)].join('')}</div>`;
  }

  /** La légende de la courbe des personnes, en mots et en formes (elle n'est pas lue : le graphique a son nom). */
  function legendeDesPersonnes(jours, calage) {
    const l = [['ligne', 'personnes de l’unité']];
    if (calage) l.push(['cale', 'd’après les heures réelles (ETP)'], ['fourchette', 'fourchette (8 jours sur 10)']);
    l.push(['moyenne', 'moyenne'], ['pic', 'jour le plus chargé']);
    if (jours.some(j => j.complet && j.retards > 0)) l.push(['retard', 'des retards']);
    if (jours.some(j => j.complet && j.jamais > 0)) l.push(['jamais', 'des commandes jamais finies']);
    if (jours.some(j => !j.complet)) l.push(['incomplet', 'jour incomplet']);
    if (jours.some(j => j.weekEnd)) l.push(['weekend', 'week-end']);
    return `<p class="pvg-legende" aria-hidden="true">${l.map(([k, t]) => `<span class="pvg-l-${k}">${esc(t)}</span>`).join('')}</p>`;
  }

  /** La courbe et les barres, dans un même cadre (un même axe des jours) ; elles se peignent à la largeur du cadre. */
  function blocCourbe(L) {
    return `<section class="pv-bloc pv-bloc-courbe" aria-labelledby="pv-t-courbe">
      <h3 class="pv-titre" id="pv-t-courbe">Personnes de l’unité, jour par jour</h3>${legendeDesPersonnes(L.jours, L.calage)}
      <div class="pvg-cadre" data-graphique="ensemble" tabindex="0" role="group" aria-label="Les personnes et les heures sup, jour par jour : les flèches gauche et droite lisent un jour">
        <div class="pvg-dessin" data-dessin="personnes"></div>
        <p class="pvg-sous-titre" aria-hidden="true"><span class="pv-marque pv-m-heures-sup"></span>Heures sup, jour par jour</p>
        <div class="pvg-dessin" data-dessin="heures-sup"></div>
        <p class="pvg-bulle" role="status" aria-live="polite" hidden></p></div></section>`;
  }

  /**
   * La place d'un jour dans le calendrier : un lien vers sa journée (sa Synthèse), sa teinte dit son état. Le calendrier
   * vient du calcul : le même avec ou sans calage (RETOUCHE 51.1 a 1).
   */
  function placeDuJour(p, max) {
    if (!p) return '<td class="pvm-vide"></td>';
    const j = p.j;
    if (!j) return `<td class="pvm-hors"><span class="pvm-num">${p.numero}</span></td>`;
    const l = fini(j.personnes) && max > 0 ? Math.round(100 * j.personnes / max) : 0;
    return `<td class="pvm-jour" data-etat="${j.etat}"><a href="#" class="pvm-lien" data-pv="journee" data-date="${j.date}" data-bulle="${esc(bulleDuJour(j, false))}"
        aria-label="${esc(bulleDuJour(j, false) + ' — ' + ETATS[j.etat] + ' ; ouvrir sa journée')}"><span class="pvm-haut"><span class="pvm-num">${p.numero}</span>
        <span class="pvm-pers">${fini(j.personnes) ? nombre(j.personnes, 0) : '—'}</span></span><span class="pvm-trait"><span style="width:${l}%"></span></span>
        <span class="pvm-mot">${ETATS[j.etat]}</span></a></td>`;
  }

  /**
   * « Le mois » (évolution 39 c 4) : un calendrier de sept colonnes, du lundi au dimanche ; la dernière rangée donne la
   * moyenne de chaque jour de la semaine ; « ‹ » et « › » changent de mois s'il y en a plusieurs. `L.mois` : les mois,
   * `L.moisIndex` : celui qu'on regarde.
   */
  function blocMois(L) {
    const m = L.mois[L.moisIndex], c = PL().calendrier(L.jours, m), max = Math.max(0, ...L.jours.map(j => j.personnes).filter(fini));
    const plusieurs = L.mois.length > 1;
    const fleches = plusieurs ? `<button type="button" class="btn btn-sm pvm-fleche" data-pv="mois" data-pas="-1" aria-label="Le mois d’avant"${L.moisIndex === 0 ? ' disabled' : ''}>‹</button>
        <span class="pvm-nom" aria-live="polite">${esc(c.nom)}</span>
        <button type="button" class="btn btn-sm pvm-fleche" data-pv="mois" data-pas="1" aria-label="Le mois d’après"${L.moisIndex === L.mois.length - 1 ? ' disabled' : ''}>›</button>`
      : `<span class="pvm-nom">${esc(c.nom)}</span>`;
    return `<section class="pv-bloc pv-mois" aria-labelledby="pv-t-mois">
      <div class="pv-bloc-tete"><h3 class="pv-titre" id="pv-t-mois">Le mois</h3>${fleches}</div>
      <div class="pvm-cadre"><table class="pvm-table" aria-label="${esc(c.nom)}, jour par jour : les personnes et l’état de chaque jour">
        <thead><tr>${PL().SEMAINE.map(s => `<th scope="col">${s}</th>`).join('')}</tr></thead>
        <tbody>${c.semaines.map(s => '<tr>' + s.map(p => placeDuJour(p, max)).join('') + '</tr>').join('')}</tbody>
        <tfoot><tr class="pvm-moyennes">${c.moyennes.map((v, i) => `<td title="La moyenne des ${PL().SEMAINE[i].replace('.', '')} complets du mois"><span class="pvm-moy">moy.</span> ${nombre(v, 0)}</td>`).join('')}</tr></tfoot></table>
        <p class="pvg-bulle" role="status" aria-live="polite" hidden></p></div>
      <p class="pvm-legende">${['sans-souci', 'heures-sup', 'retards', ...(L.jours.some(j => j.etat === 'jamais-finies') ? ['jamais-finies'] : []), 'incomplet']
    .map(k => `<span class="pvm-l" data-etat="${k}">${ETATS[k]}</span>`).join('')}</p></section>`;
  }

  /** Pourquoi regarder ce jour : ses commandes jamais finies, ses retards, ses heures sup, ou il est parmi les plus chargés. */
  const POURQUOI = { 'jamais-finies': 'des commandes jamais finies', retards: 'des retards', 'heures-sup': 'des heures sup', charge: 'parmi les plus chargés' };
  /** « Les jours à regarder » (évolution 39 c 5) : une liste plate ; « Tous les jours → » mène à la vue « Jour par jour ». */
  function blocARegarder(L) {
    const l = L.regarder;
    return `<section class="pv-bloc pv-regarder" aria-labelledby="pv-t-regarder">
      <div class="pv-bloc-tete"><h3 class="pv-titre" id="pv-t-regarder">Les jours à regarder</h3>
        <a href="#" class="lien-discret pv-tous" data-pv="vue" data-vue="jours">Tous les jours →</a></div>
      ${l.length ? `<ul class="pv-liste">${l.map(j => `<li class="pv-rangee" data-pv-regarder="${j.date}" data-raison="${j.raison}">
          <span class="pv-r-tete"><span class="pv-r-jour">${esc(jourCourt(j.date))}</span>
            <span class="pv-r-pourquoi"><span class="pv-marque pv-m-${j.raison === 'charge' ? 'pic' : j.raison}" aria-hidden="true"></span>${POURQUOI[j.raison]}</span></span>
          <span class="pv-r-n"><span class="pv-r-personnes">${pluriel(j.personnes, 'personne', 'personnes')}</span> · <span class="pv-r-heures-sup">heures sup ${heures(j.heuresSup)}</span>
            · <span class="pv-r-retards">${j.jamais > 0 ? jamaisFinies(j.jamais) + (j.retards > 0 ? ', ' : '') : ''}${j.retards > 0 ? pluriel(j.retards, 'commande en retard', 'commandes en retard') : j.jamais > 0 ? '' : 'commandes à l’heure'}</span></span>
          <a href="#" class="lien-discret pv-r-ouvrir" data-pv="journee" data-date="${j.date}">Ouvrir la journée →</a></li>`).join('')}</ul>`
        : '<p class="mini-note">Aucun jour complet.</p>'}</section>`;
  }

  /** La vue d'ensemble : les quatre chiffres, la courbe et les heures sup, puis le mois et les jours à regarder. */
  function vueEnsemble(L) {
    return chiffres(L.chiffres, { calage: L.calage, couverture: L.couverture }) + blocCourbe(L) + `<div class="pv-deux">${blocMois(L)}${blocARegarder(L)}</div>`;
  }

  /* ---- « Par service » (évolution 39 d) ------------------------------------------------------------------ */

  const majuscule = t => t.charAt(0).toUpperCase() + t.slice(1);
  /** Une valeur de la mesure `m` (periode-vue.js, MESURES), « — » sans valeur. */
  const ecrireMesure = (m, x) => (fini(x) ? m.ecrire(x) : '—');
  /** La bulle d'un jour d'une petite courbe : le jour, la valeur de la mesure. */
  const bulleDuService = (m, p) => jourCourt(p.date) + ' : ' + ecrireMesure(m, p.v) + (p.complet ? '' : ' (jour incomplet, hors des totaux)');
  /** Le nom d'une petite courbe, pour un lecteur d'écran : la mesure, du plus bas au plus haut, le jour le plus chargé. */
  function decrireLaPetiteCourbe(nom, m, r) {
    const v = r.serie.filter(p => p.complet && fini(p.v)).map(p => p.v);
    return nom + ', ' + m.nom + ', jour par jour' + (v.length ? ' : de ' + ecrireMesure(m, Math.min(...v)) + ' à ' + ecrireMesure(m, Math.max(...v)) : '')
      + (r.pic ? ' ; le plus haut, ' + jourCourt(r.pic.date) : '') + '. Les flèches gauche et droite lisent un jour.';
  }
  /** Les choix de la vue : la mesure (toutes celles d'avant), le mois si la période en a plusieurs. */
  function choixDesServices(o) {
    const { m, mesures, mois, choisi } = o;
    return `<div class="pv-choix">
      <label class="pv-champ">Mesure <select id="periode-mesure"${m.note ? ` title="${esc(m.note)}"` : ''}>${mesures.map(x => `<option value="${x.id}"${x.id === m.id ? ' selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></label>
      ${mois.length ? `<label class="pv-champ">Mois <select id="pv-mois-service"><option value="">Toute la période</option>${
    mois.map(x => `<option value="${x}"${x === choisi ? ' selected' : ''}>${esc(PL().nomDuMois(x))}</option>`).join('')}</select></label>` : ''}</div>`;
  }
  /** Une rangée : « Unité » (tous les services réunis) ou un service, lien vers sa fiche. */
  function rangeeDuService(r, o) {
    const { m } = o, unite = !r.id, nom = unite ? 'Unité' : r.nom;
    return `<tr data-pv-service="${unite ? '' : esc(r.id)}"${unite ? ' class="pv-unite"' : ''}>
      <th scope="row">${unite ? '<span title="Tous les services réunis">Unité</span>' : `<a href="#" class="pv-lien-service" data-pv="service" data-service="${esc(r.id)}" title="La fiche du service">${esc(nom)}</a>`}</th>
      <td class="pv-mini-td"><div class="pvg-cadre pv-mini" data-service="${unite ? '' : esc(r.id)}" data-bulle-libre tabindex="0" role="group" aria-label="${esc(decrireLaPetiteCourbe(nom, m, r))}">${
    PG().petiteCourbe(r.serie, r.pic ? r.pic.date : null)}<p class="pvg-bulle" role="status" aria-live="polite" hidden></p></div></td>
      <td class="pv-n" data-col="moyenne">${ecrireMesure(m, r.moyenne)}</td>${m.personnes ? '' : `<td class="pv-n" data-col="total">${ecrireMesure(m, r.total)}</td>`}
      <td class="pv-n" data-col="pic">${r.pic ? `${ecrireMesure(m, r.pic.v)} <span class="pv-quand"><span class="pv-marque pv-m-pic" aria-hidden="true"></span>${jourCourt(r.pic.date)}</span>` : '—'}</td>
      <td class="pv-n" data-col="heures-sup">${fini(r.heuresSup) ? heures(r.heuresSup) : '—'}</td>
      <td class="pv-n" data-col="retards">${fini(r.retards) ? nombre(r.retards, 0) : '—'}${r.jamais ? ` <span class="pv-quand"><span class="pv-marque pv-m-jamais-finies" aria-hidden="true"></span>${r.jamais >= 2 ? nombre(r.jamais, 0) + ' jamais finies' : '1 jamais finie'}</span>` : ''}</td></tr>`;
  }
  /**
   * La vue « Par service » (évolution 39 d) : les choix (la mesure, le mois), puis un tableau, la rangée « Unité » d'abord,
   * puis une par service dans l'ordre des chemins : le service ; sa petite courbe, jour par jour, le jour le plus chargé
   * marqué ; sa moyenne par jour ; son total (une mesure qui n'est pas en personnes : comme les lignes « Total » d'avant) ;
   * son jour le plus chargé ; ses heures sup et ses commandes en retard, sur le mois choisi ou la période.
   * `o` : { ps: PL.parService(…), m, mesures, mois (les mois au choix), choisi (null : la période) }
   */
  function vueServices(o) {
    const { ps, m, choisi } = o;
    const lequel = choisi ? majuscule(PL().nomDuMois(choisi)) : 'La période';
    return `${choixDesServices(o)}
      <div class="pv-services-cadre"><table class="svc-table pv-services" data-mesure="${m.id}">
        <caption>${esc(lequel)} : ${pluriel(ps.complets, 'jour complet', 'jours complets')} ; les jours incomplets, hors des totaux.</caption>
        <thead><tr><th scope="col">Service</th><th scope="col">Jour par jour</th><th scope="col" class="pv-n">Moyenne par jour</th>${m.personnes ? '' : '<th scope="col" class="pv-n">Total</th>'}
          <th scope="col" class="pv-n">Jour le plus chargé</th><th scope="col" class="pv-n">Heures sup <span class="pv-indicatif">indicatif</span></th><th scope="col" class="pv-n">Commandes en retard</th></tr></thead>
        <tbody>${[ps.unite, ...ps.services].map(r => rangeeDuService(r, o)).join('')}</tbody></table></div>`;
  }
  /* ---- « Jour par jour » (évolution 39 e) --------------------------------------------------------------- */

  /** La cellule « Commandes » : « à l'heure », ou « N en retard », chacun avec sa marque ; d'abord « N jamais finies », avec
   *  la sienne, quand le jour en a (évolution 54 c) : les retards suivent, sur la même ligne, ou dessous quand le détail
   *  du jour est ouvert à côté (le tableau se resserre). */
  const enRetard = n => (n > 0 ? `<span class="pv-marque pv-m-retards" aria-hidden="true"></span>${nombre(n, 0)} en retard`
    : '<span class="pv-marque pv-m-a-l-heure" aria-hidden="true"></span>à l’heure');
  const commandes = (n, jamais = 0) => (jamais > 0
    ? `<span class="pv-marque pv-m-jamais-finies" aria-hidden="true"></span>${nombre(jamais, 0)} ${jamais >= 2 ? 'jamais finies' : 'jamais finie'}${
      n > 0 ? '<span class="pv-c-plus"><span class="pv-c-sep"> · </span>' + enRetard(n) + '</span>' : ''}`
    : enRetard(n));
  /** La marque des personnes d'un jour : au-dessus ou en dessous de la moyenne (une forme, un nom). */
  const MARQUES = { dessus: 'au-dessus de la moyenne', dessous: 'en dessous de la moyenne' };
  const marque = m => (m ? ` <span class="pv-marque pv-m-${m}" role="img" aria-label="${MARQUES[m]}" title="${MARQUES[m]}"></span>` : '');
  /** Le prévu calé d'un jour et sa fourchette, dans la même case (RETOUCHE 51.1 a 3) : « 3 (3 à 5) » ; l'en-tête de la
   *  colonne dit l'unité, « (ETP) » (évolution 44 b). */
  const caleDuJour = l => (!fini(l.cale) ? '—' : nombre(l.cale, 0) + (fini(l.p10) ? ' <span class="pv-fourchette">(' + l.p10 + ' à ' + l.p90 + ')</span>' : ''));
  /** Une rangée : un clic ou Entrée ouvre le détail du jour à côté ; « Ouvrir → » ouvre sa journée. */
  function rangeeDuJour(l, cale) {
    const titre = l.complet ? 'Le détail du ' + PE().dateLongue(l.date) + ', par équipe et par compagnie' : 'Incomplet : il manque les vols du ' + (l.manque || []).map(PE().dateLongue).join(', ');
    return `<tr data-pv-jour="${l.date}" data-etat="${l.etat}" class="${l.complet ? '' : 'pv-incomplet'}" title="${esc(titre)}" tabindex="0" aria-controls="pv-panneau">
      <th scope="row"><span class="pv-jour-nom">${jourCourt(l.date)}</span>${l.complet ? '' : ' <span class="pv-badge">incomplet</span>'}</th>
      <td class="pv-n" data-col="vols">${fini(l.vols) ? nombre(l.vols, 0) : '—'}</td>
      <td class="pv-n" data-col="personnes">${fini(l.personnes) ? nombre(l.personnes, 0) : '—'}<span class="pv-place-marque">${marque(l.marque)}</span></td>
      ${cale ? `<td class="pv-n" data-col="heures-reelles">${caleDuJour(l)}</td>` : ''}
      <td class="pv-n" data-col="heures-sup">${l.heuresSup > 0 ? heures(l.heuresSup) : '<span class="pv-zero">0 h</span>'}</td>
      <td data-col="commandes">${commandes(l.retards, l.jamais)}</td>
      <td class="pv-ouvrir"><a href="#" class="lien-discret" data-pv="journee" data-date="${l.date}" aria-label="Ouvrir la journée du ${esc(jourCourt(l.date))}">Ouvrir →</a></td></tr>`;
  }
  /**
   * La vue « Jour par jour » (évolution 39 e) : les choix « Montrer » et « Service » ; un tableau de sept colonnes au
   * plus : Jour, Vols, Personnes (le calcul ; sa marque : au-dessus ou en dessous de la moyenne), « D'après les heures
   * réelles (ETP) » (avec un calage, pour l'unité : le prévu calé et sa fourchette, RETOUCHE 51.1 a 3 ; en ETP, évolution
   * 44 b), Heures sup, Commandes,
   * « Ouvrir → ».
   * `o` : { jp: PL.jourParJour(…), montrer, service, services: [{ id, nom }], calage }
   */
  function vueJours(o) {
    const { jp, montrer, service, services } = o, cale = o.calage && !service;
    const vide = { retards: 'Aucun jour avec des retards.', 'heures-sup': 'Aucun jour avec des heures sup.', tous: 'Aucun jour.' }[montrer];
    const repere = fini(jp.moyenne) ? Math.round(jp.moyenne) : null;
    return `<div class="pv-choix">
      <label class="pv-champ">Montrer <select id="pv-montrer">${PL().MONTRER.map(([k, t]) => `<option value="${k}"${k === montrer ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="pv-champ">Service <select id="pv-service"><option value="">Toute l’unité</option>${services.map(s => `<option value="${esc(s.id)}"${s.id === service ? ' selected' : ''}>${esc(s.nom)}</option>`).join('')}</select></label>
      ${repere === null ? '' : `<p class="pv-legende-jours"><span class="pv-marque pv-m-dessus" aria-hidden="true"></span>au-dessus de la moyenne (${nombre(repere, 0)})
        <span class="pv-marque pv-m-dessous" aria-hidden="true"></span>en dessous${cale ? '<span class="pv-l-fourchette">(… à …) : fourchette, 8 jours sur 10</span>' : ''}</p>`}</div>
      <table class="svc-table pv-jours"${cale ? ' data-cale' : ''}>
        <thead><tr><th scope="col">Jour</th><th scope="col" class="pv-n">Vols</th><th scope="col" class="pv-n">Personnes</th>${cale ? '<th scope="col" class="pv-n pv-th-cale"><span class="pv-marque pv-m-cale" aria-hidden="true"></span>D’après les heures réelles (ETP)</th>' : ''}
          <th scope="col" class="pv-n">Heures sup <span class="pv-indicatif">indicatif</span></th><th scope="col">Commandes</th><th scope="col"><span class="sr-only">Sa journée</span></th></tr></thead>
        <tbody>${jp.lignes.length ? jp.lignes.map(l => rangeeDuJour(l, cale)).join('') : `<tr class="pv-vide"><td colspan="${cale ? 7 : 6}">${esc(vide)}</td></tr>`}</tbody></table>`;
  }

  /* ---- « Avant et après calage » (évolution 39 f) ---------------------------------------------------------- */

  /** Un nombre signé (des ETP, ici) : « +3,2 », « −1,5 », « 0 ». */
  const signe = (x, k = 1) => (!fini(x) ? '—' : (Math.round(x * 10 ** k) === 0 ? '' : x > 0 ? '+' : '−') + nombre(Math.abs(x), k));
  /** Une part en pour cent : « 3,2 % » ; `signer` : « +1,1 % ». */
  const pct = (x, k = 1, signer = false) => (!fini(x) ? '—' : (signer ? signe(x * 100, k) : nombre(x * 100, k)) + ' %');
  /** La valeur d'un critère, en mots ; sa zone admise, en mots (d'après les seuils lus). */
  const valeurDuCritere = c => (!fini(c.valeur) ? 'pas mesuré' : c.code === 'biais' ? pct(c.valeur, 1, true) : c.code === 'bande' ? pct(c.valeur, 0) + ' des jours' : pct(c.valeur));
  const zoneDuCritere = c => (c.code === 'ecart' ? pct(c.zone[1], 0) + ' au plus' : c.code === 'biais' ? 'de ' + pct(c.zone[0], 0, true) + ' à ' + pct(c.zone[1], 0, true)
    : 'de ' + nombre(c.zone[0] * 100, 0) + ' à ' + pct(c.zone[1], 0) + ' des jours');

  /**
   * La bulle d'un jour de la courbe « Avant et après » : le simulé des groupes (« aux temps par vol »), le résultat calé, le
   * réel s'il y en a ; tous en ETP (évolution 44 b).
   */
  function bulleAvantApres(j) {
    return jourCourt(j.date) + ' : aux temps par vol ' + nombre(j.simule, 1) + ' ETP · avec le calage ' + nombre(j.prevu, 1) + ' ETP'
      + (fini(j.p10) ? ' (fourchette ' + nombre(j.p10, 0) + ' à ' + nombre(j.p90, 0) + ')' : '') + (fini(j.reel) ? ' · réel ' + nombre(j.reel, 1) + ' ETP' : '')
      + (j.complet ? '' : ' (jour incomplet, hors des totaux)');
  }
  /**
   * Les trois chiffres, en ETP (évolution 44 b) : le simulé des groupes du calage, « Aux temps par vol » (le mot de la page
   * « Calage » ; « calcul tel quel » ne dit plus que le calcul sans calage) ; avec le calage ; l'écart du calage (en ETP et
   * en part du simulé).
   */
  function chiffresDuCalage(aa, n) {
    return `<div class="pv-chiffres pv-chiffres-3">${[
      chiffre('tel-quel', 'Aux temps par vol', nombre(aa.tel, 1), 'ETP', 'moyenne de ' + pluriel(n, 'jour complet', 'jours complets')),
      chiffre('cale', 'Avec le calage', nombre(aa.cale, 1), 'ETP', 'd’après les heures réelles'),
      chiffre('ecart', 'Écart du calage', signe(aa.ecart), 'ETP', pct(aa.part, 1, true) + ' par rapport aux temps par vol')].join('')}</div>`;
  }
  /**
   * Le verdict d'un critère : sa marque (✓, ✗ : jamais la couleur seule) et ses mots, à la couleur d'état de la liste des
   * calages de la page « Calage » (`.ca-etat`, calage-page.css : « tient » `ok`, « ne tient pas » `non` ; évolution 44 c),
   * la même que dans l'en-tête de la page.
   */
  const verdictDuCritere = t => (t === null ? '—' : `<span class="pv-marque pv-m-${t ? 'tient' : 'tient-pas'}" aria-hidden="true"></span><span class="ca-etat ${t ? 'ok' : 'non'}">${t ? 'tient' : 'ne tient pas'}</span>`);
  /** « Ce calage, jugé sur vos mois passés » : ses trois critères en barres (la zone admise, un repère), « Voir ce calage → ». */
  function blocDuVerdict(d, criteres) {
    const rangee = c => `<li class="pv-rangee pv-critere" data-critere="${c.code}" data-tient="${c.tient === null ? '' : c.tient}">
        <span class="pv-c-nom">${esc(c.nom)}</span>
        <span class="pv-c-barre" role="img" aria-label="${esc(c.nom + ' : ' + valeurDuCritere(c) + ', admis ' + zoneDuCritere(c))}">${PG().barreDuCritere(c)}</span>
        <span class="pv-c-valeur">${esc(valeurDuCritere(c))}</span><span class="pv-c-zone">admis : ${esc(zoneDuCritere(c))}</span>
        <span class="pv-c-verdict">${verdictDuCritere(c.tient)}</span></li>`;
    return `<section class="pv-bloc pv-verdict" aria-labelledby="pv-t-verdict">
      <div class="pv-bloc-tete"><h3 class="pv-titre" id="pv-t-verdict">Ce calage, jugé sur vos mois passés</h3>
        <a href="#" class="lien-discret" data-pv="voir-calage" data-calage="${esc(d.id)}">Voir ce calage →</a></div>
      ${d.aRefaire ? `<p class="pv-refaire"><b class="pj-relancer">À refaire</b> : ${esc(String(d.refaire || '').replace(/^à refaire\s*:?\s*/, '') || 'ce qu’il suppose a changé')}.</p>` : ''}
      ${d.verdict ? `<ul class="pv-liste pv-criteres">${criteres.map(rangee).join('')}</ul>` : '<p class="mini-note">Repris d’avant : pas de verdict.</p>'}</section>`;
  }
  /** La courbe « Avant et après, jour par jour, en ETP » : sa légende, son cadre (elle se peint à la largeur du cadre). */
  function blocAvantApres(aa) {
    const l = [['tel-quel', 'aux temps par vol'], ['cale', 'avec le calage']];
    if (aa.jours.some(j => j.complet && j.prevu > j.simule)) l.push(['ajoute', 'ce que le calage ajoute']);
    if (aa.jours.some(j => j.complet && j.prevu < j.simule)) l.push(['retire', 'ce qu’il retire']);
    if (aa.jours.some(j => fini(j.reel))) l.push(['reel', 'réel des mois passés']);
    return `<section class="pv-bloc" aria-labelledby="pv-t-avant-apres">
      <h3 class="pv-titre" id="pv-t-avant-apres">Avant et après, jour par jour, en ETP</h3>
      <p class="pvg-legende" aria-hidden="true">${l.map(([k, t]) => `<span class="pvg-l-${k}">${esc(t)}</span>`).join('')}</p>
      <div class="pvg-cadre" data-graphique="avant-apres" tabindex="0" role="group" aria-label="Avant et après le calage, jour par jour : les flèches gauche et droite lisent un jour">
        <div class="pvg-dessin" data-dessin="avant-apres"></div><p class="pvg-bulle" role="status" aria-live="polite" hidden></p></div></section>`;
  }
  /**
   * Le tableau des groupes du calage (ceux de « Rôles et services ») : le groupe ; deux points reliés sur une même échelle ;
   * « avant → après » et l'écart, en ETP (évolution 44 b), l'écart avec une marque de son sens ; « Ce que fait le
   * calage », avec les mots de la page « Calage » (« le calcul tel quel » y reste : choix du chef de projet, 2026-12-11).
   */
  function tableauDesGroupes(aa, d) {
    const mots = new Map((d.groupes || []).map(g => [g.nom, g.prevu]));
    const max = Math.max(1, ...aa.groupes.flatMap(g => [g.tel, g.cale]).filter(fini));
    const sens = e => (!fini(e) || Math.round(e * 10) === 0 ? '' : `<span class="pv-marque pv-m-${e > 0 ? 'ajoute' : 'retire'}" aria-hidden="true"></span>`);
    return `<section class="pv-bloc" aria-labelledby="pv-t-groupes"><h3 class="pv-titre" id="pv-t-groupes">Par groupe du calage</h3>
      <table class="svc-table pv-groupes"><thead><tr><th scope="col">Groupe</th><th scope="col">Avant et après</th><th scope="col" class="pv-n">Avant → après (ETP)</th>
        <th scope="col" class="pv-n">Écart (ETP)</th><th scope="col">Ce que fait le calage</th></tr></thead>
      <tbody>${aa.groupes.map(g => `<tr data-pv-groupe="${esc(g.nom)}"><th scope="row">${esc(g.nom)}</th>
        <td class="pv-haltere-td">${PG().haltere(g.tel, g.cale, max)}</td>
        <td class="pv-n" data-col="avant-apres">${nombre(g.tel, 1)} → ${nombre(g.cale, 1)}</td>
        <td class="pv-n" data-col="ecart">${sens(g.ecart)}${signe(g.ecart)}</td>
        <td data-col="fait">${esc(mots.get(g.nom) || 'le calcul tel quel')}</td></tr>`).join('')}</tbody></table></section>`;
  }
  /**
   * La bulle d'un jour de la courbe du calcul et du réel : les personnes du calcul, le réel s'il y en a, en ETP (RETOUCHE
   * 51.1 c ; évolution 44 b).
   */
  function bulleCalculEtReel(j) {
    return jourCourt(j.date) + ' : ' + (fini(j.personnes) ? pluriel(j.personnes, 'personne', 'personnes') : '—') + (fini(j.reel) ? ' · réel ' + nombre(j.reel, 1) + ' ETP' : '')
      + (j.complet ? '' : ' (jour incomplet, hors des totaux)');
  }
  /**
   * Sans calage utilisé, quand des mois passés couvrent la période (RETOUCHE 51.1 c) : la courbe d'avant, le calcul et le
   * réel des mois passés, jour par jour, et sa légende. `cr` : PL.calculEtReel(…).
   */
  function blocCalculEtReel(cr) {
    const l = [['ligne', 'personnes de l’unité']];
    if (cr.some(j => !j.complet && fini(j.personnes))) l.push(['incomplet', 'jour incomplet']);
    l.push(['reel', 'réel des mois passés (ETP)']);
    return `<section class="pv-bloc" aria-labelledby="pv-t-calcul-reel">
      <h3 class="pv-titre" id="pv-t-calcul-reel">Le calcul et le réel des mois passés, jour par jour</h3>
      <p class="pvg-legende" aria-hidden="true">${l.map(([k, t]) => `<span class="pvg-l-${k}">${esc(t)}</span>`).join('')}</p>
      <div class="pvg-cadre" data-graphique="calcul-reel" tabindex="0" role="group" aria-label="Le calcul et le réel des mois passés, jour par jour : les flèches gauche et droite lisent un jour">
        <div class="pvg-dessin" data-dessin="calcul-reel"></div><p class="pvg-bulle" role="status" aria-live="polite" hidden></p></div></section>`;
  }
  /**
   * La vue « Avant et après calage » (évolution 39 f). Avec un calage utilisé : trois chiffres ; son verdict ; la courbe ;
   * le tableau de ses groupes. Sans : une ligne et un lien vers « Calage » ; et quand des mois passés couvrent la période,
   * la courbe du calcul et du réel des mois passés (RETOUCHE 51.1 c).
   * `o` : { aa: PL.avantApres(…) ou null, detail: { id, nom, aRefaire, refaire, verdict, groupes } ou null, criteres, complets,
   *   reel: PL.calculEtReel(…) ou null }
   */
  function vueCalage(o) {
    const { aa, detail: d } = o;
    if (!d || !aa) return `<p class="pv-aucun" data-pv-aucun>${d ? 'Le calage utilisé ne prévoit rien pour ces jours.' : 'Aucun calage utilisé.'}
      <a href="#" class="lien-discret" data-pv="calage">${d ? 'Voir ce calage →' : 'Calage →'}</a></p>${!d && o.reel ? blocCalculEtReel(o.reel) : ''}`;
    return chiffresDuCalage(aa, o.complets) + blocDuVerdict(d, o.criteres) + blocAvantApres(aa) + tableauDesGroupes(aa, d);
  }

  const api = { ETATS, POURQUOI, nombre, pluriel, jourCourt, bulleDuJour, chiffres, legendeDesPersonnes, blocCourbe, placeDuJour, blocMois, blocARegarder, vueEnsemble,
    ecrireMesure, bulleDuService, decrireLaPetiteCourbe, vueServices, vueJours, signe, pct, valeurDuCritere, zoneDuCritere, bulleAvantApres, bulleCalculEtReel,
    blocCalculEtReel, vueCalage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyPeriodeVues = api;
})(typeof window !== 'undefined' ? window : globalThis);
