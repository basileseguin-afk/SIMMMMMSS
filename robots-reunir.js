/* ==========================================================================
 *  RÉUNIR DES ÉQUIPES DE ROBOT EN UNE, À SHIFTS (version 1, évolution 47 e — PROMPT 56)
 *
 *  Deux équipes de robot ou plus sur la même ligne (le même service, le même jour de travail, hors « ligne propre ») se
 *  réunissent en une équipe à shifts, par un geste de « Contrôles » (« Réunir en une équipe »), jamais d'elles-mêmes :
 *    - ses shifts sont les équipes d'avant, par heure d'arrivée, avec leurs personnes (calculées, elles le restent ; un
 *      nombre saisi reste saisi) ; une équipe qui avait déjà ses shifts les apporte tous ;
 *    - elle garde l'identifiant et les réglages de la première arrivée ; ses commandes sont la réunion des leurs, dans
 *      l'ordre (celles de la première d'abord) ; son nom est celui de la première, sans son mot de shift (« Robot matin »
 *      → « Robot ») ;
 *    - ce qui nommait une équipe d'avant (la règle ⚡ d'une autre équipe : `sinon`, `renfort`) nomme la nouvelle ;
 *    - leurs débits, leurs minimums ou leurs postes de travail diffèrent : rien ne se réunit, le point le dit (« Réglez-les
 *      pareil d'abord ») ; rien n'est choisi à la place de l'utilisateur (règle 23 de la charte). De même un jour de
 *      travail avant la veille (un shift suivant arrive la veille ou le jour du vol), ou plus de six shifts ;
 *    - ce que la première ne garde pas des autres (leurs jours, leur ordre des lots, leurs pauses…) se dit avant le geste ;
 *    - un nom de shift tiré d'une équipe qui ferait plus de 30 caractères prend le nom par défaut de son heure (évolution
 *      48 b), comme un nom déjà pris.
 *  Le geste passe par l'historique de la page : « Annuler » et Ctrl+Z rendent les équipes d'avant, champ par champ.
 *
 *  Tout est pur, et se teste en Node (tests/robots-reunir.test.cjs).
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const SH = () => (enNode ? require('./shifts.js') : root.OrlyShifts);
  const memes = (x, y) => JSON.stringify(x === undefined ? null : x) === JSON.stringify(y === undefined ? null : y);

  /** Le mot de shift au bout d'un nom d'équipe : « Robot matin » → { base: 'Robot', mot: 'Matin' } ; sans mot, mot vide. */
  const MOT_DE_SHIFT = /^(.*\S)[\s·\-–—]+(matin|après-midi|apres-midi|aprem|soir|nuit|journée|journee|jour)$/i;
  function sansSonShift(nom) {
    const m = MOT_DE_SHIFT.exec(String(nom || '').trim());
    if (!m) return { base: String(nom || '').trim(), mot: '' };
    const mot = m[2].toLowerCase().replace('apres', 'après').replace('journee', 'journée');
    return { base: m[1].replace(/[\s·\-–—]+$/, ''), mot: mot.charAt(0).toUpperCase() + mot.slice(1) };
  }

  /** L'heure d'arrivée d'une équipe, en minutes depuis le jour du vol (la veille : négative). */
  const arrivee = a => SH().arrivee({ debut: a.debut, jour: a.jour || 0 });

  /** Ce qui empêche de réunir sans choisir pour l'utilisateur : leurs débits, minimums ou postes de travail. */
  const ECARTS = [['debit', 'débits'], ['personnesMin', 'minimums'], ['personnesMax', 'postes de travail']];
  /** Ce que la première garde seule, et ce qu'une autre perd si le sien diffère, dit avant le geste. */
  const PERDUS = [['condition', 'ses jours de travail'], ['ordreSouple', 'son ordre des lots'], ['regime', 'sa présence'],
    ['pauses', 'ses pauses'], ['presenceContrat', 'sa présence au contrat'], ['materiel', 'son matériel'], ['poste', 'son poste en direct'],
    ['arretsLigne', 'ses arrêts de la ligne']];
  /** La règle ⚡ de la première nomme-t-elle une équipe réunie avec elle ? Elle tomberait : le point le dit avant. */
  const regleVersUneAutre = (a, autres) => !!(a.condition && (autres.has(a.condition.sinon) || autres.has(a.condition.renfort)));

  /** Une valeur par commande qui diffère entre deux équipes (leurs débits propres, leurs temps propres). */
  const seContredisent = (x, y) => Object.keys(x || {}).some(k => y && k in y && +y[k] !== +x[k]);

  /**
   * Les lignes de robot qui ont deux équipes ou plus : [{ cle ('service|jour'), service, jour, equipes (identifiants, par
   * heure d'arrivée), nom (celui de l'équipe réunie), shifts (leur nombre réuni), ecarts (['débits', …]), refus (une
   * raison sans geste, ou ''), perdus ([{ equipe, quoi: [...] }]), suivent (les règles ⚡ qui la nommeront) }].
   * `calcule(a)` : les personnes de l'équipe se calculent-elles (la page le sait) ?
   */
  function lignes(etat, calcule) {
    const robots = ((etat && etat.ateliers) || []).filter(a => a && a.type === 'robot' && !a.lignePropre);
    const parLigne = new Map();
    for (const a of robots) {
      const cle = a.service + '|' + (a.jour || 0);
      if (!parLigne.has(cle)) parLigne.set(cle, []);
      parLigne.get(cle).push(a);
    }
    const out = [];
    for (const [cle, liste] of parLigne) {
      if (liste.length < 2) continue;
      const eq = liste.map((a, i) => ({ a, i })).sort((p, q) => arrivee(p.a) - arrivee(q.a) || p.i - q.i).map(p => p.a), premiere = eq[0];
      const ecarts = ECARTS.filter(([k]) => eq.some(a => !memes(a[k], premiere[k]))).map(([, mot]) => mot);
      if (!ecarts.includes('débits') && eq.some(a => eq.some(b => seContredisent(a.debits, b.debits)))) ecarts.unshift('débits');
      const shifts = eq.reduce((n, a) => n + SH().shiftsDe(etat, a, calcule).length, 0), jour = premiere.jour || 0;
      const refus = !SH().JOURS.includes(jour) ? 'jour' : shifts > SH().MAX ? 'trop' : '';
      const autres = new Set(eq.slice(1).map(a => a.id)), tombe = regleVersUneAutre(premiere, autres);
      const gardee = k => (k === 'condition' && tombe ? undefined : premiere[k]);
      const perdus = (tombe ? [{ equipe: premiere.id, nom: premiere.nom, quoi: ['sa règle ⚡, qui nomme une équipe réunie avec elle'] }] : [])
        .concat(eq.slice(1).map(a => ({ equipe: a.id, nom: a.nom, quoi: PERDUS.filter(([k]) => !memes(a[k], gardee(k))).map(([, mot]) => mot)
          .concat(seContredisent(a.minutes, premiere.minutes) ? ['ses temps propres'] : []) }))).filter(x => x.quoi.length);
      const suivent = ((etat && etat.ateliers) || []).filter(x => x !== premiere && !autres.has(x.id) && regleVersUneAutre(x, autres)).map(x => x.id);
      out.push({ cle, service: premiere.service, jour, equipes: eq.map(a => a.id), noms: eq.map(a => a.nom), nom: sansSonShift(premiere.nom).base || premiere.nom,
        shifts, ecarts, refus, perdus, suivent });
    }
    return out;
  }

  /**
   * Réunit les équipes de la ligne `cle` (`lignes`) en une équipe à shifts. Change `etat` (les équipes, leurs shifts, les
   * règles ⚡ qui les nommaient) ; rend { id, nom, equipes (celles d'avant), shifts }. Refuse (une erreur qui dit
   * pourquoi) une ligne qui n'a pas deux équipes, dont les réglages diffèrent, ou qui ne se prend pas en shifts.
   */
  function reunir(etat, cle, calcule) {
    const g = lignes(etat, calcule).find(x => x.cle === cle);
    if (!g) throw new Error('Aucune ligne de robot à réunir ici.');
    if (g.ecarts.length) throw new Error('Leurs ' + g.ecarts.join(', ') + ' diffèrent : réglez-les pareil d’abord.');
    if (g.refus === 'jour') throw new Error('Un shift arrive la veille ou le jour du vol : leur jour de travail ne se prend pas en shifts.');
    if (g.refus === 'trop') throw new Error('Au plus ' + SH().MAX + ' shifts par équipe.');
    const parId = new Map(etat.ateliers.map(a => [a.id, a])), eq = g.equipes.map(id => parId.get(id)), premiere = eq[0];
    // Les shifts de chacune, dans l'ordre d'arrivée : le premier de la première reste dans ses champs.
    const pris = [], suivants = [];
    // Un nom tiré d'une équipe qui ferait plus de 30 caractères (un nom gardé par une sauvegarde d'avant) prend le nom par
    // défaut de son heure, comme un nom déjà pris (évolution 48 b) : « Ses shifts » ne défile pas de côté.
    const nomDe = (a, s, k) => {
      const liste = ((etat.shifts || {})[a.id] || []);
      const nom = k === 0 ? (liste.length ? liste[0].nom : sansSonShift(a.nom).mot) : s.nom;
      const libre = nom && nom.length <= SH().NOM_MAX && !pris.some(n => n.toLowerCase() === nom.toLowerCase()) ? nom : SH().nomParDefaut(s.debut, s.jour, pris);
      pris.push(libre);
      return libre;
    };
    const tous = [];
    for (const a of eq) SH().shiftsDe(etat, a, calcule).forEach((s, k) => tous.push({ a, s, k }));
    tous.sort((p, q) => SH().arrivee(p.s) - SH().arrivee(q.s));
    const premierNom = nomDe(premiere, tous[0].s, 0);
    // Les shifts que la première avait gardent leur identifiant ; les autres en prennent un neuf, pris sur l'unité réunie
    // (sans les équipes qui partent).
    const garde = x => x.a === premiere && x.k > 0;
    const pour = { ateliers: etat.ateliers.filter(a => a === premiere || !g.equipes.includes(a.id)), shifts: { [premiere.id]: [{}].concat(tous.filter(garde).map(x => x.s)) } };
    for (const x of tous.slice(1)) {
      const id = garde(x) ? x.s.id : SH().idNeuf(pour, premiere.id);
      const s = { id, nom: nomDe(x.a, x.s, x.k), debut: x.s.debut, jour: x.s.jour || 0, personnes: x.s.personnes === null ? null : x.s.personnes };
      if (!garde(x)) pour.shifts[premiere.id].push(s);
      suivants.push(s);
    }
    // Ses commandes : la réunion des leurs, celles de la première d'abord ; leurs débits et temps propres, réunis.
    const vues = new Set(premiere.lots.flat());
    const lots = premiere.lots.map(l => l.slice());
    for (const a of eq.slice(1)) for (const l of a.lots) { const neuf = l.filter(c => !vues.has(c)); neuf.forEach(c => vues.add(c)); if (neuf.length) lots.push(neuf); }
    const union = k => eq.reduce((m, a) => ({ ...(a[k] || {}), ...m }), {});
    const debits = union('debits'), minutes = union('minutes');
    premiere.lots = lots;
    if (Object.keys(debits).length) premiere.debits = debits;
    if (Object.keys(minutes).length) premiere.minutes = minutes;
    premiere.nom = g.nom;
    // Les autres partent ; ce qui les nommait nomme la réunie. La règle ⚡ de la première qui en nommait une tombe (le
    // point l'a dit) : elle se nommerait elle-même.
    const autres = new Set(g.equipes.slice(1));
    if (regleVersUneAutre(premiere, autres)) delete premiere.condition;
    etat.ateliers = etat.ateliers.filter(a => !autres.has(a.id));
    for (const x of etat.ateliers) if (x.condition) {
      if (autres.has(x.condition.sinon)) x.condition.sinon = premiere.id;
      if (autres.has(x.condition.renfort)) x.condition.renfort = premiere.id;
      if (x.condition.renfort && x.condition.renfort === x.condition.sinon) delete x.condition.renfort;
    }
    const shifts = { ...(etat.shifts || {}) };
    for (const id of autres) delete shifts[id];
    shifts[premiere.id] = [{ nom: premierNom }].concat(suivants);
    etat.shifts = shifts;
    return { id: premiere.id, nom: g.nom, equipes: g.equipes, shifts: suivants.length + 1 };
  }

  /* ---- le point de « Contrôles » ---------------------------------------------------------------------------------- */

  const et = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l.join(''));

  /**
   * Le point d'une ligne (`lignes`), une information : réunissable, avec son geste « Réunir en une équipe » ; ou ses
   * réglages diffèrent (ou elle ne se prend pas en shifts), sans geste. `nomService(id)` nomme le service.
   */
  function point(g, nomService) {
    const n = g.equipes.length, svc = nomService ? nomService(g.service) : g.service;
    const qui = et(g.noms.map(x => '« ' + x + ' »'));
    const base = { niveau: 'information', page: 'mu-services', service: g.service, equipe: g.equipes[0], noms: [g.nom] };
    if (g.ecarts.length || g.refus) {
      const quoi = g.ecarts.length === 1 ? g.ecarts[0] + ' différents.' : g.ecarts.length ? 'réglages différents.' : g.refus === 'jour' ? 'avant la veille.' : 'plus de ' + SH().MAX + ' shifts.';
      const titre = g.nom + ' : ' + n + ' équipes sur une ligne, ' + quoi;
      const detail = g.ecarts.length
        ? qui + ' (' + svc + ') n’ont pas les mêmes ' + et(g.ecarts) + '. Réglez-les pareil d’abord : rien n’est choisi à votre place. Ensuite, elles se réunissent en une équipe à shifts.'
        : g.refus === 'jour' ? qui + ' (' + svc + ') arrivent avant la veille : un shift arrive la veille ou le jour du vol. Elles restent des équipes à part.'
          : qui + ' (' + svc + ') font plus de ' + SH().MAX + ' shifts : une équipe en a ' + SH().MAX + ' au plus. Elles restent des équipes à part.';
      return { ...base, cle: 'robots-ecart:' + g.cle, titre, detail, gestes: [] };
    }
    const perdus = g.perdus.map(x => '« ' + x.nom + ' » perd ' + et(x.quoi) + '.');
    const detail = qui + ' (' + svc + ') tiennent la même ligne, l’une après l’autre. Réunies, elles deviennent les ' + g.shifts + ' shifts d’une équipe « ' + g.nom
      + ' », par heure d’arrivée, avec leurs personnes ; leurs commandes s’ajoutent. Elle garde les réglages de « ' + g.noms[0] + ' ».'
      + (perdus.length ? ' ' + perdus.join(' ') : '')
      + (g.suivent.length ? ' ' + g.suivent.length + (g.suivent.length > 1 ? ' règles ⚡ qui les nomment nommeront' : ' règle ⚡ qui la nomme nommera') + ' « ' + g.nom + ' ».' : '')
      + ' Un calage en place sera à refaire. « Annuler » ou Ctrl+Z rendent les équipes d’avant.';
    return { ...base, cle: 'robots-ligne:' + g.cle, titre: g.nom + ' : ' + n + ' équipes sur une ligne, réunissables en une à shifts.', detail,
      gestes: [{ action: 'robots-reunir', valeur: g.cle, texte: 'Réunir en une équipe' }] };
  }

  const api = { sansSonShift, lignes, reunir, point };
  if (enNode) module.exports = api;
  else root.OrlyRobotsReunir = api;
})(typeof window !== 'undefined' ? window : globalThis);
