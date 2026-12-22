/* « Commandes » : le récap des temps (version 1, évolution 28 e).
 *
 * « Commandes » a deux vues, « Liste » et « Récap des temps ». Le récap est le tableau de tous les temps par vol qui
 * existait (correction 23 g, dans « Services et équipes ») : le même panneau (reglages.js), les mêmes champs
 * (`data-rg-champ="recap"`, `"recap-cie"`, `"recap-debit"`), que reglages.js écoute comme avant. Seul son dessin change :
 *   - une rangée par commande de la liste, dans l'ordre de la liste, avec ou sans vol le jour affiché ;
 *   - une colonne par service : le temps par vol, en heures (le champ) ; un service par compagnie (l'armement) a un
 *     seul champ par compagnie, sur ses rangées ; un robot, son débit ; une valeur fixée dans une équipe se lit ;
 *   - puis « Total par vol », « Vols » (« aucun vol ») et « Sur la journée » ; une ligne de total par service.
 * Les valeurs sont celles du calcul du tableau (`OrlyEchanges.recapManMinutes`), le même que la fiche d'une commande.
 *
 * `rangees` et `html` sont purs (testés en Node) ; `installer` donne ce dessin au panneau de reglages.js.
 */
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports && typeof window === 'undefined';
  const P = () => (NODE ? require('./moteur/production.js') : root.MoteurProduction);
  // Les mots d'un robot (évolution 54 e) : ceux de l'onglet « Temps par vol » de son service (robot-temps.js).
  const MR = () => ((NODE ? require('./robot-temps.js') : root.OrlyRobotTemps) || {}).MOTS || {};

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nomCabine = c => ((P().NOM_CABINE || {})[c] || c);
  /** Des minutes de travail en heures : par vol au millième, sur la journée au centième (comme le tableau d'avant). */
  const hv = m => P().heuresFr(m);
  const hj = m => P().heuresFr(m, 2);
  const travail = m => P().heuresFr(m, m >= 600 ? 1 : 2) + ' h';

  /**
   * Les rangées du récap, dans l'ordre de la liste : `ordre`, les commandes de la liste ; sans liste, celles du récap,
   * rangées par compagnie. Une commande filtrée (« Chercher ») n'a pas de rangée.
   * @returns {{cie:string, lignes:object[]}[]} les rangées, par compagnie
   */
  function rangees(r, ordre, filtre) {
    const par = new Map(r.lignes.map(l => [l.classe.id, l]));
    const ids = (ordre && ordre.length ? ordre.filter(id => par.has(id)) : r.lignes.map(l => l.classe.id)
      .sort((a, b) => P().libelleClasse(a).localeCompare(P().libelleClasse(b))));
    const f = String(filtre || '').toUpperCase();
    const groupes = [];
    for (const id of ids) {
      const l = par.get(id);
      if (f && !l.classe.id.includes(f)) continue;
      const g = groupes.find(x => x.cie === l.classe.cie);
      if (g) g.lignes.push(l); else groupes.push({ cie: l.classe.cie, lignes: [l] });
    }
    return groupes;
  }

  /** La cellule d'un service, sur la rangée d'une commande. `cie` : la ligne de sa compagnie ; `premiere`, `n` : sa
   *  première rangée et leur nombre (le champ d'un service par compagnie les couvre toutes). */
  function cellule(l, sv, o) {
    const c = l.cellules[sv.id], lib = P().libelleClasse(l.classe.id) + ' · ' + sv.nom, verrou = o.verrou ? ' disabled' : '';
    if (!c || c.source === 'hors') return `<td class="rgr hors g" title="${esc(P().libelleClasse(l.classe.id))} ne passe pas par ${esc(sv.nom)}"></td>`;
    if (c.source === 'compagnie') {
      if (!o.premiere) return '';
      const k = ((o.cie || {}).cellules || {})[sv.id];
      const span = o.n > 1 ? ` rowspan="${o.n}"` : '', cie = l.classe.cie, libCie = cie + ' · ' + sv.nom;
      if (!k || k.source === 'hors') return `<td class="rgr hors g"${span}></td>`;
      return `<td class="rgr ${k.source} g co-recap-cie"${span}><input type="number" min="0" step="any" value="${k.source === 'propre' ? P().versHeures(k.parVol) : ''}"
        placeholder="${k.commun != null ? hv(k.commun) : 'à saisir'}" data-rg-champ="recap-cie" data-service="${esc(sv.id)}" data-cie="${esc(cie)}"
        aria-label="Temps par vol, en heures : ${esc(libCie)}" title="${esc(libCie)} — pour toute la compagnie ; vide : la valeur de toutes les compagnies"${verrou}></td>`;
    }
    if (c.source === 'constant') return `<td class="rgr constant g" title="« ${esc(c.equipe ? c.equipe.nom : '')} » ne dépend pas des vols : pas de temps par vol">constant</td>`;
    if (c.source === 'robot') {
      return `<td class="rgr robot g${c.debitPropre ? ' propre' : ''}"><input type="number" min="1" step="10" value="${c.debitPropre ? c.debit : ''}" placeholder="${esc(c.debitRobot)}"
        data-rg-champ="recap-debit" data-atelier="${esc(c.equipe.id)}" data-classe="${esc(l.classe.id)}"
        aria-label="${esc((MR().debit || 'Débit, plateaux / h') + ' : ' + lib)}" title="${esc(lib)} — ${esc(MR().debitDit || 'le débit donne la durée de la ligne')} ; vide : le débit du robot (${esc(c.debitRobot)} pl/h)"${verrou}> <small>pl/h</small></td>`;
    }
    // Une valeur fixée dans une équipe : elle se lit ici, elle se change dans sa fiche.
    if (c.source === 'case') return `<td class="rgr ${c.source} g" title="Fixée dans l’équipe « ${esc(c.atelier)} » : elle se change dans sa fiche">${hv(c.parVol)}</td>`;
    // Saisi, repris (règle 14) : sa valeur, dans le champ ; celle de toutes les compagnies de sa classe, reprise, en
    // italique gris — le champ vide la suit, comme avant.
    // Un robot dont l'effectif se calcule (évolution 54 e) : ses temps par vol donnent ses personnes, pas sa durée.
    const propre = c.source === 'propre', robot = !!(c.equipe && c.equipe.type === 'robot');
    return `<td class="rgr ${c.source} g"><input type="number" min="0" step="any" value="${propre && c.parVol != null ? P().versHeures(c.parVol) : ''}"
      placeholder="${c.source === 'commun' ? hv(c.parVol) : c.source === 'manque' ? 'à saisir' : ''}" data-rg-champ="recap" data-service="${esc(sv.id)}" data-classe="${esc(l.classe.id)}"
      aria-label="${robot ? esc((MR().temps || 'Temps par vol des personnes, en heures') + ' : ' + lib) : 'Temps par vol, en heures : ' + esc(lib)}" title="${esc(lib)} — ${
        robot ? esc(MR().tempsDit || 'le temps par vol des personnes donne leur nombre') + ' ; ' : ''}${propre ? 'sa valeur' : c.source === 'commun' ? 'la valeur de toutes les compagnies ; vide, elle la suit' : 'à renseigner'}"${verrou}></td>`;
  }

  /**
   * Le récap, en HTML (le contenu de `#rg-recap`).
   * @param {object} r  le récap des temps (`recapManMinutes`), sur les commandes de la liste
   * @param {{ordre?:string[], filtre?:string, choisie?:string, verrou?:boolean, icone?:function}} o
   *   ordre : les commandes de la liste ; choisie : la commande venue de sa fiche (« Comparer ») ; icone(sv) : son pictogramme
   */
  function html(r, o = {}) {
    if (!r || !r.colonnes.length || !r.lignes.length) return '<p class="mini-note">Rien à montrer : décrivez les chemins des commandes.</p>';
    const groupes = rangees(r, o.ordre, o.filtre), cols = r.colonnes, icone = o.icone || (() => '');
    const parCie = new Map((r.lignesCie || []).map(l => [l.compagnie, l]));
    const rangee = (l, i, n) => {
      const choisie = l.classe.id === o.choisie;
      const cellules = cols.map(sv => cellule(l, sv, { ...o, cie: parCie.get(l.classe.cie), premiere: i === 0, n })).join('');
      return `<tr data-co-recap="${esc(l.classe.id)}"${choisie ? ' class="choisie" aria-current="true"' : ''}><th scope="row"><span class="co-nom">${esc(l.classe.cie)}</span> <span class="co-classe">${esc(nomCabine(l.classe.cabine))}</span></th>
        ${cellules}<td class="rg-recap-total g">${hv(l.parVol)}</td><td class="rg-recap-vols${l.vols ? '' : ' aucun'}">${l.vols ? l.vols : 'aucun vol'}</td><td class="rg-recap-total">${hj(l.jour)}</td></tr>`;
    };
    const corps = groupes.map(g => `<tbody class="co-recap-groupe" data-co-compagnie="${esc(g.cie)}">${g.lignes.map((l, i) => rangee(l, i, g.lignes.length)).join('')}</tbody>`).join('');
    const manque = r.lignes.concat(r.lignesCie || []).reduce((n, l) => n + Object.values(l.cellules).filter(c => c.source === 'manque').length, 0);
    return `${manque ? `<p class="rg-recap-resume"><b class="rg-manque-txt">${manque} ${manque > 1 ? 'valeurs' : 'valeur'} à renseigner</b></p>` : ''}
      <div class="rg-recap-scroll"><table class="rg-recap-table co-recap-table" data-clavier><caption class="sr-only">Le temps par vol de chaque commande, service par service, en heures</caption>
      <thead><tr><th scope="col">Commande</th>${cols.map(sv => `<th scope="col" class="g"><span class="rg-recap-svc">${icone(sv)}${esc(sv.nom)}</span></th>`).join('')}
        <th scope="col" class="g">Total par vol</th><th scope="col">Vols</th><th scope="col">Sur la journée</th></tr></thead>
      ${corps || `<tbody><tr><td colspan="${cols.length + 4}" class="mini-note">Aucune commande ne correspond à « ${esc(o.filtre)} ».</td></tr></tbody>`}
      <tfoot><tr><th scope="row">Total sur la journée</th>${cols.map(sv => `<td class="g">${sv.robot && !r.totaux.jour[sv.id] ? '' : travail(r.totaux.jour[sv.id] || 0)}</td>`).join('')}<td class="g"></td><td></td><td class="rg-recap-total">${travail(r.totaux.jourTotal || 0)}</td></tr></tfoot>
      </table></div>`;
  }

  /**
   * Donne ce dessin au panneau de reglages.js (`rg`, l'instance de la page) : `rg.rendreRecap` dessine le récap des
   * commandes de la liste. `a` : recap() (le récap des temps), ordre() (les commandes de la liste), choisie(),
   * verrou(), icone(sv).
   */
  function installer(rg, a) {
    if (!rg || rg._coRecap) return;
    rg._coRecap = true;
    rg.rendreRecap = function () {
      const d = root.document, box = d.getElementById('rg-recap'); if (!box) return;
      const r = a.recap(), o = { ordre: a.ordre(), filtre: this.recapFiltre || '', choisie: a.choisie(), verrou: !!a.verrou(), icone: a.icone };
      // Redessiner le tableau arrache le champ qu'on quitte : seulement s'il a changé (comme avant).
      const signature = JSON.stringify([o.ordre, o.filtre, o.choisie, o.verrou, r && r.colonnes.map(c => [c.id, c.nom]),
        r && r.lignes.map(l => [l.classe.id, l.vols, l.cellules]), r && (r.lignesCie || []).map(l => [l.compagnie, l.cellules])]);
      if (box._signature === signature) return;
      box._signature = signature;
      box.innerHTML = html(r, o);
    };
  }

  const api = { rangees, html, installer };
  if (NODE) module.exports = api;
  else root.OrlyCommandesRecap = api;
})(typeof window !== 'undefined' ? window : globalThis);
