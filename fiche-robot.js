/* ==========================================================================
 *  LA FICHE D'UNE ÉQUIPE ROBOT (version 1, évolution 47 d — PROMPT 56)
 *  ------------------------------------------------------------------------
 *  Dans « Services et équipes », la fiche d'une équipe Robot :
 *  — en tête : Équipe, Débit, Minimum pour tourner, Postes de travail
 *    (renforts compris) ;
 *  — « Ses shifts » : un tableau, Shift · Arrive à · Le · Personnes · Ce
 *    jour-là. Le premier shift est l'équipe elle-même (ses champs : « Arrive
 *    à », « Le », ses personnes) ; les suivants sont gardés à part
 *    (shifts.js). La dernière colonne est du texte calculé (règle 14) :
 *    « 4 pers. · ligne de 07:00 à 14:00 », « 6 pers. · ligne finie à
 *    15:25 ». « + Ajouter un shift » ; un shift se retire (« Retirer »), et
 *    tout se défait (Annuler, Ctrl+Z). Rien n'y est coupé (retouche 56.1 b) :
 *    « Ce jour-là » va à la ligne entre ses morceaux, jamais au milieu d'une
 *    heure ; les choix « Personnes » ont la même largeur, et celui de la
 *    première rangée dit « comme le service », « calculé », « saisi », la
 *    phrase entière de chacun dans l'aide du champ ; le nom d'un shift prend
 *    30 caractères au plus (évolution 48 b, shifts.js : `NOM_MAX`) ;
 *  — la grille « Ce qu'il prépare », puis « Ligne finie : ses personnes vont
 *    aider … » (les services que « Qui peut aider qui » lui ouvre) et le lien
 *    « Qui peut aider qui : Réglages → » ;
 *  — « Plus de réglages », comme avant (Service, Type, Un second robot…).
 *  La page (services-page.js) demande la fiche d'avant (unite.js, jumeau de
 *  la version 2, qui ne change pas) et la range : ce module en déplace les
 *  champs de l'équipe dans la première rangée du tableau, avec leurs
 *  attributs — les mêmes gestes écrivent les mêmes données.
 *  Les fonctions sans navigateur se testent sous Node.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const SH = () => (enNode ? require('./shifts.js') : root.OrlyShifts);
  const P = () => (enNode ? require('./moteur/production.js') : root.MoteurProduction);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nombre = x => String(Math.round((+x || 0) * 10) / 10).replace('.', ',');
  const HEURE = 'type="text" data-heure inputmode="numeric" maxlength="8" placeholder="hh:mm" autocomplete="off" spellcheck="false"';
  /** Les jours d'un shift, sous « Le » : J (le jour du vol), J-1 (la veille)… ; le premier garde ceux de l'équipe, un suivant J-1 ou J. */
  const NOMS_JOURS = { 0: 'J', '-1': 'J-1', '-2': 'J-2', '-3': 'J-3' };
  const DITS_JOURS = { 0: 'le jour du vol', '-1': 'la veille', '-2': 'l’avant-veille', '-3': '3 jours avant' };
  const et = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l.join(''));

  /**
   * Ce que la journée calculée dit d'un shift (sa dernière colonne) : ses personnes, et la ligne qu'il a tenue —
   * « 4 pers. · ligne de 07:00 à 14:00 » ; le shift qui fait le dernier vol, « 6 pers. · ligne finie à 15:25 » ; sans
   * part, « 2 pers. · pas sur la ligne ». `null` sans journée calculée.
   */
  function ceJourLa(r, id) {
    const v = r && (r.ateliers || []).find(x => x.id === id);
    if (!v) return null;
    const pers = nombre(v.personnes) + ' pers.', parts = [];
    for (const l of r.lots || []) {
      if (l.dispo) continue;
      if (Array.isArray(l.parts)) { for (const p of l.parts) if (p.atelier === id && Number.isFinite(p.debut) && Number.isFinite(p.fin)) parts.push(p); }
      else if (l.atelier === id && Number.isFinite(l.debut) && Number.isFinite(l.fin)) parts.push(l);
    }
    if (!parts.length) return pers + ' · pas sur la ligne';
    const de = Math.min(...parts.map(p => p.debut)), a = Math.max(...parts.map(p => p.fin)), h = t => P().hhmm(t);
    if (v.shift && Number.isFinite(v.ligneFinie) && Math.abs(a - v.ligneFinie) < 1e-6) return pers + ' · ligne finie à ' + h(a);
    return pers + ' · ligne de ' + h(de) + ' à ' + h(a);
  }

  /**
   * « Ce jour-là » en HTML (retouche 56.1 b) : ses morceaux (« 4 pers. · », « ligne de J-1 06:00 à J-1 13:20 ») vont à la
   * ligne entre eux ; une heure (« J-1 06:00 ») ne se coupe jamais. Le texte ne change pas.
   */
  function ceJourLaEnMorceaux(dit) {
    const morceaux = String(dit).split(' · '), heure = /(J[-+]\d+ )?\d{1,2}:\d{2}/g;
    return morceaux.map((m, k) => `<span class="se-sh-m">${esc(m).replace(heure, h => `<span class="se-sh-h">${h}</span>`)}${k < morceaux.length - 1 ? ' ·' : ''}</span>`).join(' ');
  }

  /**
   * Les services où vont ses personnes, la ligne finie (évolution 47 c) : ceux que « Qui peut aider qui » ouvre à son
   * service — le sien et ses annexes, pour leurs équipes à la main, et ceux qu'on y a cochés. `o` : { ateliers,
   * polyvalence ({ service: [services] }), familles ({ service: [annexes] }) }. Rend leurs identifiants, le sien d'abord.
   */
  function servicesAides(a, o) {
    const ateliers = (o && o.ateliers) || [], fam = [a.service].concat(((o && o.familles) || {})[a.service] || []);
    const saisis = ((o && o.polyvalence) || {})[a.service] || [];
    const aMain = id => ateliers.some(x => x.service === id && x.type === 'manuel');
    return [...new Set(fam.filter(aMain).concat(saisis))];
  }
  /** « Ligne finie : ses personnes vont aider Prépa et Montage. » ; sans renfort permis, ou sans service à aider, le dire. */
  function phraseDeLAide(a, o) {
    if (!o || !o.renforts) return 'Ligne finie : ses personnes n’aident pas, les renforts ne sont pas permis.';
    const noms = servicesAides(a, o).map(id => (o.nom ? o.nom(id) : id));
    return noms.length ? 'Ligne finie : ses personnes vont aider ' + et(noms) + '.' : 'Ligne finie : ses personnes n’ont aucun service à aider.';
  }

  /** Le choix des personnes d'un shift : « calculé » ou « saisi » (`valeurs` : la valeur de chacun), et le nombre saisi. */
  function choixPersonnes(s, valeurs, attrs, nomShift) {
    const calc = s.personnes === null, opt = (v, t, oui) => `<option value="${esc(v)}"${oui ? ' selected' : ''}>${t}</option>`;
    return `<span class="se-sh-pers"><select ${attrs('mode')} aria-label="${esc('Personnes du shift « ' + nomShift + ' »')}">${
      opt(valeurs.calcule, 'calculé', calc)}${opt(valeurs.saisi, 'saisi', !calc)}</select>${calc ? '' : `<span class="champ-unite"><input type="number" min="0" max="999" step="1" value="${
      esc(s.personnes)}" ${attrs('personnes')} aria-label="${esc('Nombre de personnes du shift « ' + nomShift + ' »')}"><span class="unite">pers.</span></span>`}</span>`;
  }

  /**
   * Le tableau « Ses shifts » d'une équipe Robot, en HTML. `o` : { etat, calcule(a), resultat }. Le premier shift porte les
   * champs de l'équipe (`data-at-champ`) — ses personnes, une case vide que `poser` remplit avec ceux de la fiche d'avant ;
   * les suivants, les leurs (`data-sh-champ`).
   */
  function tableau(a, o) {
    const tous = SH().shiftsDe(o.etat, a, o.calcule), plusieurs = tous.length > 1;
    const rangee = s => {
      const nom = s.nom, cle = `data-sh-equipe="${esc(a.id)}" data-sh-id="${esc(s.id)}"`;
      // Les champs du premier sont ceux de l'équipe (`data-at-champ` : son heure, son jour, son effectif, ses personnes).
      const sien = champ => (s.premier ? (champ === 'mode' ? 'data-at-champ="effectif"' : `data-at-champ="${champ}"`) : `${cle} data-sh-champ="${champ}"`);
      const jours = (s.premier ? [0, -1, -2, -3] : SH().JOURS.slice().reverse()).map(j => `<option value="${j}"${j === (s.jour || 0) ? ' selected' : ''} title="${DITS_JOURS[j]}">${NOMS_JOURS[j]}</option>`).join('');
      // Les personnes du premier : l'effectif de l'équipe, ses propres champs (« Effectif », « Personnes »), que `poser` y
      // range ; un suivant : calculé ou saisi.
      const valeurs = { calcule: 'calcule', saisi: 'saisi' };
      const dit = ceJourLa(o.resultat, s.id);
      return `<tr data-sh-rangee="${esc(s.id)}"><th scope="row"><input class="se-sh-nom" value="${esc(nom)}" maxlength="${SH().NOM_MAX}" ${cle} data-sh-champ="nom" aria-label="Nom du shift"></th>
        <td><input ${HEURE} value="${esc(s.debut)}" ${sien('debut')} aria-label="${esc('Arrive à, shift « ' + nom + ' »')}"></td>
        <td><select ${sien('jour')} aria-label="${esc('Le, shift « ' + nom + ' »')}">${jours}</select></td>
        <td>${s.premier ? '<div class="se-sh-p1"></div>' : choixPersonnes(s, valeurs, sien, nom)}</td>
        <td class="se-sh-jour">${dit ? ceJourLaEnMorceaux(dit) : '—'}</td>
        <td class="se-sh-geste">${plusieurs ? `<button type="button" class="btn btn-sm" data-sh-retirer ${cle} aria-label="${esc('Retirer le shift « ' + nom + ' »')}">Retirer</button>` : ''}</td></tr>`;
    };
    return `<section class="se-shifts" aria-labelledby="se-shifts-titre-${esc(a.id)}"><h3 class="se-sous-titre" id="se-shifts-titre-${esc(a.id)}">Ses shifts</h3>
      <div class="table-scroll"><table class="svc-table se-shifts-table"><thead><tr><th scope="col">Shift</th><th scope="col">Arrive à</th><th scope="col">Le</th>
        <th scope="col">Personnes</th><th scope="col">Ce jour-là</th><th scope="col"><span class="sr-only">Retirer</span></th></tr></thead>
      <tbody>${tous.map(rangee).join('')}</tbody></table></div>
      ${tous.length < SH().MAX ? `<p class="se-sh-ajout"><button type="button" class="btn btn-sm" data-sh-ajouter="${esc(a.id)}">+ Ajouter un shift</button></p>` : ''}</section>`;
  }

  /** Les libellés courts du choix « Personnes » de la première rangée, ceux des rangées suivantes (retouche 56.1 b). */
  const COURTS = Object.freeze({ '': 'comme le service', calcule: 'calculé', fixe: 'saisi' });
  const minuscule = t => t.charAt(0).toLowerCase() + t.slice(1);
  /**
   * Le choix « Effectif » de l'équipe, dans la première rangée : chaque choix prend son libellé court, et garde sa phrase
   * entière en infobulle ; l'aide du champ (`title`) dit les phrases entières, puis l'aide de son étiquette d'avant.
   * Les valeurs ne changent pas : les mêmes gestes écrivent les mêmes données.
   */
  function libellesCourts(sel, aideDAvant) {
    const entiers = [...sel.options].map(o => o.title || o.textContent);
    for (const o of sel.options) { if (!o.title) o.title = o.textContent; o.textContent = COURTS[o.value] || o.textContent; }
    const liste = entiers.map(minuscule), dit = liste.length > 1 ? liste.slice(0, -1).join(', ') + ' ou ' + liste[liste.length - 1] : liste.join('');
    sel.title = 'Personnes de ce shift : ' + dit + '.' + (aideDAvant ? ' ' + aideDAvant : '');
  }

  /**
   * Range la fiche d'avant d'une équipe Robot (`bloc`, son en-tête `enTete`) : ses champs de shift quittent l'en-tête pour
   * « Ses shifts » ; « Ligne finie : … » et son lien se posent avant « Plus de réglages ». Rien d'autre ne change.
   */
  function poser(bloc, enTete, a, o) {
    const d = bloc.ownerDocument;
    const t = d.createElement('div');
    t.innerHTML = tableau(a, o);
    const table = t.firstElementChild, p1 = table.querySelector('.se-sh-p1');
    if (enTete) {
      // Les personnes du premier shift : les champs mêmes de l'équipe (son « Effectif », ses « Personnes », saisies ou
      // calculées), déplacés tels quels — les mêmes gestes, les mêmes données ; leur étiquette devient celle de la colonne.
      const nom = (SH().shiftsDe(o.etat, a, o.calcule)[0] || {}).nom || a.nom;
      const eff = enTete.querySelector('[data-at-champ="effectif"]'), pers = enTete.querySelector('[data-at-champ="personnes"]'), calc = enTete.querySelector('.at-pers-calc');
      const etiquettes = [eff, pers].map(x => x && x.closest('label')).filter(Boolean);
      if (p1 && eff) { eff.setAttribute('aria-label', 'Effectif du shift « ' + nom + ' »'); libellesCourts(eff, (eff.closest('label') || {}).title); p1.append(eff); }
      if (p1 && pers) { pers.setAttribute('aria-label', 'Personnes du shift « ' + nom + ' »'); p1.append(pers.closest('.champ-unite') || pers); }
      else if (p1 && calc) { for (const n of [...calc.childNodes]) if (n.nodeType === 3 && n.textContent.trim()) n.remove(); p1.append(calc); }
      for (const x of etiquettes) x.remove();
      for (const c of ['debut', 'jour']) for (const x of [...enTete.querySelectorAll(`[data-at-champ="${c}"]`)]) (x.closest('label') || x).remove();
      for (const x of [...enTete.querySelectorAll('.at-pers-calc, .mu-eq-fin')]) x.remove();
    }
    if (enTete) enTete.after(table); else bloc.prepend(table);
    const p = d.createElement('p');
    p.className = 'se-sh-aide';
    p.innerHTML = esc(phraseDeLAide(a, o)) + ' <a href="#" class="lien-discret" data-page="rg-simulation" data-lieu="renforts">Qui peut aider qui : Réglages →</a>';
    const plus = bloc.querySelector(':scope > details.mu-plus, :scope > .se-plus');
    if (plus) plus.before(p); else bloc.append(p);
  }

  /* ---- les gestes : ajouter, retirer, régler un shift (tout se défait) ---------------------------------------------- */

  /** La présence de l'équipe, en minutes : celle de son régime, ou celle des réglages. */
  function presenceDe(a, centre) {
    try { const r = centre.a && centre.a.reglages ? centre.a.reglages() : {}; return P().normaliserRegime(a.regime, r.regime).presence; } catch (e) { return 480; }
  }
  const calculeDe = centre => x => (centre.robotCalcule ? centre.robotCalcule(x) : false);
  const equipe = (centre, id) => (centre.state.ateliers || []).find(x => x.id === id);

  /** « + Ajouter un shift » : un shift de plus, qui arrive à la fin de la présence du dernier, ses personnes calculées. */
  function ajouter(centre, eq) {
    const a = equipe(centre, eq); if (!a) return false;
    // Son nom, pour la notification : le même geste, joué sur une copie.
    let nom = '';
    try { nom = SH().ajouter(JSON.parse(JSON.stringify(centre.state)), eq, presenceDe(a, centre), calculeDe(centre)).nom; } catch (e) { nom = ''; }
    return centre.changer(() => { SH().ajouter(centre.state, eq, presenceDe(a, centre), calculeDe(centre)); }, 'Shift « ' + nom + ' » ajouté à « ' + a.nom + ' ».');
  }
  /** « Retirer » : le shift quitte l'équipe ; le premier retiré, le suivant prend les champs de l'équipe. */
  function retirer(centre, eq, id) {
    const a = equipe(centre, eq); if (!a) return false;
    const s = SH().shiftsDe(centre.state, a, calculeDe(centre)).find(x => x.id === id);
    return centre.changer(() => { SH().retirer(centre.state, eq, id, calculeDe(centre)); }, 'Shift « ' + (s ? s.nom : id) + ' » retiré de « ' + a.nom + ' ».');
  }
  /**
   * Un champ d'un shift : `nom` (le premier aussi), `debut`, `jour`, `mode` (« calcule » : ses personnes calculées ;
   * « saisi » : le nombre qu'il a eu ce jour-là, sinon le minimum de l'équipe), `personnes`. Un refus se dit sous le champ.
   */
  function regler(centre, el, resultat) {
    const eq = el.dataset.shEquipe, id = el.dataset.shId, champ = el.dataset.shChamp, a = equipe(centre, eq);
    if (!a) return false;
    let valeur = el.value, quoi = champ;
    if (champ === 'jour') valeur = parseInt(valeur, 10) || 0;
    else if (champ === 'personnes') valeur = Math.max(0, Math.min(999, parseInt(valeur, 10) || 0));
    else if (champ === 'mode') {
      quoi = 'personnes';
      const v = resultat && (resultat.ateliers || []).find(x => x.id === id);
      valeur = el.value === 'calcule' ? null : v && Number.isInteger(v.personnes) ? v.personnes : Math.max(1, Number.isInteger(a.personnesMin) ? a.personnesMin : 1);
    }
    const mots = { nom: 'son nom', debut: 'son heure', jour: 'son jour', personnes: 'ses personnes' };
    return centre.changer(() => { SH().regler(centre.state, eq, id, quoi, valeur, calculeDe(centre)); }, 'Shift de « ' + a.nom + ' » : ' + mots[quoi] + ' changé.', el);
  }

  const api = { ceJourLa, servicesAides, phraseDeLAide, tableau, poser, ajouter, retirer, regler };
  if (enNode) module.exports = api;
  else root.OrlyFicheRobot = api;
})(typeof window !== 'undefined' ? window : globalThis);
