/* ==========================================================================
 *  LE CALAGE, CE QUE LA PAGE « CALAGE » OUVRE (version 1, évolution 32,
 *  seconde moitié ; avant : « Réel et calage », dans la page Période,
 *  banc d'essai, évolution 11 — docs/BANC_ESSAI.md § 10)
 *  ------------------------------------------------------------------------
 *  Le détail d'un groupe de rôles d'un calage gardé (`DetailGroupe`) et
 *  « Rôles et services » (`RolesEtServices`) : calage-page.js les ouvre dans
 *  son panneau. `rendreJour` : le prévu du calage utilisé dans la Synthèse
 *  d'une journée. Le calcul est celui de l'outil (moteur/reel.js,
 *  moteur/calage-periode.js) ; le classeur aussi (echanges-calage.js).
 *
 *  Le panneau « Réel et calage » de la page Période n'est plus : ce qu'il
 *  faisait va dans la page « Calage » (le rapport du PROMPT 50b le dit, chose
 *  par chose). Les heures réelles se gardent maintenant, mois par mois
 *  (mois-appris.js) ; « ory-calage-v1 » garde les rôles et services, les
 *  décisions et les facteurs appliqués.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const R = () => root.OrlyReel, T = () => root.OrlyTableur, C = () => root.OrlyCalagePeriode, N = () => root.OrlyCalageNuage;
  const PE = () => root.OrlyPeriode, PL = () => root.OrlyPlanning, CT = () => root.OrlyCalageTravail;
  // Évolution 19 (a) : ce que le calage du moteur dit (une formule, un statut, une raison) s'affiche avec les mots de la page.
  const esc = s => String(s == null ? '' : root.OrlyMotsMoteur.dire(s)).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // « + 0 » : un −0 (un biais négatif arrondi) s'écrit 0.
  const nombre = (x, k = 2) => (x == null || !Number.isFinite(x) ? '—' : (Math.round(x * 10 ** k) / 10 ** k + 0).toLocaleString('fr-FR', { maximumFractionDigits: k }));
  const MAX_REEL = 50 * 1024 * 1024;
  const COUVRE = [['services', 'Des services'], ['encadrement', 'L’encadrement d’un service'], ['camion', 'Les chauffeurs camion'], ['vl', 'Les chauffeurs VL'], ['hors', 'Non simulé']];

  /**
   * Dans la Synthèse de la journée : le prévu calé de chaque ligne, sa bande, le total de l'unité (évolution 17 c). Depuis
   * l'évolution 32 (seconde moitié), celui du calage utilisé, que sim.js donne : `x`, son prévu de la journée affichée
   * (moteur/calage-periode.js, `prevuDesJours`), ou null ; `politique`, la sienne. Rien d'autre ne change.
   */
  function rendreJour(box, x, politique) {
    if (!box) return;
    if (!x || !x.lignes.length) { box.innerHTML = ''; return; }
    // Évolution 17 c : par ligne, les ETP au barème, le prévu et sa bande, le statut, et le besoin « au plus » s'il y en a un
    // (à la limite, le prévu est le besoin). Une politique gardée avant n'a pas de statut : les deux colonnes ne s'affichent pas.
    const avecStatut = x.lignes.some(l => l.statut);
    const besoin = (l, v) => (v.besoinAuPlus !== undefined ? 'au plus ' + nombre(v.besoinAuPlus) : l && l.lecture === 'besoin' ? 'le prévu' : '—');
    const ligne = (nom, s, v, l) => `<tr data-cal-jour-ligne="${esc(nom)}"><th scope="row">${esc(nom)}</th><td class="pv-n">${nombre(s)}</td><td class="pv-n">${nombre(v.prevu)}</td>
        <td class="pv-n">${nombre(v.p10)} – ${nombre(v.p90)}</td>${avecStatut ? `<td data-cal-jour-statut>${l && l.statut ? esc(l.nomStatut) + ' <small>' + esc(l.lecture) + '</small>' : '—'}</td>
        <td class="pv-n" data-cal-jour-besoin>${besoin(l, v)}</td>` : ''}</tr>`;
    box.innerHTML = `<section class="bilan-groupe pc-jour" aria-label="Politique d’effectif"><h4>Politique d’effectif (calage du ${esc(((politique || {}).date || '').slice(0, 10))})</h4>
      <table class="svc-table pc-table"><thead><tr><th scope="col">Ligne</th><th scope="col">${avecStatut ? 'Aux temps par vol (ETP)' : 'Simulé (ETP)'}</th><th scope="col">${avecStatut ? 'Prévu (ETP)' : 'Prévu calé'}</th><th scope="col">P10 – P90</th>${
        avecStatut ? '<th scope="col">Statut</th><th scope="col">Besoin (ETP)</th>' : ''}</tr></thead>
      <tbody>${x.lignes.map(l => ligne(l.nom, l.jours[0].simule, l.jours[0], l)).join('')}${ligne('Toute l’unité', x.unite[0].simule, x.unite[0], null)}</tbody></table>
      <p class="mini-note" data-cal-sigma-unite="${esc(x.sigmaUniteSource)}">${esc(C().texteSigmaUnite(x))}</p>
      ${x.lignes.some(l => l.jours[0].sansJour) ? '<p class="mini-note">Une journée sans date : « × a × jour » y prend le facteur moyen, 1.</p>' : ''}</section>`;
  }

  /* ==========================================================================
   *  LE DÉTAIL D'UN GROUPE DE RÔLES (page « Calage », évolution 32, seconde moitié)
   *  Dans le panneau d'un calage gardé, un groupe ouvre son détail, avec un retour : ce que « Réel et calage » montrait
   *  pour une ligne. La comparaison mois par mois, le nuage, « Appliquer au barème » ; puis, chacun à la place du
   *  détail, avec un retour : les jours et cases écartés, les formules essayées, le planning rejoué et le facteur de
   *  travail. « Exporter la comparaison » rend le classeur d'avant. L'apprentissage du calage se refait à la demande,
   *  jour après jour (calage-page.js, `resultatDe`) ; le rejeu aussi, sur les mois du calage.
   * ==========================================================================*/
  const A = () => root.OrlyApprendre, MA = () => root.OrlyMoisAppris, J = () => root.OrlyJournee, W = () => root.OrlyWinrest, CO = () => root.OrlyCompagnies;
  const P = () => root.OrlyCalagePage;
  const plein = (texte, attrs) => `<button type="button" class="btn btn-sm btn-play" data-ca-plein ${attrs}>${texte}</button>`;
  const simple = (texte, attrs) => `<button type="button" class="btn btn-sm" ${attrs}>${texte}</button>`;
  const lien = (texte, attrs) => `<button type="button" class="lien-discret" ${attrs}>${texte}</button>`;
  const nombreFr = (x, k = 2) => (x == null || !Number.isFinite(x) ? '—' : String(Math.round(x * 10 ** k) / 10 ** k + 0).replace('.', ','));
  /** Une case du relevé, pour « Remettre dans le calcul » : son jour et son rôle, en mots (« 7 octobre 2026 · Secteur chaud · Cuisinier »). */
  const cleCase = x => root.OrlyCalagePage.jourEnMots(x.date) + ' · ' + root.OrlyCalagePage.roleEnMots(x.role);
  /** La référence « moteur » du calage se dit « le calcul tel quel » (charte, règle 24 ; retouche 50b.1). */
  const MOTEUR = 'le calcul tel quel';
  const sansMoteur = t => String(t || '').replace(/« moteur »/g, '« ' + MOTEUR + ' »').replace(/\ble moteur\b/g, MOTEUR);

  class DetailGroupe {
    /** `page` : la page « Calage » (calage-page.js) ; le détail lit ses calages, ses réglages, son adaptateur. */
    constructor(page) {
      this.page = page;
      this.parts = new Map();   // groupe → la part laissée de côté dans son nuage
      this.nuage = null;        // les données du nuage dessiné, relues au survol
      // Le planning, le rejeu et le calage du travail (évolution 11 f) : en mémoire, le temps de la page.
      this.planning = null; this.fichierPlanning = null; this.erreurPlanning = null; this.rejeu = null; this.travail = null; this.calcul = null;
    }

    /* ---- ce que le détail lit ----------------------------------------------------------- */

    /** Le panneau ouvert : son calage, son groupe de rôles (sa ligne de correspondance), ou null. */
    ouvert() {
      const pg = this.page, p = pg.panneau;
      if (!p || p.genre !== 'calage' || p.vue !== 'groupe') return null;
      const c = (pg.calages().entree || { calages: [] }).calages.find(x => x.id === p.id);
      const g = c && (c.correspondance.lignes || []).find(l => l.nom === p.groupe);
      return c && g ? { c, g, p } : null;
    }
    services() { return this.page.services().map(s => s.id); }
    /** La période des mois d'un calage, préparée comme l'apprentissage la prépare (moteur/apprendre.js) : à rejouer avec un planning. */
    periodeDesMois(c) {
      const s = this.page.a.sauvegarde(), o = this.page.a.options() || {};
      const mois = A().moisQuiApprennent(this.page.moisDe(c.mois)), regles = W().reglesDeLaSauvegarde(s);
      const pret = CO().preparerSauvegarde(s, mois.flatMap(m => MA().volsDuMois(m, { regles })));
      return { unite: J().uniteDeLaSauvegarde(pret.sauvegarde, o), vols: pret.vols, options: { delaiChargement: J().delaiDe(o), decalage: o.decalage } };
    }
    /** Ce qu'un rejeu suppose : l'apprentissage du calage (ce qu'il suppose maintenant) et le planning. */
    cleDuRejeu(c) { return this.page.cleDuResultat(c) + '|' + (this.planning ? C().empreinte(JSON.stringify(this.planning.jours)) : ''); }

    /* ---- le dessin ------------------------------------------------------------------------ */

    html(c, p) {
      const pg = this.page, g = (c.correspondance.lignes || []).find(l => l.nom === p.groupe);
      if (!g) return pg.tete(p.groupe, ['calage', c.nom]) + '<div class="ca-p-corps"><p>Ce groupe n’est plus dans ce calage.</p></div>';
      if (p.sous === 'rejeu') return this.htmlRejeu(c, g);
      const r = pg.resultatDe(c);
      if (!r) return this.htmlAttente(c, g);
      if (p.sous === 'jours') return this.htmlJours(c, g, r);
      if (p.sous === 'formules') return this.htmlFormules(g, r);
      return this.htmlGroupe(c, g, r);
    }
    /** L'apprentissage du calage se refait : sa progression, « Arrêter » (le retour au calage). */
    htmlAttente(c, g) {
      const pg = this.page, k = pg.calcul && pg.calcul.genre === 'groupe' ? pg.calcul : null;
      return pg.tete(g.nom, ['calage', c.nom]) + `<div class="ca-p-corps" data-cg-zone>
        ${pg.erreurGroupe ? `<p class="ca-refus" role="alert">Détail impossible : ${esc(pg.erreurGroupe)}</p>`
          : `<p>Le détail se calcule, jour après jour.</p>
        <div class="ca-progression"><progress data-ca-progression max="${k ? k.app.total : 1}" value="${k ? k.app.fait : 0}" aria-label="Le détail du groupe"></progress>
          <span data-ca-progression-texte role="status">${k ? k.app.fait + ' jours sur ' + k.app.total : ''}</span></div>`}
        <div class="ca-actions">${simple(pg.erreurGroupe ? 'Retour au calage' : 'Arrêter', 'data-ca-retour="calage" data-ca-arreter')}</div></div>`;
    }

    htmlGroupe(c, g, r) {
      const pg = this.page, nom = g.nom, etat = P().etatDuGroupe(c, nom);
      const ligne = ((c.politique || {}).lignes || []).find(l => l.nom === nom);
      const cmp = (r.comparaison.lignes || []).find(l => l.nom === nom), rap = (r.rapport.lignes || []).find(l => l.nom === nom);
      const ctrl = this.joursEtCases(c, g, r);
      const statut = rap && rap.cale && rap.statut ? `<p class="ca-info" data-cg-statut>${esc(rap.statut.nom)} : ${esc(rap.lecture)}</p>` : '';
      return pg.tete(nom, ['calage', c.nom]) + `<div class="ca-p-corps" data-cg-zone>
        <p class="ca-info"><span class="ca-etat ${etat === 'cale' ? 'ok' : 'info'}">${esc(A().ETATS[etat] || etat)}</span> · effectif prévu : ${esc(P().effectifPrevu(etat, ligne))}</p>
        ${rap && rap.cale ? `<p class="ca-info">Formule retenue : <span data-cg-formule>${esc(rap.retenu.formule)}</span></p>` : ''}${statut}
        ${this.htmlAppliquer(c, g, ligne, r)}
        ${cmp ? this.htmlMois(cmp) : '<p>Aucun jour comparé pour ce groupe.</p>'}
        ${rap && rap.cale && cmp ? this.htmlNuage(nom, cmp, rap) : ''}
        <div class="ca-actions ca-gauche">${lien('Jours et cases écartés (' + ctrl.lignes.length + ')', 'data-cg="jours"')}${lien('Formules essayées', 'data-cg="formules"')}
          ${lien('Rejouer avec un planning', 'data-cg="rejeu"')}${simple('Exporter la comparaison', 'data-cg="exporter" title="La comparaison du calage, en classeur Excel"')}</div></div>`;
    }
    /** La comparaison du groupe, mois par mois, puis tous les mois : les jours, l'écart moyen, le biais, la corrélation, les heures supp. */
    htmlMois(x) {
      const hs = h => (h ? nombreFr(h.reel, 1) + ' · ' + nombreFr(h.simule, 1) : '—'), supp = (x.heuresSupp || []).length;
      const mois = m => { const t = root.OrlyCalagePage.nomDuMois(m); return t.charAt(0).toUpperCase() + t.slice(1); };
      const tout = supp ? x.heuresSupp.reduce((n, h) => ({ reel: n.reel + h.reel, simule: n.simule + h.simule }), { reel: 0, simule: 0 }) : null;
      const rangee = (titre, m, h) => `<tr><th scope="row">${esc(titre)}</th><td class="ca-n">${m.jours}</td><td class="ca-n">${nombreFr(m.mae)}</td><td class="ca-n">${nombreFr(m.biais)}</td>
        <td class="ca-n">${nombreFr(m.correlation)}</td>${supp ? `<td class="ca-n">${hs(h)}</td>` : ''}</tr>`;
      return `<div class="ca-p-liste"><table class="ca-table ca-petite" data-cg-mois><caption>Mois par mois</caption>
        <thead><tr><th scope="col">Mois</th><th scope="col">Jours</th><th scope="col">Écart moyen par jour (ETP)</th><th scope="col">Biais (ETP)</th><th scope="col">Corrélation</th>${supp ? '<th scope="col">Heures supp, réelles · simulées (h)</th>' : ''}</tr></thead>
        <tbody>${x.mois.map(m => rangee(mois(m.mois), m, (x.heuresSupp || []).find(h => h.mois === m.mois))).join('')}${rangee('Tous les mois', x.periode, tout)}</tbody></table></div>`;
    }
    /** Le nuage du groupe (calage-nuage.js) : ses jours appris, la courbe retenue et celle de « × a » ; la part laissée de côté se choisit. */
    htmlNuage(nom, cmp, rap) {
      this.nuage = null;
      if (!N() || !cmp.jours.length) return '';
      const d = N().donnees(cmp.jours, rap.retenu, this.parts.get(nom));
      this.nuage = d;
      const choix = [{ id: N().AUCUNE, nom: 'aucun jour' }].concat(d.parts);
      return `<figure class="pcn ca-nuage" data-cg-nuage>
        <figcaption class="pcn-tete"><span class="pcn-titre">Les jours du calcul</span>
          <label class="pcn-part">Laissé de côté <select data-cg-champ="part">${choix.map(x => `<option value="${esc(x.id)}"${(d.part ? d.part.id : N().AUCUNE) === x.id ? ' selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></label></figcaption>
        ${N().legende(d)}${N().svg(d)}<p class="pcn-bulle" data-cg-bulle role="status"></p></figure>`;
    }

    /**
     * « Appliquer au barème » (évolution 11 d) : seulement pour le calage utilisé, à jour, un groupe « × a » dont les services
     * sont ceux du calage. Le facteur passe aux temps par vol ; la ligne du calage utilisé passe à a = 1 (le prévu ne le compte
     * pas deux fois) ; tous les calages sont alors à refaire (les temps par vol ont changé), et le refaire trouve a ≈ 1.
     */
    refusAppliquer(c, g, m) {
      const pg = this.page;
      if ((pg.calages().entree || {}).utilise !== c.id) return 'seul le calage utilisé s’applique';
      if (pg.refaire(c).aRefaire) return 'le calage est à refaire';
      if (!g.services || !g.services.length) return 'le groupe n’a pas de services simulés';
      const l = pg.reglages().correspondance.lignes.find(x => x.nom === g.nom);
      if (!l || !l.services || [...l.services].sort().join('|') !== [...g.services].sort().join('|')) return 'le groupe ne couvre plus les services du calage';
      return pg.a.verifierTravail ? pg.a.verifierTravail(g.services, m.parametres.a) : null;
    }
    htmlAppliquer(c, g, m, r) {
      const pg = this.page, apps = pg.reglages().applications || [];
      const miennes = apps.map((x, i) => ({ x, i })).filter(({ x }) => x.ligne === g.nom);
      const degradees = apps.flatMap(a => C().lignesDegradees(a, r.comparaison).filter(d => d.nom === g.nom).map(d => ({ ...d, par: a.ligne })));
      const verrou = pg.verrouille() ? ' disabled' : '';
      let out = degradees.map(d => `<p class="ca-refus" role="alert" data-cg-degradee>Écart passé de ${nombreFr(d.avant)} à ${nombreFr(d.apres)} ETP depuis le facteur de ${esc(d.par)}.</p>`).join('');
      out += miennes.map(({ x, i }) => `<p class="ca-info" data-cg-application>Appliqué aux temps par vol : × ${nombreFr(x.a, 3)}${x.source === 'travail' ? ' (facteur de travail)' : ''}.
        ${C().annulable(apps, i) ? simple('Annuler', 'data-cg="annuler-application" data-cg-i="' + i + '"' + verrou) : ''}</p>`).join('');
      if (!m || m.modele !== 'x-a' || m.applique || !g.services) return out;
      const refus = this.refusAppliquer(c, g, m);
      return out + `<div class="ca-actions ca-gauche">${(refus ? simple : plein)('Appliquer aux temps par vol : × ' + nombreFr(m.parametres.a, 3), 'data-cg="appliquer"' + (refus ? ' disabled aria-describedby="cg-refus-appliquer"' : verrou))}
        ${refus ? `<span class="ca-note" id="cg-refus-appliquer">Pas maintenant : ${esc(refus)}.</span>` : ''}</div>`;
    }

    /** Les jours et cases du relevé, pour ce groupe : écartés à l'import, par vous, sans heures ; ce qui se remet, ce qui s'écarte. */
    joursEtCases(c, g, r) {
      const roles = new Set(g.roles), ctrl = r.controle, lignes = [], remettre = [];
      for (const x of ctrl.ecartees.filter(y => roles.has(y.role))) {
        lignes.push({ date: x.date, role: x.role, raison: x.raison });
        if (x.code === 'choix') remettre.push({ valeur: 'case:' + x.cle, texte: cleCase(x) + ', écartée par vous' });
        else if (x.code !== 'incoherente') remettre.push({ valeur: 'reintegrer:' + x.cle, texte: cleCase(x) + ', ' + x.raison });
      }
      for (const x of (ctrl.vides || []).filter(y => roles.has(y.role))) lignes.push({ date: x.date, role: x.role, raison: 'heures vides' });
      for (const d of ctrl.joursEcartes) { lignes.push({ date: d, role: null, raison: 'jour écarté par vous' }); remettre.push({ valeur: 'jour:' + d, texte: root.OrlyCalagePage.jourEnMots(d) + ', jour écarté par vous' }); }
      const cmp = (r.comparaison.lignes || []).find(l => l.nom === g.nom);
      const ecarter = (cmp ? cmp.jours.map(j => ({ valeur: 'jour:' + j.date, texte: root.OrlyCalagePage.jourEnMots(j.date) })) : [])
        .concat(ctrl.signalees.filter(x => x.mois).map(x => ({ valeur: 'mois:' + x.mois, texte: 'les jours de ' + root.OrlyCalagePage.nomDuMois(x.mois) + ' (' + x.raison + ')' })));
      lignes.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      return { lignes, remettre, ecarter, signalees: ctrl.signalees.filter(x => !x.role || roles.has(x.role)) };
    }
    htmlJours(c, g, r) {
      const pg = this.page, x = this.joursEtCases(c, g, r), verrou = pg.verrouille() ? ' disabled' : '', P_ = root.OrlyCalagePage;
      const choix = (champ, l, vide) => `<select data-cg-champ="${champ}" aria-label="${vide}"${verrou}><option value="">${vide}</option>${l.map(o => `<option value="${esc(o.valeur)}">${esc(o.texte)}</option>`).join('')}</select>`;
      return pg.tete('Jours et cases écartés', ['groupe', g.nom]) + `<div class="ca-p-corps" data-cg-zone>
        <p>${esc(g.nom)} : ce qui n’entre pas dans le calcul.</p>
        ${x.signalees.map(s => `<p class="ca-note" data-cg-signal="${esc(s.code)}">${esc(s.raison)}.</p>`).join('')}
        ${x.lignes.length ? `<div class="ca-p-liste"><table class="ca-table ca-petite" data-cg-ecartes><thead><tr><th scope="col">Jour</th><th scope="col">Secteur · rôle</th><th scope="col">Pourquoi</th></tr></thead>
          <tbody>${x.lignes.map(l => `<tr><td>${esc(P_.jourEnMots(l.date))}</td><td>${l.role ? esc(P_.roleEnMots(l.role)) : 'tous'}</td><td>${esc(l.raison)}</td></tr>`).join('')}</tbody></table></div>`
          : '<p>Rien d’écarté pour ce groupe.</p>'}
        ${x.remettre.length ? `<div class="ca-saisie">${choix('remettre', x.remettre, 'Remettre dans le calcul…')}${simple('Remettre', 'data-cg="remettre"' + verrou)}</div>` : ''}
        ${x.ecarter.length ? `<div class="ca-saisie">${choix('ecarter', x.ecarter, 'Écarter un jour…')}${simple('Écarter', 'data-cg="ecarter"' + verrou)}</div>` : ''}</div>`;
    }
    /** Les formules essayées pour le groupe (le rapport du calage) : leur erreur hors échantillon, retenue ou pourquoi pas. */
    htmlFormules(g, r) {
      const pg = this.page, l = (r.rapport.lignes || []).find(x => x.nom === g.nom);
      const corps = !l || !l.cale ? `<p>Aucune formule : ${esc(l ? l.raison : 'pas de calage pour ce groupe')}.</p>` : (() => {
        const modeles = [l.references.moteur, l.references.constante, ...l.candidats];
        const choix = m => sansMoteur(m.modele === l.retenu.modele ? 'retenue' : m.choix && m.choix !== 'retenu' ? m.choix : m.regles ? Object.values(m.regles).filter(x => !x.ok).map(x => x.raison).join(' ; ') || 'acceptée' : 'référence');
        return `<div class="ca-p-liste"><table class="ca-table ca-petite" data-cg-formules><thead><tr><th scope="col">Formule</th><th scope="col">Par semaine (ETP)</th><th scope="col">Par mois (ETP)</th><th scope="col">Choix</th></tr></thead>
          <tbody>${modeles.map(m => `<tr data-cg-modele="${esc(m.modele)}"><th scope="row">${esc(m.modele === 'moteur' ? MOTEUR : m.nom)}<br><small>${esc(m.formule || '')}</small></th><td class="ca-n">${nombreFr(m.erreurs.semaines)}</td>
            <td class="ca-n">${m.erreurs.mois === null ? '—' : nombreFr(m.erreurs.mois)}</td><td>${esc(choix(m))}</td></tr>`).join('')}</tbody></table></div>
          <p class="ca-note">${l.essayes ? l.essayes + ' formules essayées ; ' : ''}l’écart sur des jours laissés hors du calcul.</p>`;
      })();
      return pg.tete('Formules essayées', ['groupe', g.nom]) + `<div class="ca-p-corps" data-cg-zone>${corps}</div>`;
    }

    /** Le planning rejoué (évolution 11 f), sur les mois du calage : le rejeu, le calage du travail, le facteur à appliquer. */
    htmlRejeu(c, g) {
      const pg = this.page, k = this.calcul, p = this.planning, verrou = pg.verrouille() ? ' disabled' : '';
      const fichier = '<input type="file" id="cg-planning" accept=".csv,.txt,.xlsx" hidden aria-label="Le fichier du planning">';
      const erreur = this.erreurPlanning ? `<p class="ca-refus" role="alert">${esc(this.erreurPlanning)}</p>` : '';
      if (!p) return pg.tete('Rejouer avec un planning', ['groupe', g.nom]) + `<div class="ca-p-corps" data-cg-zone>
        <p>Un planning dit qui travaillait, jour par jour.</p><p>Le rejeu compare alors les heures supp au réel.</p>${erreur}
        <div class="ca-actions">${plein('Choisir un planning', 'data-cg="choisir-planning"')}${fichier}${simple('Modèle de planning', 'data-cg="modele-planning" title="Un planning fictif : deux jours, une équipe, une nuit"')}</div></div>`;
      const fr = d => root.OrlyCalagePage.jourEnMots(d);
      const enCours = k ? `<div class="ca-progression"><progress data-cg-progression max="${k.p.total}" value="${k.p.fait}" aria-label="${k.type === 'rejeu' ? 'Le rejeu' : 'Le calage du travail'}"></progress>
          <span data-cg-progression-texte role="status">${k.p.fait} jours sur ${k.p.total}</span>${simple('Arrêter', 'data-cg="arreter"')}</div>` : '';
      const aJour = x => x && x.cle === this.cleDuRejeu(c);
      return pg.tete('Rejouer avec un planning', ['groupe', g.nom]) + `<div class="ca-p-corps" data-cg-zone>
        <p class="ca-fichier"><b>${esc(this.fichierPlanning)}</b> : ${p.lignes} lignes, du ${esc(fr(p.dates[0]))} au ${esc(fr(p.dates[p.dates.length - 1]))}. ${simple('Choisir un autre planning', 'data-cg="choisir-planning"')}${fichier}</p>
        ${erreur}
        <div class="ca-actions ca-gauche">${(this.rejeu ? simple : plein)('Rejouer', 'data-cg="rejouer"' + (k ? ' disabled' : ''))}${simple('Caler le travail', 'data-cg="caler-travail"' + (k ? ' disabled' : ''))}</div>
        ${enCours}${this.rejeu ? this.htmlRejeuGroupe(c, g, aJour(this.rejeu)) : ''}${this.travail ? this.htmlTravail(c, g, aJour(this.travail), verrou) : ''}</div>`;
    }
    htmlRejeuGroupe(c, g, aJour) {
      const r = this.page.resultats.get(c.id), ctrl = r && r.r ? r.r.controle : null;
      let comp = null;
      try { comp = ctrl ? R().comparer(this.rejeu.resultat.bilan, ctrl, c.correspondance, { rejeu: true, services: this.services() }) : null; } catch (e) { comp = null; }
      const l = comp && comp.lignes.find(x => x.nom === g.nom);
      if (!l || !l.rejeu) return `<p data-cg-rejeu>Le rejeu${aJour ? '' : ' (à refaire)'} : rien à comparer pour ce groupe.</p>`;
      const fr = d => root.OrlyCalagePage.jourEnMots(d), h = l.rejeu.heuresSupp;
      return `<p data-cg-rejeu>Le rejeu${aJour ? '' : ' <b class="ca-etat refaire">à refaire</b>'} : heures supp, écart moyen ${nombreFr(h.mae)} h par jour, biais ${nombreFr(h.biais)} h.</p>
        <div class="ca-p-liste"><table class="ca-table ca-petite" data-cg-rejeu-jours><thead><tr><th scope="col">Jour</th><th scope="col">Heures supp simulées</th><th scope="col">Heures supp réelles</th>${l.services ? '<th scope="col">Lots en retard</th>' : ''}</tr></thead>
        <tbody>${l.jours.map(j => `<tr${j.planning ? '' : ' class="ca-gris"'}><th scope="row">${esc(fr(j.date))}${j.planning ? '' : ' <small>sans planning</small>'}</th><td class="ca-n">${nombreFr(j.heuresSuppSimulees)}</td>
          <td class="ca-n">${nombreFr(j.heuresSuppReelles)}</td>${l.services ? `<td class="ca-n">${j.lotsEnRetard}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
    }
    htmlTravail(c, g, aJour, verrou) {
      const l = this.travail.lignes.find(x => x.nom === g.nom);
      if (!l) return '<p data-cg-travail>Le calage du travail : ce groupe n’a pas de services.</p>';
      if (!l.cale) return `<p data-cg-travail>Le calage du travail : ${esc(l.raison)}.</p>`;
      const refus = !aJour ? 'le calage du travail est à refaire' : this.page.a.verifierTravail ? this.page.a.verifierTravail(g.services, l.facteur) : null;
      return `<p data-cg-travail>Le travail${aJour ? '' : ' <b class="ca-etat refaire">à refaire</b>'} : × ${nombreFr(l.facteur, 2)}, ${l.accepte ? 'accepté' : 'refusé'} ; heures supp, ${nombreFr(l.erreurMoteur)} h puis ${nombreFr(l.erreur)} h par jour.</p>
        ${l.accepte && !l.applique ? `<div class="ca-actions ca-gauche">${simple('Appliquer le facteur : × ' + nombreFr(l.facteur, 2), 'data-cg="appliquer-travail"' + (refus ? ' disabled aria-describedby="cg-refus-travail"' : verrou))}
          ${refus ? `<span class="ca-note" id="cg-refus-travail">Pas maintenant : ${esc(refus)}.</span>` : ''}</div>` : ''}${l.applique ? '<p class="ca-info">Appliqué aux temps par vol.</p>' : ''}`;
    }

    /** Après le dessin : le survol du nuage (le jour le plus proche du pointeur, entouré, ses chiffres sous le dessin). */
    apresRendu(box) {
      const dessin = box.querySelector('[data-cg-nuage] .pcn-svg'); if (!dessin) return;
      const bouger = e => {
        const d = this.nuage, figure = dessin.closest('[data-cg-nuage]'); if (!d || !figure) return;
        const r = dessin.getBoundingClientRect();
        const i = e.type === 'pointerleave' || !r.width ? -1 : N().plusProche(d, (e.clientX - r.left) * N().L / r.width, (e.clientY - r.top) * N().H / r.height);
        const curseur = dessin.querySelector('.pcn-curseur'), bulle = figure.querySelector('[data-cg-bulle]');
        if (i < 0) { curseur.setAttribute('hidden', ''); bulle.textContent = ''; return; }
        curseur.removeAttribute('hidden'); curseur.setAttribute('cx', N().px(d, d.points[i].x).toFixed(1)); curseur.setAttribute('cy', N().py(d, d.points[i].y).toFixed(1));
        bulle.textContent = N().bulle(d, i);
      };
      dessin.addEventListener('pointermove', bouger);
      dessin.addEventListener('pointerleave', bouger);
    }

    /* ---- les gestes ------------------------------------------------------------------------ */

    clic(el) {
      const f = el.dataset.cg, o = this.ouvert(); if (!o || el.disabled) return;
      const pg = this.page;
      if (f === 'jours' || f === 'formules' || f === 'rejeu') { o.p.sous = f; pg.rendre(); return pg.focus('#ca-p-titre'); }
      if (f === 'exporter') return this.exporter(o.c);
      if (f === 'appliquer') return this.appliquer(o.c, o.g);
      if (f === 'annuler-application') return this.annulerApplication(o.c, +el.dataset.cgI);
      if (f === 'remettre' || f === 'ecarter') return this.decider(f, o);
      if (f === 'choisir-planning') { const x = root.document.getElementById('cg-planning'); if (x) x.click(); return; }
      if (f === 'modele-planning') return T().telecharger('planning-modele.csv', PL().modeleCsv({ services: pg.services(), ateliers: pg.a.ateliers ? pg.a.ateliers() : [] }), 'text/csv;charset=utf-8');
      if (f === 'rejouer') return this.lancer(o.c, 'rejeu');
      if (f === 'caler-travail') return this.lancer(o.c, 'travail');
      if (f === 'arreter') { this.calcul = null; return pg.rendre(); }
      if (f === 'appliquer-travail') return this.appliquerTravail(o.c, o.g);
    }
    choix(el) {
      const o = this.ouvert(); if (!o) return;
      if (el.id === 'cg-planning') { const f = el.files[0]; el.value = ''; return this.importerPlanning(f); }
      if (el.dataset.cgChamp === 'part') { this.parts.set(o.g.nom, el.value); this.page.rendre(); }
    }
    /** « Remettre » ou « Écarter » : une décision sur le relevé (« ory-calage-v1 ») ; les calages sont alors à refaire. */
    decider(f, o) {
      const pg = this.page, sel = pg.hote().querySelector('[data-cg-champ="' + (f === 'remettre' ? 'remettre' : 'ecarter') + '"]'), v = sel && sel.value;
      if (!v) { pg.a.notifier('Choisissez d’abord ' + (f === 'remettre' ? 'ce qui revient dans le calcul.' : 'le jour à écarter.')); return; }
      const [k, x] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)];
      const r = pg.resultats.get(o.c.id), ctrl = r && r.r ? r.r.controle : null;
      pg.changerReglages(f === 'remettre' ? 'Remis dans le calcul : les calages sont à refaire.' : 'Écarté du calcul : les calages sont à refaire.', reg => {
        const d = reg.decisions;
        if (k === 'case') d.ecartes.cellules = d.ecartes.cellules.filter(y => y !== x);
        else if (k === 'reintegrer') d.reintegres.push(x);
        else if (k === 'jour' && f === 'remettre') d.ecartes.jours = d.ecartes.jours.filter(y => y !== x);
        else if (k === 'jour') d.ecartes.jours.push(x);
        else if (k === 'mois' && ctrl) for (const j of ctrl.jours.filter(y => y.startsWith(x))) d.ecartes.jours.push(j);
      });
    }
    /** « Appliquer au barème » : un geste dans le barème, les cases et le calage ; « Annuler » et ↶ le défont en entier. */
    appliquer(c, g) {
      const pg = this.page, m = ((c.politique || {}).lignes || []).find(l => l.nom === g.nom), r = pg.resultats.get(c.id);
      if (!m || m.modele !== 'x-a' || m.applique || pg.verrouille()) return;
      const refus = this.refusAppliquer(c, g, m);
      if (refus) { pg.a.notifier(g.nom + ' : pas appliqué, ' + refus + '.'); return; }
      const erreursAvant = r && r.r ? Object.fromEntries(r.r.comparaison.lignes.map(x => [x.nom, x.periode.mae]).filter(([, e]) => Number.isFinite(e))) : {};
      const faire = () => {
        const t = pg.a.appliquerTravail(g.services, m.parametres.a);
        if (!t || t.refus) { pg.a.notifier(g.nom + ' : pas appliqué, ' + ((t && t.refus) || 'refusé') + '.'); return; }
        pg.geste(g.nom + ' : travail × ' + nombreFr(m.parametres.a, 3) + ' aux temps par vol. Les calages sont à refaire.', () => {
          const e = pg.calages().entree;
          const x = { ...e, calages: e.calages.map(k => (k.id !== c.id ? k : { ...k, politique: { ...k.politique, lignes: k.politique.lignes.map(l => (l.nom === g.nom ? C().ligneAppliquee(l) : l)) } })) };
          const w = root.OrlyCalagesGardes.ecrire(pg.st(), x); if (!w.ok) return w;
          return this.ecrireApplications(apps => apps.concat([{ ligne: g.nom, services: g.services.slice(), a: m.parametres.a, date: new Date().toISOString(), avant: t.avant, erreursAvant, modele: m }]));
        });
      };
      if (pg.a.unGeste) pg.a.unGeste(faire); else faire();
    }
    /** Les facteurs appliqués, réécrits dans « ory-calage-v1 » (avec la correspondance et les décisions, telles quelles). */
    ecrireApplications(f) {
      const pg = this.page;
      let brut = null;
      try { brut = JSON.parse(pg.st().getItem('ory-calage-v1') || 'null'); } catch (e) { brut = null; }
      const r = pg.reglages(), x = { ...(brut || {}), correspondance: r.correspondance, decisions: r.decisions };
      const apps = f((r.applications || []).slice());
      if (apps.length) x.applications = apps; else delete x.applications;
      R().validerReglages(x);
      try { pg.st().setItem('ory-calage-v1', JSON.stringify(x)); } catch (e) { return { ok: false, raison: 'le navigateur n’a plus de place. Rien n’a changé.' }; }
      return { ok: true };
    }
    /** « Annuler » une application : la plus récente d'abord quand deux touchent un même service ; la ligne du calage utilisé revient. */
    annulerApplication(c, i) {
      const pg = this.page, apps = pg.reglages().applications || [], x = apps[i];
      if (!x || !C().annulable(apps, i) || pg.verrouille()) return;
      const faire = () => {
        pg.a.annulerTravail(x.avant);
        pg.geste(x.ligne + ' : les temps par vol d’avant sont rétablis.', () => {
          const e = pg.calages().entree, u = e.utilise;
          if (x.modele && u) {
            const y = { ...e, calages: e.calages.map(k => (k.id !== u ? k : { ...k, politique: { ...k.politique, lignes: k.politique.lignes.map(l => (l.nom === x.ligne && l.applique ? x.modele : l)) } })) };
            const w = root.OrlyCalagesGardes.ecrire(pg.st(), y); if (!w.ok) return w;
          }
          if (x.source === 'travail' && this.travail) for (const l of this.travail.lignes) if (l.nom === x.ligne) delete l.applique;
          return this.ecrireApplications(l => l.filter((_, k) => k !== i));
        });
      };
      if (pg.a.unGeste) pg.a.unGeste(faire); else faire();
    }
    /** « Appliquer le facteur » de travail (évolution 11 f) : les services du groupe × k aux temps par vol. */
    appliquerTravail(c, g) {
      const pg = this.page, l = this.travail && this.travail.cle === this.cleDuRejeu(c) && this.travail.lignes.find(x => x.nom === g.nom && x.cale && x.accepte && !x.applique);
      if (!l || !g.services || pg.verrouille()) return;
      const r = pg.resultats.get(c.id), erreursAvant = r && r.r ? Object.fromEntries(r.r.comparaison.lignes.map(x => [x.nom, x.periode.mae]).filter(([, e]) => Number.isFinite(e))) : {};
      const faire = () => {
        const t = pg.a.appliquerTravail(g.services, l.facteur);
        if (!t || t.refus) { pg.a.notifier(g.nom + ' : pas appliqué, ' + ((t && t.refus) || 'refusé') + '.'); return; }
        const fait = pg.geste(g.nom + ' : travail × ' + nombreFr(l.facteur, 2) + ' aux temps par vol (calage du travail). Les calages sont à refaire.',
          () => this.ecrireApplications(apps => apps.concat([{ ligne: g.nom, services: g.services.slice(), a: l.facteur, date: new Date().toISOString(), avant: t.avant, erreursAvant, source: 'travail' }])));
        if (fait) l.applique = true;
      };
      if (pg.a.unGeste) pg.a.unGeste(faire); else faire();
    }
    async importerPlanning(fichier) {
      if (!fichier) return;
      const pg = this.page;
      try {
        const p = PL().lirePlanning(await T().lireFichier(fichier, MAX_REEL), { services: pg.services(), ateliers: pg.a.ateliers ? pg.a.ateliers() : [] });
        this.planning = p; this.fichierPlanning = fichier.name; this.erreurPlanning = null; this.rejeu = null; this.travail = null; this.calcul = null;
      } catch (e) { this.erreurPlanning = 'Planning refusé : ' + String(e.message || e).replace(/[.\s]*$/, '') + '. Rien n’a été remplacé.'; }
      pg.rendre();
    }
    /** Le rejeu des mois du calage avec le planning (moteur/periode.js), ou le calage du travail (moteur/calage-travail.js), jour après jour. */
    lancer(c, type) {
      const pg = this.page, r = pg.resultats.get(c.id);
      if (this.calcul || !this.planning) return;
      let p;
      try {
        const x = this.periodeDesMois(c);
        p = type === 'rejeu' ? PE().creerPeriode(x.unite, x.vols, { ...x.options, planning: this.planning })
          : CT().creerCalageTravail({ unite: x.unite, vols: x.vols, planning: this.planning, controle: r && r.r ? r.r.controle : null, correspondance: c.correspondance, options: x.options, services: this.services() });
      } catch (e) { this.erreurPlanning = (type === 'rejeu' ? 'Rejeu impossible : ' : 'Calage du travail impossible : ') + String(e.message || e).replace(/[.\s]*$/, '') + '.'; return pg.rendre(); }
      const k = this.calcul = { type, p, cle: this.cleDuRejeu(c) };
      this.erreurPlanning = null;
      const pas = () => {
        if (this.calcul !== k) return;
        const t0 = Date.now();
        try { while (!p.fini && Date.now() - t0 < 30) p.suivant(); }
        catch (e) { this.calcul = null; this.erreurPlanning = 'Calcul arrêté : ' + e.message; return pg.rendre(); }
        if (!p.fini) {
          const box = pg.hote(), b = box && box.querySelector('[data-cg-progression]'), t = box && box.querySelector('[data-cg-progression-texte]');
          if (b) { b.max = p.total; b.value = p.fait; } if (t) t.textContent = p.fait + ' jours sur ' + p.total;
          root.setTimeout(pas, 0); return;
        }
        this.calcul = null;
        if (type === 'rejeu') this.rejeu = { resultat: p.resultat(), cle: k.cle };
        else this.travail = { ...p.resultat(), cle: k.cle };
        pg.rendre();
      };
      pg.rendre(); root.setTimeout(pas, 0);
    }
    /** « Exporter la comparaison » : le classeur d'avant (echanges-calage.js), pour les mois et les groupes du calage. */
    async exporter(c) {
      const pg = this.page, x = pg.resultats.get(c.id); if (!x || !x.r) return;
      const r = x.r, t = this.rejeu && this.rejeu.cle === this.cleDuRejeu(c) ? this.rejeu : null;
      let rejeu = null;
      try { rejeu = t ? R().comparer(t.resultat.bilan, r.controle, c.correspondance, { rejeu: true, services: this.services() }) : null; } catch (e) { rejeu = null; }
      const octets = T().ecrireClasseur(root.OrlyEchangesCalage.calageVersClasseur({ comparaison: r.comparaison, reel: r.controle, rapport: r.rapport,
        ...(rejeu ? { rejeu } : {}), ...(this.travail && this.travail.cle === this.cleDuRejeu(c) ? { travail: this.travail } : {}) },
        { periode: r.periode || {}, reel: 'les mois passés', correspondance: c.nom, calculeLe: new Date() }));
      const Z = root.OrlyClasseurCompresse;
      T().telecharger('ory-calage-' + r.periode.debut + '-au-' + r.periode.fin + '.xlsx', Z ? await Z.compresser(octets) : octets);
    }
  }


  /* ==========================================================================
   *  « RÔLES ET SERVICES » (page « Calage », évolution 32, seconde moitié)
   *  La correspondance de « Réel et calage », devenue les groupes de rôles : chaque groupe relie des rôles du relevé
   *  d'heures à des services de la simulation (ou à l'encadrement d'un service, aux chauffeurs, à rien). La liste, puis
   *  « Modifier » un groupe à la place de la liste, avec un retour ; un groupe changé met les calages « à refaire ».
   *  Gardés dans « ory-calage-v1 », comme avant.
   * ==========================================================================*/
  const roleEnMots = r => P().roleEnMots(r), rolesDuReleve = e => P().rolesDuReleve(e), couvreEnMots = (g, f) => P().couvreEnMots(g, f);
  const pluriel = (n, un, plusieurs) => n + ' ' + (n > 1 ? plusieurs : un);

  class RolesEtServices {
    /** `page` : la page « Calage » (calage-page.js) ; le panneau lit ses réglages, ses mois passés, ses services. */
    constructor(page) { this.page = page; }

    html(p) {
      const r = this.page.reglages(), g = r.correspondance.lignes, roles = rolesDuReleve(this.page.mois().entree);
      const dans = new Set(g.flatMap(l => l.roles)), libres = roles.filter(x => !dans.has(x)), verrou = this.page.verrouille() ? ' disabled' : '';
      if (p.vue === 'groupe') return this.htmlGroupeDeRoles(p, r, libres);
      const manque = libres.length ? `<p class="ca-manque">${libres.length > 1 ? libres.length + ' rôles du relevé ne sont dans aucun groupe' : '1 rôle du relevé n’est dans aucun groupe'} :
          ${esc(libres.slice(0, 3).map(roleEnMots).join(', '))}${libres.length > 3 ? '…' : ''} ${simple(libres.length > 1 ? 'Un groupe pour chacun' : 'Lui faire un groupe', 'data-ca-action="groupes-libres"' + verrou)}</p>` : '';
      return this.page.tete('Rôles et services') + `<div class="ca-p-corps">
        <p>Chaque groupe relie des rôles du relevé d’heures à des services de la simulation.</p>
        ${manque}
        ${p.refus ? `<p class="ca-refus" role="alert">${esc(p.refus)}</p>` : ''}
        <div class="ca-p-liste"><table class="ca-table ca-petite"><thead><tr><th scope="col">Groupe de rôles</th><th scope="col">Rôles du relevé</th><th scope="col">Services simulés</th><th scope="col"><span class="sr-only">Modifier</span></th></tr></thead>
          <tbody>${g.length ? g.map((l, i) => `<tr data-ca-groupe-roles="${i}" tabindex="0" aria-label="Modifier le groupe « ${esc(l.nom)} »"><th scope="row">${esc(l.nom)}</th>
            <td>${esc(l.roles.map(roleEnMots).join(', ') || '—')}</td><td>${esc(couvreEnMots(l, id => this.page.nomService(id)))}</td><td class="ca-lien">Modifier</td></tr>`).join('')
            : '<tr><td colspan="4">Aucun groupe de rôles.</td></tr>'}</tbody></table></div>
        <div class="ca-actions">${plein('Nouveau groupe de rôles', 'data-ca-action="nouveau-groupe"' + verrou)}
          ${simple('Exporter', 'data-ca-action="exporter-groupes" title="Les groupes de rôles et vos choix, en JSON"')}
          ${simple('Importer', 'data-ca-action="choisir-groupes" title="Des groupes de rôles exportés (JSON)"' + verrou)}<input type="file" id="ca-groupes" accept=".json" hidden aria-label="Le fichier des groupes de rôles"></div></div>`;
    }

    /** « Modifier » un groupe de rôles : son nom, ses rôles, ce qu'il couvre, les heures d'un ETP. */
    htmlGroupeDeRoles(p, r, libres) {
      const l = r.correspondance.lignes[p.i]; if (!l) { p.vue = 'liste'; return this.html(p); }
      const services = this.page.services(), i = p.i, verrou = this.page.verrouille() ? ' disabled' : '';
      const couvre = l.services ? 'services' : l.encadrement !== undefined ? 'encadrement' : l.chauffeurs || 'hors';
      const detail = l.services ? `<fieldset class="ca-services"><legend>Services simulés</legend>${services.map(s => `<label><input type="checkbox" data-ca-champ="service" value="${esc(s.id)}"${l.services.includes(s.id) ? ' checked' : ''}${verrou}>${esc(s.nom)}</label>`).join('')}</fieldset>`
        : l.encadrement !== undefined ? `<label class="ca-champ">Service encadré<select data-ca-champ="service"${verrou}>${services.map(s => `<option value="${esc(s.id)}"${s.id === l.encadrement ? ' selected' : ''}>${esc(s.nom)}</option>`).join('')}</select></label>` : '';
      const bases = r.correspondance.bases, base = bases.defaut, fr = x => String(x).replace('.', ',');
      const heures = (role, b) => `<input type="text" inputmode="decimal" data-ca-champ="base-titulaires"${role ? ` data-ca-role="${esc(role)}"` : ''} value="${esc(fr(b.titulaires))}" aria-label="Heures d’un ETP titulaire${role ? ', ' + esc(roleEnMots(role)) : ''}"${verrou}> h titulaire
          <input type="text" inputmode="decimal" data-ca-champ="base-interim"${role ? ` data-ca-role="${esc(role)}"` : ''} value="${esc(fr(b.interim))}" aria-label="Heures d’un ETP intérimaire${role ? ', ' + esc(roleEnMots(role)) : ''}"${verrou}> h intérim`;
      const aPart = l.roles.filter(x => bases[x]), sansBase = l.roles.filter(x => !bases[x]);
      return this.page.tete(l.nom, ['roles', 'Rôles et services']) + `<div class="ca-p-corps" data-ca-groupe="${i}">
        <label class="ca-champ">Nom du groupe<input type="text" data-ca-champ="nom-groupe" value="${esc(l.nom)}" maxlength="160" autocomplete="off"${verrou}></label>
        ${p.refus ? `<p class="ca-refus" role="alert">${esc(p.refus)}</p>` : ''}
        <div class="ca-champ"><span>Rôles du relevé</span><div class="ca-roles">${l.roles.map(x => `<span class="ca-role">${esc(roleEnMots(x))}<button type="button" class="ca-retirer-role" data-ca-retirer-role="${esc(x)}" aria-label="Retirer ${esc(roleEnMots(x))}"${verrou}>×</button></span>`).join('') || '<span>aucun</span>'}
          ${libres.length ? `<select data-ca-champ="ajout-role" aria-label="Ajouter un rôle à ${esc(l.nom)}"${verrou}><option value="">+ un rôle</option>${libres.map(x => `<option value="${esc(x)}">${esc(roleEnMots(x))}</option>`).join('')}</select>` : ''}</div></div>
        <label class="ca-champ">Ce qu’il couvre<select data-ca-champ="couvre"${verrou}>${COUVRE.map(([k, t]) => `<option value="${k}"${k === couvre ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        ${detail}
        <div class="ca-champ"><span>Un ETP, pour tous les rôles</span><div class="ca-base">${heures(null, base)}</div></div>
        ${aPart.map(x => `<div class="ca-champ"><span>Un ETP, ${esc(roleEnMots(x))}</span><div class="ca-base">${heures(x, bases[x])}</div></div>`).join('')}
        ${sansBase.length ? `<select data-ca-champ="base-role" aria-label="Des heures à part pour un rôle"${verrou}><option value="">Des heures à part pour un rôle…</option>${sansBase.map(x => `<option value="${esc(x)}">${esc(roleEnMots(x))}</option>`).join('')}</select>` : ''}
        <div class="ca-actions ca-bas">${simple('Supprimer ce groupe', 'data-ca-action="supprimer-groupe"' + verrou)}</div></div>`;
    }

    /* ---- les groupes de rôles : les gestes ------------------------------------------------- */

    nouveauNom(base, lignes) {
      const noms = new Set(lignes.map(l => l.nom));
      let n = base, k = 2;
      while (noms.has(n)) n = base + ' ' + k++;
      return n;
    }
    nouveauGroupe() {
      const r = this.page.reglages(), nom = this.nouveauNom('Nouveau groupe', r.correspondance.lignes);
      if (this.page.changerReglages('Groupe de rôles « ' + nom + ' » ajouté : les calages sont à refaire.', x => { x.correspondance.lignes.push({ nom, roles: [], hors: true }); }))
        this.page.ouvrir({ genre: 'roles', vue: 'groupe', i: r.correspondance.lignes.length }, '[data-ca-champ="nom-groupe"]');
    }
    groupesLibres() {
      const r = this.page.reglages(), dans = new Set(r.correspondance.lignes.flatMap(l => l.roles)), libres = rolesDuReleve(this.page.mois().entree).filter(x => !dans.has(x));
      if (!libres.length) return;
      this.page.changerReglages(pluriel(libres.length, 'groupe de rôles ajouté, non simulé', 'groupes de rôles ajoutés, non simulés') + ' : dites ce que chacun couvre.', x => {
        for (const role of libres) x.correspondance.lignes.push({ nom: this.nouveauNom(roleEnMots(role), x.correspondance.lignes), roles: [role], hors: true });
      });
    }
    /** Un changement du groupe ouvert : `f(groupe, correspondance)`. Refusé, la raison se lit dans le panneau. */
    changerGroupe(texte, f) {
      const p = this.page.panneau; if (!p || p.genre !== 'roles' || p.vue !== 'groupe') return;
      p.refus = null;
      this.page.changerReglages(texte, x => f(x.correspondance.lignes[p.i], x.correspondance));
    }
    choixGroupe(el) {
      const k = el.dataset.caChamp, services = this.page.services();
      if (k === 'nom-groupe') {
        const nom = String(el.value || '').trim(), l = this.page.reglages().correspondance.lignes[this.page.panneau.i];
        if (!nom) { this.page.panneau.refus = 'Un nom est attendu : écrivez celui du groupe.'; return this.page.rendre(); }
        if (l && nom !== l.nom) this.changerGroupe('Groupe renommé « ' + nom + ' » : les calages sont à refaire.', g => { g.nom = nom; });
        return;
      }
      if (k === 'ajout-role' && el.value) return this.changerGroupe('« ' + roleEnMots(el.value) + ' » ajouté au groupe : les calages sont à refaire.', g => { g.roles.push(el.value); });
      if (k === 'couvre') {
        const premier = (services[0] || {}).id;
        if ((el.value === 'services' || el.value === 'encadrement') && !premier) { this.page.panneau.refus = 'Aucun service dans l’unité : rien à couvrir.'; return this.page.rendre(); }
        return this.changerGroupe('Ce que couvre le groupe a changé : les calages sont à refaire.', g => {
          for (const x of ['services', 'encadrement', 'chauffeurs', 'hors']) delete g[x];
          if (el.value === 'services') g.services = [premier]; else if (el.value === 'encadrement') g.encadrement = premier;
          else if (el.value === 'camion' || el.value === 'vl') g.chauffeurs = el.value; else g.hors = true;
        });
      }
      if (k === 'service') return this.changerGroupe('Les services du groupe ont changé : les calages sont à refaire.', g => {
        if (g.encadrement !== undefined) g.encadrement = el.value;
        else g.services = el.checked ? [...new Set(g.services.concat([el.value]))] : g.services.filter(s => s !== el.value);
      });
      if (k === 'base-titulaires' || k === 'base-interim') {
        const v = +String(el.value).replace(',', '.'), role = el.dataset.caRole || 'defaut';
        return this.changerGroupe('Heures d’un ETP enregistrées : les calages sont à refaire.', (g, c) => {
          const b = c.bases[role] = c.bases[role] || { ...c.bases.defaut };
          b[k === 'base-titulaires' ? 'titulaires' : 'interim'] = v;
        });
      }
      if (k === 'base-role' && el.value) return this.changerGroupe('Des heures à part pour « ' + roleEnMots(el.value) + ' » : les calages sont à refaire.', (g, c) => { c.bases[el.value] = { ...c.bases.defaut }; });
    }
    exporterGroupes() {
      const r = this.page.reglages();
      T().telecharger('ory-groupes-de-roles.json', JSON.stringify({ ...r.correspondance, decisions: r.decisions }, null, 2), 'application/json');
    }
    async importerGroupes(fichier) {
      if (!fichier) return;
      let brut;
      try {
        if (fichier.size > 1024 * 1024) throw new Error('fichier trop volumineux (1 Mo au plus).');
        try { brut = JSON.parse(await fichier.text()); } catch (e) { throw new Error('ce n’est pas un fichier JSON lisible.'); }
      } catch (e) { if (this.page.panneau) this.page.panneau.refus = 'Fichier refusé : ' + e.message; return this.page.rendre(); }
      this.page.changerReglages('Groupes de rôles importés : les calages sont à refaire.', x => {
        x.correspondance = { bases: brut.bases, lignes: brut.lignes };
        if (brut.decisions !== undefined) x.decisions = brut.decisions;
      });
    }
    /** « Retirer » un rôle du groupe ouvert. */
    retirerRole(role) { this.changerGroupe('« ' + roleEnMots(role) + ' » retiré du groupe : les calages sont à refaire.', g => { g.roles = g.roles.filter(x => x !== role); }); }
    /** Les boutons du panneau. */
    action(quoi) {
      const pg = this.page, p = pg.panneau;
      if (quoi === 'nouveau-groupe') return this.nouveauGroupe();
      if (quoi === 'groupes-libres') return this.groupesLibres();
      if (quoi === 'exporter-groupes') return this.exporterGroupes();
      if (quoi === 'choisir-groupes') { const f = root.document.getElementById('ca-groupes'); if (f) f.click(); return; }
      if (quoi === 'supprimer-groupe' && p && p.vue === 'groupe') {
        const l = pg.reglages().correspondance.lignes[p.i]; if (!l) return;
        if (pg.changerReglages('Groupe de rôles « ' + l.nom + ' » supprimé : les calages sont à refaire.', x => { x.correspondance.lignes.splice(p.i, 1); })) {
          pg.panneau = { genre: 'roles', vue: 'liste' }; pg.rendre(); pg.focus('#ca-p-titre');
        }
      }
    }
  }

  const api = { DetailGroupe, RolesEtServices, rendreJour };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyCalageVue = api;
})(typeof window !== 'undefined' ? window : globalThis);
