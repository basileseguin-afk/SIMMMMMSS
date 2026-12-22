/* ==========================================================================
 *  LA SYNTHÈSE (version 1, évolution 15 b — README, « Lire la Synthèse »)
 *  ------------------------------------------------------------------------
 *  La page répond aux cinq questions du contrat des résultats
 *  (docs/CAHIER_DES_CHARGES.md, § 6 bis), dans leur ordre :
 *    — en tête, deux phrases au plus, tirées des réponses ;
 *    — « Les services », dans l'ordre du chemin, une ligne par service et
 *      jour de travail, qui dit son jour (correction 17 a) : besoin, présents,
 *      écart, matin et après-midi, pic, occupation, file, fin, heures sup ;
 *    — la courbe de la journée : présents et au travail, lots à faire,
 *      départs des vols, par créneau de 15 min ;
 *    — trois cartes : où ça coince, ce qui part en retard, ce que change
 *      l'essai (seulement avec deux essais).
 *  Rien n'est calculé ici : on lit les réponses (moteur/reponses.js) et les
 *  indicateurs de charge (moteur/indicateurs.js). Une couleur de statut ne
 *  dit qu'un état au-delà de son seuil ; le rouge, seulement un retard.
 * ==========================================================================*/
(function (root) {
  'use strict';

  const enNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const P = () => (enNode ? require('./moteur/production.js') : root.MoteurProduction);
  const PE = () => (enNode ? require('./moteur/periode.js') : root.OrlyPeriode);
  const IND = () => (enNode ? require('./moteur/indicateurs.js') : root.OrlyIndicateurs);
  const REP = () => (enNode ? require('./moteur/reponses.js') : root.OrlyReponses);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const JOUR = 1440, EPS = 1e-9;
  const fini = x => Number.isFinite(x);

  /* ---- les mots et les nombres ------------------------------------------------------ */

  /** Un nombre de personnes : entier tel quel, sinon une décimale, à la française. */
  const nombre = x => (!fini(x) ? '—' : Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : (Math.round(x * 10) / 10).toFixed(1).replace('.', ','));
  const pluriel = (n, un, plusieurs) => nombre(n) + ' ' + (Math.abs(n) >= 2 ? plusieurs : un);
  const heure = t => (fini(t) ? P().hhmm(t) : '—');
  const duree = m => P().dureeLisible(m);
  const signe = x => (x > EPS ? '+' : x < -EPS ? '−' : '') + nombre(Math.abs(x));
  /** Ce qu'une équipe attendait avant son premier lot, en mots : la mise à disposition nommée, avec son heure ; l'amont nommé. */
  function motsDeLAttendu(a) {
    if (!a) return '';
    if (a.quoi === 'ouverture') return 'attend l’ouverture de ' + (a.nom || 'la mise à disposition') + ', à ' + heure(a.a);
    if (a.quoi === 'amont') return 'attend ' + (a.nom || 'son amont') + ', jusqu’à ' + heure(a.a);
    return 'attend son matériel';
  }
  /** La cause d'un service qui coince, en mots. */
  function motsDeLaCause(c) {
    if (!c) return '';
    if (c.code === 'ouverture' || c.code === 'amont') return motsDeLAttendu({ quoi: c.code, nom: c.nom, a: c.a });
    if (c.code === 'materiel') return 'ses arrivages attendent leur matériel';
    if (c.code === 'limite') return 'finit dans son horaire, mais après la limite d’une commande ou d’un vol';
    if (c.code === 'aval') return 'ses lots finissent avant la limite : la commande ou le vol prend son retard en aval';
    if (c.code === 'presences') return 'ses équipes partent à la fin de leur présence : personne ne reste pour finir, ce qui n’est pas lavé passe au lendemain';
    return 'la charge du jour ne tient pas dans l’horaire';
  }
  /** Pourquoi un reste fait coincer la plonge (correction 19 b) : la première équipe du lendemain ne l'absorbe pas. */
  const PLUS_QUE_LE_MATIN = 'plus que l’équipe du matin ne peut en laver pendant sa présence';
  /** « 2 vols (2 h de lavage) » : ce qu'une plonge laisse à laver le lendemain (évolution 18). */
  const motsDuLendemain = x => pluriel(x.vols, 'vol', 'vols') + ' (' + duree(x.minutes) + ' de lavage)';
  /** « l'équipe … finit à hh:mm pour hh:mm » : l'équipe qui dépasse, avec sa propre fin et son propre horaire. */
  const motsDeLEquipe = e => 'l’équipe ' + e.nom + ' finit à ' + heure(e.fin) + ' pour ' + heure(e.finHoraire);
  /**
   * Ce qui fait qu'un service coince : son dépassement, ce qu'il fait partir en retard. `sujet` : « il » dans une
   * phrase. `avecEquipe` : nomme aussi l'équipe qui dépasse (la carte « Où ça coince »).
   */
  function consequences(g, sujet, avecEquipe) {
    const QUART = REP().DEPASSEMENT_MIN, l = [];
    if (g.depasse >= QUART - EPS) l.push((sujet ? sujet + ' ' : '') + 'finit ' + duree(g.depasse) + ' après son horaire' + (avecEquipe && g.equipe ? ' : ' + motsDeLEquipe(g.equipe) : ''));
    if (g.enRetard > 0) l.push(l.length ? 'fait partir ' + pluriel(g.enRetard, 'commande ou vol', 'commandes ou vols') + ' en retard'
      : pluriel(g.enRetard, 'commande ou vol part', 'commandes ou vols partent') + ' en retard par ses lots');
    // Une plonge par vol (évolution 18) : ce qu'elle laisse à laver le lendemain — et pourquoi elle en coince (correction 19 b :
    // un goulot ne porte ce reste que si la première équipe du lendemain ne peut pas l'absorber).
    if (g.lendemain && g.lendemain.vols > 0) l.push((!l.length && sujet ? sujet + ' ' : '') + 'laisse ' + pluriel(g.lendemain.vols, 'vol', 'vols') + ' à laver le lendemain, ' + PLUS_QUE_LE_MATIN);
    return l.length > 2 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l.join(' et ');
  }

  /** Les vols et les commandes des exceptions, comptés une fois chacun. Un départ fixe (`fixe`, évolution 27 c) compte
   *  parmi les commandes, pas parmi les vols. `jamais` (évolution 54 c) : parmi les vols, ceux que le handling ne charge
   *  jamais (leur commande n'arrive jamais, son poste finit avant…) — ils ne sont pas « en retard » ; `jamaisPrets`, s'il
   *  y en a : ceux qu'aucun handling ne charge et dont une commande n'est jamais finie. */
  function compteRetards(exceptions) {
    const deVol = x => x.type !== 'commande-en-retard';
    const vols = new Set(exceptions.filter(x => deVol(x) && !x.fixe).map(x => x.id)), fixes = new Set(exceptions.filter(x => deVol(x) && x.fixe).map(x => x.id));
    const ids = type => new Set(exceptions.filter(x => x.type === type && !x.fixe).map(x => x.id)), jamais = ids('vol-pas-charge'), prets = ids('vol-pas-pret');
    return { vols: vols.size, commandes: exceptions.filter(x => !deVol(x)).length + fixes.size, jamais: jamais.size, ...(prets.size ? { jamaisPrets: prets.size } : {}) };
  }
  /** Les vols en retard, hors ceux qui ne partent jamais chargés ou prêts (évolution 54 c), et les commandes, en mots. */
  const volsEnRetard = n => n.vols - (n.jamais || 0) - (n.jamaisPrets || 0);
  const enRetardSeuls = n => { const tard = volsEnRetard(n);
    return [tard ? pluriel(tard, 'vol', 'vols') : null, n.commandes ? pluriel(n.commandes, 'commande', 'commandes') : null].filter(Boolean); };
  /** Évolution 54 (c) : ce qui part en retard, puis les vols jamais chargés (et jamais prêts) — « 2 vols et 1 commande en
   *  retard, 1 vol jamais chargé » ; sans eux, les mots d'avant. Rien : null. */
  function enRetardEtJamais(n) {
    const qui = enRetardSeuls(n), l = [qui.length ? qui.join(' et ') + ' en retard' : null, n.jamais ? pluriel(n.jamais, 'vol jamais chargé', 'vols jamais chargés') : null,
      n.jamaisPrets ? pluriel(n.jamaisPrets, 'vol jamais prêt', 'vols jamais prêts') : null].filter(Boolean);
    return l.length ? l.join(', ') : null;
  }
  /**
   * Le nombre de vols affiché ne compte pas les départs des commandes fixes (évolution 27 c) : `fixes`, leurs identifiants
   * (compagnies.js, `idsDesDepartsFixes`). Les comptes se refont sans eux, par la même fonction (moteur/reponses.js) — une
   * commande fixe n'a pas d'avion ; leurs exceptions restent dans la liste, marquées `fixe`, et comptent parmi les
   * commandes. Sans départ fixe, les réponses telles quelles.
   */
  function sansDepartsFixes(rep, r, fixes) {
    const f = fixes instanceof Set ? fixes : new Set(fixes || []);
    if (!rep || !f.size) return rep;
    const vols = (r && r.vols) || [];
    return { ...rep,
      comptes: vols.some(v => f.has(String(v.id))) ? REP().comptes({ ...r, vols: vols.filter(v => !f.has(String(v.id))) }) : rep.comptes,
      exceptions: (rep.exceptions || []).map(x => (x.type !== 'commande-en-retard' && f.has(String(x.id)) ? { ...x, fixe: true } : x)) };
  }

  /**
   * En tête : deux phrases — combien de personnes ; où ça coince et ce qui part en retard. Une troisième quand une
   * politique d'effectif est gardée (évolution 17 c) : ce que l'unité mettrait d'après les heures réelles, `prevu` =
   * { prevu, p10, p90 } du total de l'unité (moteur/calage-periode.js), en personnes entières.
   */
  function phrases(rep, prevu) {
    const t = rep.personnes.total;
    // Les postes fixes (permanents, appui, handling) ne comptent pas dans « il faut » : la phrase dit combien ils sont (correction 17 c).
    // Hors du besoin : les postes fixes, et les équipes dont le besoin ne se mesure pas (correction 18 a).
    const hors = t.fixes > EPS ? ', dont ' + nombre(t.fixes) + ' en ' + motsHorsBesoin(t.fixes, t.nonMesures) : '';
    const un = 'Il faut ' + pluriel(t.besoin, 'personne', 'personnes') + ', ' + nombre(t.presents) + (t.presents >= 2 ? ' sont présentes' : ' est présente') + hors + '.';
    const g = rep.coince.goulot, n = compteRetards(rep.exceptions), autres = ((rep.coince.goulots || []).length || (g ? 1 : 0)) - 1;
    // Le goulot dit son jour de travail comme sa ligne du tableau (correction 17 a), et ce qui en fait un goulot (correction 18 a) :
    // « Cuisine (veille) coince : il finit 40 min après son horaire ».
    const mot = g ? motDuGoulot(rep.coince) : null;
    const coince = g ? g.nom + (mot ? ' (' + mot + ')' : '') + ' coince : ' + consequences(g, 'il')
      + (autres > 0 ? ' (et ' + pluriel(autres, 'autre service', 'autres services') + ')' : '') : 'Rien ne coince';
    // Évolution 54 (c) : un vol jamais chargé ne « part » pas en retard : il est dit à part.
    const qui = enRetardSeuls(n), jamaisDit = (k, mot) => (k ? pluriel(k, 'vol n’est', 'vols ne sont') + ' jamais ' + mot + (k >= 2 ? 's' : '') : '');
    const jamais = [jamaisDit(n.jamais, 'chargé'), jamaisDit(n.jamaisPrets, 'prêt')].filter(Boolean).join(' ; ');
    const enRetard = qui.length ? qui.join(' et ') + (volsEnRetard(n) + n.commandes >= 2 ? ' partent en retard' : ' part en retard') : '';
    const retard = [enRetard, jamais].filter(Boolean).join(' ; ') || 'rien ne part en retard';
    const entier = x => nombre(Math.max(0, Math.round(x)));
    const mis = prevu && [prevu.prevu, prevu.p10, prevu.p90].every(Number.isFinite)
      ? 'D’après les heures réelles, l’unité mettrait ' + pluriel(Math.max(0, Math.round(prevu.prevu)), 'personne', 'personnes') + ' (de ' + entier(prevu.p10) + ' à ' + entier(prevu.p90) + ').' : null;
    return [un, coince + ' ; ' + retard + '.'].concat(mis ? [mis] : []);
  }

  /** « postes fixes », « postes non mesurés », ou les deux : ce qui ne compte pas dans le besoin. */
  function motsHorsBesoin(fixes, nonMesures) {
    const nm = nonMesures > EPS, fx = fixes - (nonMesures || 0) > EPS, s = fixes >= 2;
    if (nm && fx) return 'postes fixes ou non mesurés';
    if (nm) return s ? 'postes non mesurés' : 'poste non mesuré';
    return s ? 'postes fixes' : 'poste fixe';
  }

  /* ---- « Les services » ----------------------------------------------------------- */

  /** Le jour de travail, en mots : « J−2 », « veille », « jour des vols », « J+1 » (moteur/reponses.js). */
  const motDuJour = j => REP().motDuJour(j);
  const cleDe = s => s.service + '|' + s.jour;
  /**
   * Le mot du jour du goulot, celui de sa ligne : toujours hors du jour des vols ; « jour des vols » quand son service a
   * d'autres lignes ; sinon rien (une journée où le service ne travaille que le jour des vols se lit comme avant).
   */
  const motDuGoulot = c => (c && c.goulot ? REP().motDeLaLigne({ service: c.goulot.service, jour: c.goulot.jour || 0 }, c.services || []) : null);

  /**
   * Les lignes du tableau, dans l'ordre du chemin (`ordre` : les services de l'amont vers l'aval), une par service et
   * jour de travail ; chacune a sa file, sa fin et ses heures sup (réponses 2 et 3, par service et jour : correction 17 a),
   * et dit son jour (`mot`) : toujours hors du jour des vols ; le jour des vols, quand le service a plusieurs lignes. Une
   * ligne sans personne ni besoin ni travail ne s'affiche pas.
   */
  function lignes(rep, ordre) {
    const rang = id => { const i = (ordre || []).indexOf(id); return i < 0 ? Infinity : i; };
    const coince = new Map(rep.coince.services.map(s => [cleDe(s), s])), fins = new Map(rep.fins.services.map(s => [cleDe(s), s]));
    const sans = new Map(((rep.sansTravail || {}).services || []).map(s => [cleDe(s), s]));
    const vivantes = rep.personnes.services.filter(s => s.presents > EPS || s.besoin > 0 || (fins.get(cleDe(s)) || {}).fin != null)
      .slice().sort((p, q) => rang(p.service) - rang(q.service) || String(p.service).localeCompare(String(q.service)) || p.jour - q.jour);
    return vivantes.map(s => ({ ...s, mot: REP().motDeLaLigne(s, vivantes), coince: coince.get(cleDe(s)) || null, fin: fins.get(cleDe(s)) || null, sans: sans.get(cleDe(s)) || null }));
  }

  /**
   * Les tons de statut d'une ligne : seulement ce qui passe son seuil (l'écart, l'attente d'un arrivage, l'occupation) ; la
   * fin, seulement si le dépassement atteint le quart d'heure (une règle fixe, correction 18 a) ; jamais le rouge.
   */
  function tons(l, seuils) {
    return { ecart: l.signale ? 'attente' : null,
      attente: l.coince && l.coince.attenteMax && l.coince.attenteMax.minutes > seuils.attenteLot + EPS ? 'attente' : null,
      occupation: fini(l.occupation) && l.occupation * 100 > seuils.occupation + EPS ? 'attente' : null,
      // … ou si la plonge laisse à laver le lendemain plus que le matin ne peut en absorber (évolution 18, correction 19 b) :
      // c'est ce qui la fait coincer. Un reste absorbé s'affiche sans couleur : le fonctionnement ordinaire.
      fin: (l.fin && l.fin.depasse >= REP().DEPASSEMENT_MIN - EPS) || (l.coince && l.coince.lendemain && !l.coince.lendemain.absorbe) ? 'attente' : null };
  }

  const ICONE = () => (root.OrlyIcones ? root.OrlyIcones.ico('alerte') : '');
  /** Une case au-delà de son seuil : sa couleur, une icône et des mots, jamais la couleur seule. */
  const marque = (ton, texte, mot = 'au-delà du seuil : ') => (ton ? ' data-ton="' + ton + '"' : '') + '>' + (ton ? ICONE() + '<span class="sr-only">' + mot + '</span>' : '') + texte;

  /** L'écart, sa barre centrée sur zéro (`max` : le plus grand écart du tableau, en valeur absolue). */
  function caseEcart(l, ton, max) {
    if (l.fixe || !fini(l.ecart)) return '<td class="num sy-ecart sy-vide">—</td>';
    const part = max > EPS ? Math.min(1, Math.abs(l.ecart) / max) * 50 : 0, cote = l.ecart < 0 ? 'right:50%' : 'left:50%';
    const barre = '<span class="sy-ecart-barre" aria-hidden="true"><i style="' + cote + ';width:' + part.toFixed(1) + '%"></i></span>';
    return '<td class="num sy-ecart"' + marque(ton, '<span class="sy-v">' + esc(signe(l.ecart)) + '</span>' + barre) + '</td>';
  }
  /** L'occupation, sa barre de 0 à 100 %. */
  function caseOccupation(l, ton) {
    if (!fini(l.occupation)) return '<td class="num sy-vide">—</td>';
    // Évolution 55 (g) : un service dont aucune équipe ne compte de temps (effectif constant) n'a pas d'occupation à
    // dire : « — », pas « 0 % ». L'affichage seulement : les indicateurs ne changent pas.
    if (l.nonMesure && !(l.occupation > EPS)) return '<td class="num sy-vide" title="Aucun temps compté pour ses équipes : leur effectif est constant.">—</td>';
    const pc = Math.round(l.occupation * 100);
    return '<td class="num sy-occ"' + marque(ton, '<span class="sy-v">' + pc + ' %</span><span class="sy-occ-barre" aria-hidden="true"><i style="width:'
      + Math.min(100, pc) + '%"></i></span>') + '</td>';
  }
  // Au travail au plus / présents ; une équipe sans travail mesuré (une mise à disposition) : « — / présents ».
  const moitie = m => (m && fini(m.presents) ? '<span class="sy-v">' + esc(fini(m.auTravail) ? nombre(m.auTravail) : '—') + '</span><span class="sy-sur"> / ' + esc(nombre(m.presents)) + '</span>' : '—');

  /**
   * Le besoin d'une ligne (correction 17 c) : « fixe » pour un service permanent, d'appui ou un handling, sans besoin calculé
   * depuis une charge ; sinon son besoin, et ce qu'il a de postes fixes à côté.
   */
  function caseBesoin(l) {
    if (l.fixe) return '<td class="num sy-fixe" title="Un poste fixe : pas de besoin calculé depuis une charge, pas d’écart ; il ne compte pas dans « Il faut ».">fixe</td>';
    // Toutes ses équipes ont un besoin qui ne se mesure pas (pas de travail au barème) : « non mesuré », sans écart (correction 18 a).
    if (l.nonMesure) return '<td class="num sy-fixe" title="Un besoin qui ne se mesure pas : aucun temps par vol pour ses équipes ; il ne compte pas dans « Il faut ».">non mesuré</td>';
    const nm = l.nonMesures > EPS, fx = l.fixes - (l.nonMesures || 0) > EPS, s = l.fixes >= 2;
    const mots = nm && fx ? ' fixes ou non mesurés' : nm ? (s ? ' non mesurés' : ' non mesuré') : (s ? ' fixes' : ' fixe');
    return '<td class="num">' + esc(nombre(l.besoin)) + (l.fixes > EPS ? '<small>+ ' + esc(nombre(l.fixes)) + mots + '</small>' : '') + '</td>';
  }
  /* ---- le robot à shifts et l'aide de son temps libre (évolution 47 d) ------------------------------------------ */

  /** « matin », « après-midi » : le nom d'un shift dans une phrase (un sigle garde ses capitales), comme au Planning. */
  const minuscule = n => (n.length > 1 && n[1] !== n[1].toUpperCase() ? n.charAt(0).toLocaleLowerCase('fr') + n.slice(1) : n);
  /** Les vues du résultat (`r`) des équipes d'une ligne (ses `equipes`, par leur identifiant). */
  const vuesDe = (l, r) => { const ids = new Set((l.equipes || []).map(e => e.id)); return ((r && r.ateliers) || []).filter(v => ids.has(v.id)); };
  /**
   * Les équipes à shifts d'une ligne, chacune : { nom, shifts: « matin 4 · après-midi 6 », finie (l'heure où sa ligne a
   * fini, ou null) } — dans l'ordre de leurs shifts.
   */
  function robotsAShifts(l, r) {
    const groupes = new Map();
    for (const v of vuesDe(l, r).filter(x => x.shift)) {
      const g = groupes.get(v.shift.equipe) || { nom: v.shift.nomEquipe, vues: [] };
      g.vues.push(v); groupes.set(v.shift.equipe, g);
    }
    return [...groupes.values()].map(g => {
      const vues = g.vues.sort((p, q) => p.shift.rang - q.shift.rang), finie = vues.map(v => v.ligneFinie).find(fini);
      return { nom: g.nom, shifts: vues.map(v => minuscule(String(v.shift.nom)) + ' ' + nombre(v.personnes)).join(' · '),
        finie: fini(finie) ? finie : null };
    });
  }
  /** L'aide qu'une vue reçoit du temps libre des robots à shifts : { personnes (au plus en même temps), des }, ou null. */
  function aideDesShifts(v, r) {
    const shifts = new Set(((r && r.ateliers) || []).filter(x => x.shift).map(x => x.id));
    const x = (v.aidesRecues || []).filter(h => shifts.has(h.de) && fini(h.debut) && fini(h.fin) && h.fin > h.debut + EPS);
    if (!x.length) return null;
    const pts = x.flatMap(h => [[h.debut, 1], [h.fin, -1]]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    let n = 0, m = 0;
    for (const [, d] of pts) { n += d; m = Math.max(m, n); }
    return { personnes: m, des: Math.min(...x.map(h => h.debut)) };
  }
  /** « sans le robot » ; l'aide prévue de deux robots ou plus : « sans l'aide ». */
  const motSansAide = e => ((((e && e.aidePrevue) || {}).equipes || []).length > 1 ? 'sans l’aide' : 'sans le robot');
  /**
   * Les équipes aidées d'une ligne : { nom, personnes, sansAide (ou null), mot, recue ({ personnes, des } ou null) } — celles
   * dont l'effectif calculé compte l'aide prévue des robots (`r.effectifs`), et celles qui en reçoivent.
   */
  function equipesAidees(l, r) {
    return vuesDe(l, r).map(v => {
      const e = (r.effectifs || {})[v.id], sansAide = e && Number.isInteger(e.sansAide) && e.sansAide > (+v.personnes || 0) ? e.sansAide : null;
      return { id: v.id, nom: v.nom, personnes: +v.personnes || 0, sansAide, mot: motSansAide(e), recue: aideDesShifts(v, r) };
    }).filter(x => x.sansAide !== null || x.recue);
  }
  /** Sous les présents d'une ligne : ses shifts (« matin 4 · après-midi 6 ») ; ses équipes aidées (« 5 pers. (6 sans le robot) », « reçoit 6 pers. dès 15:25 »). */
  function motsDesShifts(l, r) {
    if (!r) return '';
    const robots = robotsAShifts(l, r), aidees = equipesAidees(l, r), plusieurs = (l.equipes || []).length > 1;
    return robots.map(g => '<small class="sy-shifts">' + esc((robots.length > 1 ? g.nom + ' : ' : '') + g.shifts) + '</small>').join('')
      + aidees.map(x => '<small class="sy-aidee">' + esc((plusieurs ? x.nom + ' ' : '') + (x.sansAide !== null ? nombre(x.personnes) + ' pers. (' + nombre(x.sansAide) + ' ' + x.mot + ')' : ''))
        + (x.recue ? (x.sansAide !== null ? ' · ' : '') + esc('reçoit ' + nombre(x.recue.personnes) + ' pers. dès ' + heure(x.recue.des)) : '') + '</small>').join('');
  }
  /** Sous la fin d'une ligne : « ligne finie à 15:25 », l'heure où la ligne d'un robot à shifts a fini. */
  function motsDeLaLigneFinie(l, r) {
    if (!r) return '';
    const robots = robotsAShifts(l, r).filter(g => g.finie !== null);
    return robots.map(g => '<small class="sy-finie">' + esc((robots.length > 1 ? g.nom + ' : ' : '') + 'ligne finie à ' + heure(g.finie)) + '</small>').join('');
  }
  /**
   * Les présents de l'unité sans l'aide des robots (en équivalents temps plein) : ceux d'une équipe aidée comptés avec son
   * effectif sans l'aide prévue. Null si aucune équipe n'en compte.
   */
  function presentsSansAide(rep, r) {
    if (!r || !r.effectifs) return null;
    let plus = 0, mots = new Set();
    for (const s of rep.personnes.services) for (const e of s.equipes || []) {
      const x = r.effectifs[e.id], v = (r.ateliers || []).find(y => y.id === e.id), n = v ? +v.personnes || 0 : 0;
      if (!x || !Number.isInteger(x.sansAide) || !(x.sansAide > n) || !(n > 0)) continue;
      plus += (x.sansAide - n) * (+e.presents || 0) / n; mots.add(motSansAide(x));
    }
    return plus > EPS ? { presents: Math.round((rep.personnes.total.presents + plus) * 10) / 10, mot: mots.size > 1 ? 'sans l’aide' : [...mots][0] } : null;
  }

  /** Les présents d'une ligne ; un handling à chauffeurs le dit : ce sont eux que comptent aussi le matin et l'après-midi. */
  const casePresents = (l, r) => '<td class="num">' + esc(nombre(l.presents)) + (l.chauffeurs ? '<small>chauffeurs</small>' : '') + motsDesShifts(l, r) + '</td>';
  /** Ce qui n'est pas compté, ligne par ligne : les personnes saisies à l'équipe d'un handling à chauffeurs. */
  const horsCompte = ls => ls.filter(l => l.chauffeurs && l.horsCompte > EPS).map(l => l.nom + ' : les présents sont ses chauffeurs ; '
    + (l.horsCompte >= 2 ? 'les ' + nombre(l.horsCompte) + ' personnes saisies à l’équipe ne sont pas comptées.' : 'la personne saisie à l’équipe n’est pas comptée.'));

  /** Le pic au travail d'une ligne (évolution 29 a : dans son panneau) : « 3 à 07:15 », ou « — ». */
  const picDe = l => (l.pic && l.pic.personnes > 0 ? '<span class="sy-v">' + esc(nombre(l.pic.personnes)) + '</span><span class="sy-sur"> à ' + esc(heure(l.pic.a)) + '</span>' : '—');
  /**
   * Les personnes sans travail d'une ligne (correction 18 a) : les heures (personnes × heures) et leur part de la présence,
   * avec une barre, sans couleur d'alerte ; une attente de l'ouverture d'une mise à disposition se lit à côté. `detail` : les
   * trois moments et ce que l'équipe attendait — le survol d'avant, écrit en clair dans le panneau du service (évolution 29 a).
   */
  function sansTravail(l) {
    const s = l.sans;
    if (!s || !fini(s.minutes)) return { html: '—', detail: '' };
    const pc = fini(s.part) ? Math.round(s.part * 100) : null, attendus = (s.attendait || []).map(motsDeLAttendu);
    const detail = 'Des personnes sont sans travail — avant le premier lot : ' + duree(s.avant) + ' ; entre deux lots : ' + duree(s.entre) + ' ; après le dernier lot : ' + duree(s.apres)
      + ' (personnes × heures).' + (attendus.length ? ' Avant le premier lot : ' + attendus.join(' ; ') + '.' : '');
    const ouverture = (s.attendait || []).find(a => a.quoi === 'ouverture');
    return { detail, html: '<span class="sy-v">' + esc(duree(s.minutes)) + '</span>' + (pc === null ? '' : '<span class="sy-sur"> · ' + pc + ' %</span>'
      + '<span class="sy-sans-barre" aria-hidden="true"><i style="width:' + Math.min(100, pc) + '%"></i></span>')
      + (ouverture ? '<small class="sy-attend">' + esc(motsDeLAttendu(ouverture)) + '</small>' : '') };
  }
  /**
   * L'attente d'un arrivage (correction 18 a) : le nombre d'arrivages du jour, puis l'attente la plus longue et son heure ;
   * « — » si aucun n'a attendu ; la couleur de statut au-delà du seuil d'attente (`ton`). `detail` : le survol d'avant, en clair.
   */
  function arrivage(l, ton) {
    const c = l.coince;
    if (!c || !fini(c.arrivages)) return { html: '—', detail: '', ton: null };
    const a = c.attenteMax, n = '<span class="sy-v">' + esc(pluriel(c.arrivages, 'arrivage', 'arrivages')) + '</span>';
    const detail = a ? 'Un arrivage attend ' + duree(a.minutes) + ', de ' + heure(a.de) + ' à ' + heure(a.a) + ' (' + pluriel(a.lots, 'lot', 'lots') + ', dont ' + P().enClair(a.lot || '') + ')'
      + (c.file ? ' ; jusqu’à ' + pluriel(c.file.arrivages, 'arrivage attend', 'arrivages attendent') + ' en même temps, à ' + heure(c.file.a) : '') + '.' : 'Aucun arrivage n’a attendu.';
    return { ton, detail, html: (ton ? ICONE() + '<span class="sr-only">au-delà du seuil : </span>' : '') + n + '<small>' + (a ? esc(duree(a.minutes)) + ' à ' + esc(heure(a.de)) : '—') + '</small>' };
  }
  /**
   * La case de la fin d'une ligne : la fin de son service ce jour de travail-là ; dessous, l'horaire de ses équipes qui
   * travaillent — ou, quand une équipe dépasse, cette équipe, avec sa propre fin et son propre horaire — puis ses heures sup
   * (personnes × heures), dans la même case : le tableau tient sur la largeur d'un écran de 1 366 px.
   */
  function caseDeLaFin(l, ton, r) {
    const f = l.fin, e = f && f.equipeQuiDepasse;
    // Évolution 55 (h) : une ligne sans horaire (un handling 24 h/24 sans créneaux) dit encore l'équipe qui dépasse, et
    // « jamais fini » quand ses équipes travaillent sans finir.
    const sous = !f ? '' : e ? '<small class="sy-depasse">' + esc(motsDeLEquipe(e)) + '</small>' : f.finHoraire != null ? '<small>horaire ' + esc(heure(f.finHoraire)) + '</small>' : '';
    const fin = f && f.fin != null ? '<span class="sy-v">' + esc(heure(f.fin)) + '</span>' + sous
      : f && (f.finHoraire != null || (f.equipes || []).length) ? '<span class="sy-sur">jamais fini</span>' : '—';
    const hs = f && f.heuresSup.total > EPS ? '<small class="sy-hs" title="Heures sup, en personnes × heures">heures sup ' + esc(duree(f.heuresSup.total)) + '</small>' : '';
    // La plonge par vol (évolution 18) : ce qu'elle laisse à laver le lendemain — les vols de la fin de journée, et leur temps de lavage.
    const x = l.coince && l.coince.lendemain;
    // Correction 19 (b) : le reste s'affiche toujours ; il n'est une alerte que si la première équipe du lendemain ne peut pas
    // l'absorber pendant sa présence.
    const reste = x ? '<small class="sy-lendemain" title="Les vols qui ne sont pas propres à la fin de la journée : ils sont lavés le lendemain, d’abord ; un lavage arrêté, pour sa seule durée restante. '
      + (x.absorbe ? 'L’équipe du matin les lave pendant sa présence : le fonctionnement ordinaire.' : 'C’est ' + PLUS_QUE_LE_MATIN + ' : la plonge coince.') + '">reste à laver le lendemain : '
      + esc(motsDuLendemain(x)) + '</small>' : '';
    // La ligne d'un robot (évolution 21) : qui a avancé le travail de l'équipe suivante, et de combien de vols.
    const avances = new Map();
    for (const c of (f && f.avances) || []) for (const p of c.parts) if (p.avance) { const k = p.nom + '\u0000' + c.equipe.nom; avances.set(k, (avances.get(k) || 0) + p.vols); }
    const relais = [...avances].map(([k, n]) => { const [qui, pour] = k.split('\u0000'); return '<small class="sy-avance" title="Sur la ligne du robot, une équipe qui a fini ses commandes avance celles de la suivante, vol par vol.">'
      + esc(qui) + ' avance ' + n + (n > 1 ? ' vols' : ' vol') + ' de ' + esc(pour) + '</small>'; }).join('');
    // Signalée pour ce seul reste, la case n'a pas de seuil à dépasser : un lecteur d'écran entend « à signaler ».
    const depasse = f && f.depasse >= REP().DEPASSEMENT_MIN - EPS;
    return '<td class="sy-fin"' + marque(ton, fin + hs + reste + relais + motsDeLaLigneFinie(l, r), x && !x.absorbe && !depasse ? 'à signaler : ' : undefined) + '</td>';
  }

  /** Les colonnes du tableau « Service par service » (évolution 29 a) : huit, dans cet ordre (la charte, règle 8). */
  const COLONNES = ['Service', 'Besoin', 'Présents', 'Écart', 'Matin', 'Après-midi', 'Occupation', 'Fin et heures sup'];
  /**
   * Le tableau « Service par service » (évolution 29 a) : huit colonnes, une rangée par service et jour de travail, de
   * l'amont vers l'aval. Le pic au travail, les personnes sans travail et l'attente d'un arrivage ont quitté la rangée : ils
   * se lisent dans le panneau du service, qu'ouvre un clic (ou Entrée) sur la rangée. L'aide passe derrière son « ? ».
   */
  function tableau(rep, ordre, r) {
    const ls = lignes(rep, ordre), max = Math.max(0, ...ls.map(l => Math.abs(l.ecart)));
    if (!ls.length) return '<p class="mini-note">Aucun service n’a de personne ni de travail ce jour-là.</p>';
    const jour = mot => (mot ? ' <span class="sy-jour">' + esc(mot) + '</span>' : '');
    const ligne = l => {
      const t = tons(l, rep.seuils);
      return '<tr data-service="' + esc(l.service) + '" data-jour="' + l.jour + '" tabindex="0" aria-controls="sy-panneau"><th scope="row"><span class="sy-nom">' + esc(l.nom) + '</span>' + jour(l.mot)
        + '<span class="sr-only"> : ouvrir son détail</span></th>'
        + caseBesoin(l) + casePresents(l, r) + caseEcart(l, t.ecart, max)
        + '<td class="num">' + moitie(l.matin) + '</td><td class="num">' + moitie(l.apresMidi) + '</td>'
        + caseOccupation(l, t.occupation) + caseDeLaFin(l, t.fin, r) + '</tr>';
    };
    const titres = { Matin: 'Avant 13:00 du jour de travail : au travail au plus / présents', 'Après-midi': 'À partir de 13:00 : au travail au plus / présents',
      'Fin et heures sup': 'La fin du dernier lot ; dessous, l’horaire des équipes qui travaillent ce jour-là (ou l’équipe qui le dépasse), puis les heures sup, en personnes × heures' };
    return '<div class="table-scroll sy-cadre"><table class="svc-table sy-table"><caption class="sr-only">Service par service, de l’amont vers l’aval</caption><thead><tr>'
      + COLONNES.map((c, i) => '<th scope="col"' + (i && c !== 'Fin et heures sup' ? ' class="num"' : '') + (titres[c] ? ' title="' + esc(titres[c]) + '"' : '') + '>' + esc(c) + '</th>').join('')
      + '</tr></thead><tbody>' + ls.map(ligne).join('') + '</tbody></table></div>';
  }
  /** L'aide du tableau (évolution 23 g, puis 29 a : derrière son « ? », dans le panneau) ; ses phrases ne changent pas. */
  function aideDuTableau(rep, ls) {
    return '<p class="mini-note sy-legende">Besoin : la charge du jour ÷ un poste, arrondie au service ; « fixe » : une mise à disposition, un service d’appui ou un handling, '
      + 'sans besoin calculé (il ne compte pas dans « Il faut »). Présents en équivalents temps plein. Matin et après-midi : au travail au plus / présents. '
      + 'Personnes sans travail : les heures (personnes × heures) et leur part de la présence ; au survol, avant le premier lot, entre deux lots, après le dernier. '
      + 'Un arrivage : les lots livrés ensemble ; il attend de sa livraison au début de son premier lot — les lots suivants sont à faire, dans l’ordre de travail. '
      + 'En couleur : il manque au moins ' + esc(pluriel(rep.seuils.ecartPersonnes, 'personne', 'personnes')) + ' (un surplus n’est pas une alerte), un arrivage qui attend plus de '
      + esc(duree(rep.seuils.attenteLot)) + ', une occupation de plus de ' + esc(nombre(rep.seuils.occupation)) + ' %, une fin au moins un quart d’heure après l’horaire — celui des équipes qui travaillent ce jour-là ; l’équipe qui dépasse est nommée, avec sa fin et son horaire.'
      // Évolution 18, correction 19 (b) : le reste du lendemain d'une plonge — la note le dit quand il y en a un.
      + (ls.some(l => l.coince && l.coince.lendemain) ? ' Reste à laver le lendemain : personne ne reste en heures sup, les vols du soir sont lavés le lendemain, d’abord — le fonctionnement ordinaire, sans couleur ; signalé seulement s’il y en a '
        + PLUS_QUE_LE_MATIN + '.' : '') + '</p>'
      + '<p class="mini-note sy-explique-occ">Occupation : la part du temps de présence couverte par le travail compté aux temps par vol. Elle dépend des temps par vol et des effectifs réglés.</p>'
      + '<p class="mini-note">Un clic sur une rangée, ou Entrée, ouvre son service dans ce panneau : son pic au travail, ses personnes sans travail, l’attente de ses arrivages.</p>';
  }
  /** Le tableau du panneau « Tout le détail » : par service, ce que les rangées ne montrent plus. */
  function tableauDuDetail(rep, ls) {
    if (!ls.length) return '';
    return '<div class="table-scroll"><table class="svc-table sy-p-table"><caption class="sr-only">Par service : le pic, les personnes sans travail, l’attente d’un arrivage</caption><thead><tr>'
      + '<th scope="col">Service</th><th scope="col" class="num">Pic au travail</th><th scope="col" class="num">Personnes sans travail</th><th scope="col">Attente d’un arrivage</th></tr></thead><tbody>'
      + ls.map(l => { const a = arrivage(l, tons(l, rep.seuils).attente), sv = sansTravail(l);
        return '<tr data-sy-service="' + esc(l.service) + '" data-sy-jour="' + l.jour + '"><th scope="row">' + esc(l.nom) + (l.mot ? ' <span class="sy-jour">' + esc(l.mot) + '</span>' : '') + '</th>'
          + '<td class="num">' + picDe(l) + '</td><td class="num sy-sans' + (sv.detail ? '" title="' + esc(sv.detail) : ' sy-vide') + '">' + sv.html + '</td><td class="sy-arrivage' + (a.detail ? '' : ' sy-vide') + '"' + (a.ton ? ' data-ton="' + a.ton + '"' : '') + (a.detail ? ' title="' + esc(a.detail) + '"' : '') + '>' + a.html + '</td></tr>'; }).join('')
      + '</tbody></table></div>';
  }

  /* ---- la courbe de la journée ---------------------------------------------------- */

  /** Les créneaux de l'unité : ceux de chaque service, à leur jour (la veille avant 00:00), additionnés. */
  function creneauxDeLUnite(k) {
    const decale = s => {
      const c = s.creneaux; if (c.debut === null) return c;
      const d = s.jour * JOUR, out = { debut: c.debut + d };
      for (const m of IND().MESURES) out[m] = c[m] ? { debut: c[m].debut + d, valeurs: c[m].valeurs } : null;
      return out;
    };
    return PE().sommeDesCreneaux(k.services.map(decale));
  }
  /** Les départs des vols de la journée : { id, t }, dans l'ordre. */
  function departs(r) {
    const vus = new Map();
    for (const c of r.classes || []) for (const v of c.vols || []) if (fini(v.depart) && !vus.has(v.id)) vus.set(v.id, v.depart);
    return [...vus].map(([id, t]) => ({ id, t })).sort((p, q) => p.t - q.t || String(p.id).localeCompare(String(q.id)));
  }
  /** La valeur d'une série au créneau qui commence à `t`, 0 hors de la série. */
  const valeurA = (s, t, pas) => { if (!s) return 0; const i = Math.round((t - s.debut) / pas); return i >= 0 && i < s.valeurs.length ? s.valeurs[i] : 0; };

  /** Les points de la courbe : un par créneau de 15 min, de la première présence à la dernière ; et ses pics. */
  function points(c, pas) {
    if (c.debut === null) return { liste: [], pics: null };
    const fin = Math.max(...['presents', 'auTravail', 'enFile'].map(m => (c[m] ? c[m].debut + c[m].valeurs.length * pas : c.debut)));
    const liste = [];
    for (let t = c.debut; t < fin - EPS; t += pas) liste.push({ t, presents: valeurA(c.presents, t, pas), auTravail: valeurA(c.auTravail, t, pas), enFile: valeurA(c.enFile, t, pas) });
    const pic = m => liste.reduce((x, p) => (!x || p[m] > x[m] + EPS ? p : x), null);
    return { liste, pics: { presents: pic('presents'), auTravail: pic('auTravail'), enFile: pic('enFile') } };
  }

  /** La phrase qui décrit la courbe, pour qui ne la voit pas. */
  function decrire(pt, vols) {
    if (!pt.liste.length) return 'Personne n’est présent.';
    const p = pt.pics, bouts = [nombre(p.presents.presents) + ' présents au plus, à ' + heure(p.presents.t), nombre(p.auTravail.auTravail) + ' au travail au plus, à ' + heure(p.auTravail.t)];
    bouts.push(p.enFile.enFile > EPS ? nombre(p.enFile.enFile) + ' lots à faire au plus, à ' + heure(p.enFile.t) : 'aucun lot à faire');
    return 'La journée de l’unité : ' + bouts.join(', ') + ' ; ' + pluriel(vols.length, 'départ', 'départs') + '.';
  }

  const HAUT = 190, BANDE = 44, REPERES = 16, AXE = 22, MARGE_G = 40, MARGE_D = 12;
  /** Les traits de l'axe des heures : toutes les 1, 2, 3 ou 6 heures, pour qu'ils ne se touchent pas. */
  function graduations(t0, t1, largeur) {
    const pas = [60, 120, 180, 360].find(p => (largeur / ((t1 - t0) / p)) >= 72) || 720, out = [];
    for (let t = Math.ceil(t0 / pas) * pas; t <= t1; t += pas) out.push(t);
    return out;
  }
  /** Un escalier : un palier par créneau. */
  const escalier = (liste, m, x, y, pas) => liste.map((p, i) => (i ? 'L' : 'M') + x(p.t).toFixed(1) + ' ' + y(p[m]).toFixed(1) + 'L' + x(p.t + pas).toFixed(1) + ' ' + y(p[m]).toFixed(1)).join('');

  /** La courbe en SVG, `largeur` pixels : présents (trait), au travail (aire), lots à faire — prêts, pas commencés — (barres, à part), départs (repères). */
  function courbe(r, k, largeur, fixes) {
    const pas = IND().PAS, pt = points(creneauxDeLUnite(k), pas), vols = departs(r);
    // Le nombre de départs dit ne compte pas les départs fixes (évolution 27 c) ; leur repère reste.
    const f = fixes instanceof Set ? fixes : new Set(fixes || []), comptes = f.size ? vols.filter(v => !f.has(String(v.id))) : vols;
    if (!pt.liste.length) return '<p class="mini-note">Personne n’est présent : pas de courbe.</p>';
    // Évolution 29 (a) : la courbe se lit dans le panneau « Tout le détail », plus étroit que la page.
    const t0 = pt.liste[0].t, t1 = pt.liste[pt.liste.length - 1].t + pas, L = Math.max(240, Math.round(largeur));
    const x = t => MARGE_G + (t - t0) / (t1 - t0) * (L - MARGE_G - MARGE_D);
    const max = Math.max(1, pt.pics.presents.presents, pt.pics.auTravail.auTravail), y = v => 8 + (HAUT - 8) * (1 - v / max);
    const maxFile = Math.max(1, pt.pics.enFile.enFile), yb = HAUT + REPERES, H = HAUT + REPERES + BANDE + AXE;
    const ticks = graduations(t0, t1, L - MARGE_G - MARGE_D), echelle = [0, max / 2, max].map(v => Math.round(v));
    const aire = escalier(pt.liste, 'auTravail', x, y, pas) + 'L' + x(t1).toFixed(1) + ' ' + y(0).toFixed(1) + 'L' + x(t0).toFixed(1) + ' ' + y(0).toFixed(1) + 'Z';
    const barres = pt.liste.filter(p => p.enFile > EPS).map(p => {
      const h = Math.max(2, p.enFile / maxFile * (BANDE - 6));
      return '<rect class="ch-file" x="' + (x(p.t) + 1).toFixed(1) + '" y="' + (yb + BANDE - h).toFixed(1) + '" width="' + Math.max(1, x(p.t + pas) - x(p.t) - 2).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1"/>';
    }).join('');
    const reperes = vols.filter(v => v.t >= t0 && v.t <= t1).map(v => '<line class="sy-depart" x1="' + x(v.t).toFixed(1) + '" y1="' + (HAUT + 3) + '" x2="' + x(v.t).toFixed(1) + '" y2="' + (HAUT + REPERES - 3) + '"><title>'
      + esc(v.id + ' · départ ' + heure(v.t)) + '</title></line>').join('');
    return '<svg class="ds-graphique sy-courbe-svg" width="' + L + '" height="' + H + '" viewBox="0 0 ' + L + ' ' + H + '" role="img" aria-label="' + esc(decrire(pt, comptes)) + '"'
      + ' data-t0="' + t0 + '" data-t1="' + t1 + '" data-pas="' + pas + '" data-gauche="' + MARGE_G + '" data-droite="' + MARGE_D + '">'
      + echelle.map(v => '<line class="sy-grille" x1="' + MARGE_G + '" x2="' + (L - MARGE_D) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '"/><text class="sy-echelle" x="' + (MARGE_G - 6) + '" y="'
        + (y(v) + 4).toFixed(1) + '">' + v + '</text>').join('')
      + '<path class="ch-travail" d="' + aire + '"/><path class="ch-presents" d="' + escalier(pt.liste, 'presents', x, y, pas) + '"/>' + reperes
      + '<line class="sy-grille" x1="' + MARGE_G + '" x2="' + (L - MARGE_D) + '" y1="' + (yb + BANDE) + '" y2="' + (yb + BANDE) + '"/>' + barres
      + '<text class="sy-echelle" x="' + (MARGE_G - 6) + '" y="' + (yb + 12) + '">' + nombre(maxFile) + '</text>'
      + ticks.map(t => '<text class="sy-heure" x="' + x(t).toFixed(1) + '" y="' + (H - 6) + '">' + esc(heure(t)) + '</text>').join('')
      + '<line class="sy-curseur" x1="0" x2="0" y1="0" y2="' + (yb + BANDE) + '" hidden/></svg>';
  }

  /** La bulle d'un instant de la courbe : présents, au travail, lots à faire, et les départs du créneau. */
  function bulle(r, k, t) {
    const pas = IND().PAS, c = creneauxDeLUnite(k), d = Math.floor(t / pas) * pas, v = m => nombre(valeurA(c[m], d, pas));
    const partent = departs(r).filter(x => x.t >= d && x.t < d + pas).map(x => x.id);
    const n = m => valeurA(c[m], d, pas);
    return heure(d) + '–' + heure(d + pas) + ' : ' + pluriel(n('presents'), 'présent', 'présents') + ', ' + v('auTravail') + ' au travail, ' + pluriel(n('enFile'), 'lot', 'lots') + ' à faire'
      + (partent.length ? ' ; départ' + (partent.length > 1 ? 's' : '') + ' : ' + partent.join(', ') : '');
  }

  /* ---- les trois cartes ----------------------------------------------------------- */

  /**
   * « Où ça coince », sur les conséquences (correction 18 a) : les services qui finissent après leur horaire d'au moins un
   * quart d'heure, ou dont un lot fait partir une commande ou un vol en retard — trois au plus, rangés par heures sup puis
   * par cumul d'attente. Chacun dit son jour de travail, son dépassement, ce qu'il fait partir en retard, et sa cause.
   * Sinon, rien ne coince ; un arrivage qui attend au-delà du seuil reste nommé, sans en faire un goulot.
   */
  function carteCoince(rep) {
    const goulots = (rep.coince.goulots || (rep.coince.goulot ? [rep.coince.goulot] : [])), seuil = rep.seuils.attenteLot, QUART = REP().DEPASSEMENT_MIN;
    const badge = mot => (mot ? ' <span class="sy-jour">' + esc(mot) + '</span>' : ''), jourDe = x => badge(REP().motDeLaLigne({ service: x.service, jour: x.jour || 0 }, rep.coince.services));
    if (!goulots.length) {
      // Les lignes où un arrivage attend plus que le seuil : nommées, sans en faire un goulot.
      const attendent = rep.coince.services.filter(x => x.attenteMax && x.attenteMax.minutes > seuil + EPS).sort((p, q) => q.cumul - p.cumul).slice(0, 3);
      return { ton: 'ok', titre: 'Où ça coince', corps: '<p class="sy-grand">Rien ne coince.</p><p class="mini-note">Aucun service ne finit au moins ' + esc(duree(QUART))
        + ' après son horaire, ni ne fait partir une commande ou un vol en retard.</p>'
        + (attendent.length ? '<p class="sy-aussi">Un arrivage attend plus de ' + esc(duree(seuil)) + ', sans retard ni dépassement :</p><ul class="sy-exceptions">'
          + attendent.map(x => '<li><b>' + esc(x.nom) + '</b>' + jourDe(x) + ' ' + esc(duree(x.attenteMax.minutes)) + ', à ' + esc(heure(x.attenteMax.de)) + '</li>').join('') + '</ul>' : '') };
    }
    const g = goulots[0], autres = goulots.slice(1, 3), reste = goulots.length - 1 - autres.length;
    const ligne = x => '<li><b>' + esc(x.nom) + '</b>' + jourDe(x) + ' ' + esc(consequences(x, '', true)) + '<small>' + esc(motsDeLaCause(x.cause)) + '</small></li>';
    return { ton: 'attente', titre: 'Où ça coince', page: 'at-planning', service: g.service, jour: g.jour || 0,
      corps: '<p class="sy-grand">' + esc(g.nom) + jourDe(g) + '</p><p>' + esc(consequences(g, '', true)) + (g.heuresSup > EPS ? ' ; heures sup : ' + esc(duree(g.heuresSup)) + ' (personnes × heures)' : '') + '.</p>'
      + '<p class="mini-note sy-cause">Cause : ' + esc(motsDeLaCause(g.cause)) + '.</p>'
      + (autres.length ? '<p class="sy-aussi">Coincent aussi :</p><ul class="sy-exceptions">' + autres.map(ligne).join('') + '</ul>' : '')
      + (reste > 0 ? '<p class="mini-note">Et ' + esc(pluriel(reste, 'autre service', 'autres services')) + '.</p>' : '') };
  }
  /**
   * Les mots d'une exception : { nom, quoi, mot, phrase } — quoi, de combien, pourquoi (`mot` et `phrase` : sa cause, ou
   * null). La carte de la Synthèse et la vue en direct (le vol suivi) disent les mêmes.
   */
  function motsDeLException(x) {
    const quoi = { 'sans-equipe': 'sans équipe', 'vol-pas-charge': 'jamais chargé', 'vol-pas-pret': 'jamais prêt', 'vol-en-retard': 'chargé ' + duree(x.retard) + ' après sa limite',
      'commande-en-retard': 'prête ' + duree(x.retard) + ' après sa limite' }[x.type];
    // Un départ d'une commande fixe (évolution 27 c) garde sa ligne, avec le mot « fixe ».
    return { nom: x.type === 'commande-en-retard' ? x.libelle : (x.fixe ? 'Départ fixe ' : 'Vol ') + x.id, quoi,
      mot: x.cause && x.cause.mot && x.type !== 'sans-equipe' && x.type !== 'vol-pas-charge' ? x.cause.mot : null, phrase: (x.cause && x.cause.phrase) || null };
  }
  /** Une exception, en une ligne : quoi, de combien, pourquoi. */
  function exception(x) {
    const m = motsDeLException(x);
    return '<li><b>' + esc(m.nom) + '</b> ' + esc(m.quoi) + (m.mot ? ' — ' + esc(m.mot) : '') + (m.phrase ? '<small>' + esc(m.phrase) + '</small>' : '') + '</li>';
  }
  /**
   * Les comptes de la journée en mots (évolution 15 c), les mêmes sur la Synthèse et dans « Détails » : chacun dit son
   * périmètre — les vols que le handling charge et, à part, les commandes sans avion ; les commandes de repas et, à part,
   * celles d'équipement. `c` : les comptes des réponses. Rend [{ sujet: 'vols' | 'commandes', q, v }].
   * `o.sansHandling` (« Détails › Vols », évolution 48 c) : les vols du jour que personne ne charge, quand le handling n'en
   * charge qu'une partie ; la ligne le dit aussi (« 2 sur 4 ; 12 vols sans handling »). Sans lui, ou à 0, rien ne s'ajoute.
   */
  function motsDesComptes(c, o) {
    if (!c) return [];
    const l = [], dire = (sujet, q, v) => l.push({ sujet, q, v: String(v) });
    if (c.vols.suivis) {
      const sans = o && o.sansHandling > 0 ? ' ; ' + pluriel(o.sansHandling, 'vol', 'vols') + ' sans handling' : '';
      dire('vols', 'Vols chargés à l’heure', c.vols.aHeure + ' sur ' + c.vols.suivis + sans);
      if (c.vols.suivis > c.vols.charges) dire('vols', 'Vols jamais chargés', c.vols.suivis - c.vols.charges);
    }
    if (c.sansAvion) dire('vols', 'Commandes sans avion', c.sansAvion);
    for (const [x, nom] of [[c.repas, 'de repas'], [c.equipement, 'd’équipement']]) {
      if (!x.suivies) continue;
      dire('commandes', 'Commandes ' + nom + ' à l’heure', x.aHeure + ' sur ' + x.suivies);
      if (x.enRetard) dire('commandes', 'Commandes ' + nom + ' en retard', x.enRetard);
      if (x.pasFinies) dire('commandes', 'Commandes ' + nom + ' jamais finies', x.pasFinies);
    }
    return l;
  }
  /** Les comptes en liste de définitions (`sujet` : n'en garder qu'une sorte ; `o` : celui de `motsDesComptes`). */
  const listeDesComptes = (c, sujet, o) => {
    const l = motsDesComptes(c, o).filter(x => !sujet || x.sujet === sujet);
    return l.length ? '<dl class="sy-comptes">' + l.map(x => '<div><dt>' + esc(x.q) + '</dt><dd>' + esc(x.v) + '</dd></div>').join('') + '</dl>' : '';
  };
  /** « Ce qui part en retard » : les seules exceptions (les cinq premières), et les comptes de la journée. */
  function carteRetard(rep) {
    const ex = rep.exceptions, n = compteRetards(ex), compte = listeDesComptes(rep.comptes);
    if (!ex.length) return { ton: 'ok', titre: 'Ce qui part en retard', corps: '<p class="sy-grand">Rien.</p>' + compte };
    // Évolution 54 (c) : un vol jamais chargé (ou jamais prêt) ne part pas en retard, il est dit à part ; sans lui, les mots d'avant.
    const reste = ex.length - 5, qui = n.jamais || n.jamaisPrets ? enRetardEtJamais(n)
      : [n.vols ? pluriel(n.vols, 'vol', 'vols') : '', n.commandes ? pluriel(n.commandes, 'commande', 'commandes') : ''].filter(Boolean).join(' et ');
    return { ton: 'retard', titre: 'Ce qui part en retard', page: n.vols ? 'v-departs' : 'at-repas', corps: '<p class="sy-grand">' + esc(qui) + '</p><ul class="sy-exceptions">'
      + ex.slice(0, 5).map(exception).join('') + '</ul>' + (reste > 0 ? '<p class="mini-note">Et ' + esc(pluriel(reste, 'autre', 'autres')) + '.</p>' : '') + compte };
  }
  /** « Ce que change l'essai » : B − A sur les quatre réponses (`e` : { A, B }, les réponses des deux essais retenus). */
  function carteEssai(e) {
    const d = e && e.A && e.B ? REP().comparer(e.A, e.B) : null;
    if (!d) return null;
    const nomG = x => { const mot = motDuGoulot(x.coince); return x.coince.goulot ? x.coince.goulot.nom + (mot ? ' (' + mot + ')' : '') : null; };
    const fl = x => (x.a === x.b ? esc(nombre(x.b)) : esc(nombre(x.a)) + ' → <b>' + esc(nombre(x.b)) + '</b>');
    const hs = d.fins.services.reduce((m, s) => ({ a: m.a + (s.heuresSup.a || 0), b: m.b + (s.heuresSup.b || 0) }), { a: 0, b: 0 });
    const goulot = g => (g ? esc(g) : 'aucun');
    return { ton: 'neutre', titre: 'Ce que change l’essai', page: 'j-comparer', corps: '<ul class="sy-essai">'
      + '<li>Il faut ' + fl(d.personnes.total.besoin) + ' personnes ; ' + fl(d.personnes.total.presents) + ' présentes.</li>'
      + '<li>Goulot : ' + (d.coince.goulot.change ? goulot(nomG(e.A)) + ' → <b>' + goulot(nomG(e.B)) + '</b>' : goulot(nomG(e.B)) + ', inchangé') + '.</li>'
      + '<li>Heures sup : ' + (Math.abs(hs.a - hs.b) < EPS ? esc(duree(hs.b)) : esc(duree(hs.a)) + ' → <b>' + esc(duree(hs.b)) + '</b>') + '.</li>'
      + '<li>En retard : ' + fl(d.exceptions.nombre) + (d.exceptions.reglees.length ? ' ; ' + esc(pluriel(d.exceptions.reglees.length, 'réglée', 'réglées')) : '')
      + (d.exceptions.nouvelles.length ? ' ; ' + esc(pluriel(d.exceptions.nouvelles.length, 'nouvelle', 'nouvelles')) : '') + '.</li></ul>'
      + '<p class="mini-note">Essai A → essai B.</p>' };
  }
  /** Une carte : son titre, son ton (l'état qu'elle dit), son contenu, et la page où regarder de plus près. */
  function carte(c) {
    const vers = c.page ? '<button type="button" class="lien-fort sy-vers" data-page="' + esc(c.page) + '"' + (c.service ? ' data-pg-viser="' + esc(c.service) + '"' + (c.jour == null ? '' : ' data-pg-viser-jour="' + c.jour + '"') : '') + '>Voir le détail →</button>' : '';
    return '<section class="sy-carte" data-ton="' + c.ton + '" aria-label="' + esc(c.titre) + '"><h4>' + esc(c.titre) + '</h4>' + c.corps + vers + '</section>';
  }

  /* ---- la page --------------------------------------------------------------------- */

  /** Des commandes que personne ne prépare : un problème bloquant, avec son lien (pas parmi les commandes comptées).
   *  Correction 23 (d) : le lien mène à « Contrôles », où le point bloquant est en tête, avec un bouton par service —
   *  « Cocher dans un service » ouvrait « Services et équipes » sans dire lequel. En lecture seule, il s'ouvre aussi.
   *  Évolution 26 (e) : il compte aussi les compagnies de l'import qui ne sont pas dans la liste (`horsListe`, les points
   *  de « Contrôles ») ; sans elles, le bandeau d'avant. */
  function probleme(k, horsListe) {
    const n = (k && k.classesAbsentes) || 0, m = horsListe || 0;
    if (!n && !m) return '';
    const I = root.OrlyIcones;
    const absentes = n ? '<b>' + n + (n > 1 ? ' commandes que personne ne prépare' : ' commande que personne ne prépare')
      + '</b> — un problème bloquant : elles ne sont pas parmi les commandes comptées ici.' : '';
    const hors = m ? '<b>' + m + (m > 1 ? ' compagnies de l’import ne sont pas dans votre liste' : ' compagnie de l’import n’est pas dans votre liste')
      + '</b> : ' + (m > 1 ? 'leurs' : 'ses') + ' vols ne sont pas comptés ici.' : '';
    return '<p class="bilan-probleme" role="note">' + (I ? I.ico('alerte') : '') + '<span>' + [absentes, hors].filter(Boolean).join(' ') + '</span>'
      + '<button type="button" class="btn btn-sm" data-page="mu-pas">Voir dans Contrôles ' + (I ? I.ico('droite') : '→') + '</button></p>';
  }

  /* ---- les quatre chiffres (évolution 29 a) ------------------------------------------------ */

  /**
   * Évolution 54 (d) : un total d'heures sup est indicatif. Le mot, à côté du chiffre (l'encre secondaire, sans couleur
   * d'alerte : synthese-vue.css) ; et pourquoi, en deux phrases, les mêmes dans le « ? » de « Période » et de « Comparer ».
   */
  const INDICATIF = '<span class="sy-indicatif">indicatif</span>';
  const HEURES_SUP_INDICATIVES = 'Les heures sup sont indicatives : elles montrent une équipe trop chargée pour sa présence. Elles ne montrent ni les absences ni les imprévus.';
  /** Les heures sup de la journée : la somme des lignes (personnes × heures), et le nombre de lignes qui en ont. */
  function heuresSup(rep) {
    const ls = ((rep.fins || {}).services || []).filter(s => s.heuresSup && s.heuresSup.total > EPS);
    return { total: ls.reduce((t, s) => t + s.heuresSup.total, 0), lignes: ls.length };
  }
  /**
   * « Où ça coince » : parmi les services qui coincent (les goulots des réponses : un dépassement d'un quart d'heure au moins,
   * une commande ou un vol en retard, un reste de plonge que le matin n'absorbe pas), celui dont un arrivage attend le plus
   * longtemps ; à égalité, le premier des goulots. Sans goulot : null (« rien ne coince »).
   */
  function ouCaCoince(rep) {
    const goulots = rep.coince.goulots || (rep.coince.goulot ? [rep.coince.goulot] : []);
    if (!goulots.length) return null;
    const att = g => (fini(g.attenteMax) ? g.attenteMax : -1);
    return { g: goulots.reduce((m, x) => (att(x) > att(m) + EPS ? x : m), goulots[0]), autres: goulots.length - 1 };
  }
  /**
   * Les quatre chiffres de la page, dans leur ordre : { cle, titre, valeur (HTML), precision (une ligne courte), ton }.
   * Les mêmes réponses que les phrases et les cartes du panneau « Tout le détail ». Avec le résultat (`r`), les personnes
   * de la journée se disent aussi sans l'aide des robots à shifts : « 28 (30 sans le robot) » (évolution 47 d).
   */
  function chiffres(rep, r) {
    const c = rep.comptes, n = compteRetards(rep.exceptions), t = rep.personnes.total, hs = heuresSup(rep), oc = ouCaCoince(rep);
    // Les commandes jamais finies du jour (évolution 55 d) : celles de « Période », une fois chacune (moteur/reponses.js).
    const jamais = r ? REP().jamaisFinies(r).reduce((k, p) => k + p.commandes.length, 0) : 0;
    // Évolution 54 (c) : « N en retard » et « N jamais chargés », à part ; la couleur, celle du pire des deux (le retard).
    const retards = enRetardEtJamais(n);
    const suivis = c && c.vols && c.vols.suivis;
    const mot = oc ? REP().motDeLaLigne({ service: oc.g.service, jour: oc.g.jour || 0 }, rep.coince.services || []) : null;
    const att = oc && fini(oc.g.attenteMax) && oc.g.attenteMax > EPS ? oc.g.attenteMax : 0;
    // Évolution 47 (d) : le total, aussi sans l'aide du temps libre des robots à shifts.
    const sa = presentsSansAide(rep, r);
    return [
      { cle: 'vols', titre: 'Vols chargés à l’heure', valeur: esc(suivis ? c.vols.aHeure + ' sur ' + c.vols.suivis : '—'),
        precision: retards || 'rien ne part en retard', ton: retards ? 'retard' : 'ok' },
      { cle: 'personnes', titre: 'Personnes dans la journée', valeur: esc(nombre(t.presents)) + (sa ? '<span class="sy-sur"> (' + esc(nombre(sa.presents) + ' ' + sa.mot) + ')</span>' : ''),
        precision: 'il en faut ' + nombre(t.besoin) + (t.fixes > EPS ? ' ; ' + nombre(t.fixes) + ' en ' + motsHorsBesoin(t.fixes, t.nonMesures) : ''), ton: null },
      // Évolution 54 (d) : un total d'heures sup est indicatif ; le mot le suit, dans l'encre secondaire (« aucune » reste seul).
      // Évolution 55 (d) : une commande jamais finie, et la case ne dit plus que tout finit dans l'horaire — sa précision
      // les compte (le nombre de « Période »), au ton du retard.
      { cle: 'heures-sup', titre: 'Heures supplémentaires', valeur: hs.total > EPS ? esc(duree(hs.total)) + ' ' + INDICATIF : 'aucune',
        precision: jamais ? pluriel(jamais, 'commande jamais finie', 'commandes jamais finies')
          : hs.total > EPS ? 'en personnes × heures, ' + pluriel(hs.lignes, 'service', 'services') : 'tout finit dans l’horaire',
        ton: jamais ? 'retard' : hs.total > EPS ? 'attente' : 'ok' },
      { cle: 'coince', titre: 'Où ça coince', valeur: oc ? esc(oc.g.nom) + (mot ? ' <span class="sy-jour">' + esc(mot) + '</span>' : '') : 'rien ne coince',
        precision: !oc ? 'ni retard ni dépassement d’horaire' : (att ? 'attente la plus longue : ' + duree(att) : 'aucun arrivage n’y attend')
          + (oc.autres ? ' ; ' + pluriel(oc.autres, 'autre service', 'autres services') : ''), ton: oc ? 'attente' : 'ok' }
    ];
  }
  /** Un bouton « ? » : il ouvre l'aide de son bloc dans le panneau (pas une section à déplier : la charte, règle 8). */
  const boutonAide = (quoi, nom) => '<button type="button" class="btn btn-sm sy-aide-btn" data-sy="' + quoi + '" aria-pressed="false" aria-controls="sy-panneau" aria-label="' + esc(nom) + '" title="' + esc(nom) + '">?</button>';
  function blocDesChiffres(rep, r) {
    return '<div class="sy-chiffres-bloc"><dl class="sy-chiffres">' + chiffres(rep, r).map(c => '<div class="sy-chiffre" data-chiffre="' + c.cle + '"' + (c.ton ? ' data-ton="' + c.ton + '"' : '')
      + '><dt>' + esc(c.titre) + '</dt><dd class="sy-chiffre-v">' + c.valeur + '</dd><dd class="sy-chiffre-p">' + esc(c.precision) + '</dd></div>').join('') + '</dl>'
      + boutonAide('aide-chiffres', 'Comment lire ces chiffres') + '</div>';
  }
  /** L'aide des quatre chiffres : ce que chacun compte ; et la phrase de la page d'avant (onglets.js). */
  function aideDesChiffres() {
    const O = root.OrlyOnglets, intro = O && O.page ? (O.page('j-chiffres') || {}).intro : '';
    const d = (q, r) => '<div><dt>' + esc(q) + '</dt><dd>' + esc(r) + '</dd></div>';
    return (intro ? '<p class="mini-note">' + esc(intro) + '</p>' : '') + '<dl class="sy-p-aide">'
      + d('Vols chargés à l’heure', 'Les vols que le handling charge avant leur limite, sur ceux qu’il suit ; les départs des commandes fixes n’y comptent pas. Dessous : ce qui part en retard, et les vols jamais chargés.')
      + d('Personnes dans la journée', 'Les présents de l’unité, en équivalents temps plein. « Il en faut » : la charge du jour ÷ un poste, sans les postes fixes ni les postes non mesurés.')
      + d('Heures supplémentaires', 'Le travail fait après l’horaire des équipes, en personnes × heures, sur toute la journée. ' + HEURES_SUP_INDICATIVES)
      + d('Où ça coince', 'Parmi les services qui finissent au moins ' + duree(REP().DEPASSEMENT_MIN) + ' après leur horaire ou font partir une commande ou un vol en retard, celui dont un arrivage attend le plus longtemps.')
      + '</dl>';
  }

  /* ---- le panneau, à côté (évolution 29 a ; la charte, règle 7) ------------------------------------------------------ */

  const tetePanneau = titre => '<div class="sy-p-tete"><h4 class="sy-p-titre" id="sy-p-titre">' + titre + '</h4>'
    + '<button type="button" class="btn btn-sm sy-fermer" data-sy="fermer" aria-label="Fermer le panneau" title="Fermer (Échap)">Fermer</button></div>';
  /**
   * Le panneau d'un service (une ligne du tableau) : son pic au travail, ses personnes sans travail, l'attente de ses
   * arrivages — les trois colonnes qui ont quitté la rangée, avec ce que disait leur survol — ; s'il coince, pourquoi ; ce
   * qu'il ne compte pas ; et le lien vers le planning, qu'ouvrait le nom du service. `null` si la ligne n'existe plus.
   */
  function panneauService(rep, ordre, service, jour) {
    const ls = lignes(rep, ordre), l = ls.find(x => String(x.service) === String(service) && x.jour === +jour);
    if (!l) return null;
    const t = tons(l, rep.seuils), sv = sansTravail(l), a = arrivage(l, t.attente);
    const g = (rep.coince.goulots || []).find(x => x.service === l.service && (x.jour || 0) === l.jour);
    const mesure = (cle, q, html, detail, ton) => '<div class="sy-p-mesure" data-sy-mesure="' + cle + '"><dt>' + esc(q) + '</dt><dd class="sy-p-valeur"' + (ton ? ' data-ton="' + ton + '"' : '') + '>' + html + '</dd>'
      + (detail ? '<dd class="sy-p-detail">' + esc(detail) + '</dd>' : '') + '</div>';
    return tetePanneau(esc(l.nom) + (l.mot ? ' <span class="sy-jour">' + esc(l.mot) + '</span>' : ''))
      + '<dl class="sy-p-liste">' + mesure('pic', 'Pic au travail', picDe(l)) + mesure('sans', 'Personnes sans travail', sv.html, sv.detail)
      + mesure('arrivage', 'Attente d’un arrivage', a.html, a.detail, a.ton) + '</dl>'
      + (g ? '<p class="sy-p-coince"><b>Coince :</b> ' + esc(consequences(g, '', true)) + (g.heuresSup > EPS ? ' ; heures sup : ' + esc(duree(g.heuresSup)) + ' (personnes × heures)' : '') + '.</p>'
        + '<p class="mini-note">Cause : ' + esc(motsDeLaCause(g.cause)) + '.</p>' : '')
      + horsCompte([l]).map(n => '<p class="mini-note sy-note">' + esc(n) + '</p>').join('')
      + '<p class="sy-p-lien"><button type="button" class="lien-fort sy-vers-planning" data-page="at-planning" data-pg-viser="' + esc(l.service) + '" data-pg-viser-jour="' + l.jour + '">Voir dans le planning →</button></p>';
  }
  /**
   * « Tout le détail » : les chiffres de la journée qui ne sont plus sur la page — les phrases de tête, par service ce que
   * la rangée ne montre plus, les cartes « Où ça coince », « Ce qui part en retard » (et les comptes), « Ce que change
   * l'essai », la courbe de la journée, la politique d'effectif (#bilan-cale, posé ici), ce qu'une ligne ne compte pas, et les
   * autres exports.
   */
  function panneauDetail(rep, o) {
    const ls = lignes(rep, o.ordre), cartes = [carteCoince(rep), carteRetard(rep), carteEssai(o.essais)].filter(Boolean);
    return tetePanneau('Toute la journée')
      + '<div class="sy-tete">' + phrases(rep, o.prevuCale).map(p => '<p class="bilan-resume">' + esc(p) + '</p>').join('') + '</div>'
      + '<section class="sy-p-bloc" aria-label="Par service"><h5>Par service</h5>' + tableauDuDetail(rep, ls) + '</section>'
      + '<div class="sy-cartes" data-n="1">' + cartes.map(carte).join('') + '</div>'
      + '<section class="sy-p-bloc sy-courbe" aria-label="La journée"><h5>La journée</h5><div class="sy-legende-courbe" aria-hidden="true"><span class="sy-l-presents">présents</span>'
      + '<span class="sy-l-travail">au travail</span><span class="sy-l-file" title="Prêts, pas encore commencés : dans l’ordre de travail">lots à faire</span><span class="sy-l-depart">départ d’un vol</span></div>'
      + '<div class="sy-trace" tabindex="0" aria-describedby="sy-bulle"></div><p class="mini-note sy-bulle" id="sy-bulle" role="status"></p></section>'
      + '<div class="sy-cale-ici"></div>'
      + horsCompte(ls).map(n => '<p class="mini-note sy-note">' + esc(n) + '</p>').join('')
      + '<p class="sy-p-lien"><button type="button" class="lien-discret vers-fichiers" data-page="u-sauvegarde" data-lieu="classeurs">Exporter les résultats : Fichiers →</button></p>';
  }

  /* ---- la page --------------------------------------------------------------------- */

  /** En tête de page (évolution 29 a) : la phrase de la page, « Exporter » et « Voir la journée en direct », posés une fois. */
  function installerTete(actif) {
    if (typeof document === 'undefined') return;
    const tete = document.getElementById('tete-page'), outils = document.getElementById('so-outils');
    if (tete && !tete.querySelector('.sy-intro')) {
      const p = document.createElement('p'); p.className = 'view-intro sy-intro'; p.dataset.sous = 'j-chiffres'; p.textContent = 'La journée de vols, en une page';
      const ici = document.getElementById('view-intro'); if (ici) ici.after(p); else tete.append(p);
    }
    if (outils && !outils.querySelector('.sy-actions')) {
      const I = root.OrlyIcones, d = document.createElement('div');
      d.className = 'sy-actions'; d.dataset.sous = 'j-chiffres';
      d.innerHTML = '<button type="button" class="btn btn-sm sy-exporter" title="Le classeur Excel de la journée">' + (I ? I.ico('telecharger') : '') + 'Exporter</button>'
        + '<button type="button" class="btn btn-sm btn-play sy-en-direct" data-page="j-plan">Voir la journée en direct</button>';
      // Le classeur de la journée, celui de « Fichiers » : la même fonction, les mêmes feuilles et les mêmes colonnes.
      d.querySelector('.sy-exporter').addEventListener('click', () => { const A = root.Sim && root.Sim.ateliers; if (A && A.exporterCharge) A.exporterCharge(); });
      outils.append(d);
    }
    const b = outils && outils.querySelector('.sy-exporter'); if (b) b.disabled = !actif;
  }
  /** L'état du panneau d'une Synthèse, gardé d'un dessin à l'autre : ce qui est ouvert, d'où (le focus y revient). */
  const etat = box => box._sy || (box._sy = { ouvert: null, retour: null });
  /** La politique d'effectif (#bilan-cale) rentre à sa place, hors du panneau, avant qu'on le redessine. */
  function rangerLeCalage(box) {
    const cale = typeof document !== 'undefined' && document.getElementById('bilan-cale');
    if (cale && box.contains(cale)) box.after(cale);
  }
  /** Le contenu du panneau ouvert, ou null. */
  function contenuDuPanneau(s) {
    const q = s.ouvert, rep = s.rep, o = s.o;
    if (!q || !rep) return null;
    if (q === 'detail') return panneauDetail(rep, o);
    if (q === 'aide-chiffres') return tetePanneau('Les quatre chiffres') + aideDesChiffres();
    if (q === 'aide-tableau') return tetePanneau('Service par service') + aideDuTableau(rep, lignes(rep, o.ordre));
    const m = /^service:(.*)\|(-?\d+)$/.exec(q);
    return m ? panneauService(rep, o.ordre, m[1], m[2]) : null;
  }
  /** Le panneau, d'après l'état : ouvert à côté du tableau (la page mère reste visible), ou fermé. */
  function peindrePanneau(box) {
    const s = etat(box), page = box.querySelector('.sy-page'), aside = page && page.querySelector('.sy-panneau');
    if (!aside) return;
    rangerLeCalage(box);
    if (s.observateur) { s.observateur.disconnect(); s.observateur = null; }
    const html = contenuDuPanneau(s);
    if (!html) s.ouvert = null;
    // Un autre contenu : le panneau repart de son haut ; le même, redessiné (un calcul), garde sa place.
    const haut = s.peint === s.ouvert ? aside.scrollTop : 0;
    aside.innerHTML = html || ''; aside.hidden = !html; page.classList.toggle('avec-panneau', !!html); aside.scrollTop = haut; s.peint = s.ouvert;
    page.classList.toggle('panneau-large', s.ouvert === 'detail');
    if (s.ouvert === 'detail') {
      s.observateur = dessinerCourbe(aside, s.o);
      const ici = aside.querySelector('.sy-cale-ici'), cale = document.getElementById('bilan-cale');
      if (ici && cale) ici.append(cale);
    }
    for (const b of page.querySelectorAll('[data-sy][aria-pressed]')) b.setAttribute('aria-pressed', String(b.dataset.sy === s.ouvert));
    for (const tr of page.querySelectorAll('.sy-table tbody tr[data-service]')) {
      const ici = s.ouvert === 'service:' + tr.dataset.service + '|' + tr.dataset.jour;
      tr.classList.toggle('choisie', ici); if (ici) tr.setAttribute('aria-current', 'true'); else tr.removeAttribute('aria-current');
    }
  }
  /** Ouvrir (ou refermer, si c'est déjà lui) ce que `quoi` nomme ; le focus va au panneau, et revient d'où l'on vient. */
  function basculer(box, quoi, depuis) {
    const s = etat(box);
    if (s.ouvert === quoi) return fermer(box);
    s.ouvert = quoi; s.retour = depuis || null;
    peindrePanneau(box);
    const aside = box.querySelector('.sy-panneau');
    if (aside && !aside.hidden) aside.focus({ preventScroll: true });
  }
  function fermer(box) {
    const s = etat(box), retour = s.retour;
    s.ouvert = null; s.retour = null;
    peindrePanneau(box);
    // Le focus revient à ce qui a ouvert le panneau : le même bouton ou la même rangée, redessinés au besoin.
    const cible = retour && (retour.isConnected ? retour : retour.dataset && retour.dataset.service
      ? box.querySelector('.sy-table tr[data-service="' + CSS.escape(retour.dataset.service) + '"][data-jour="' + retour.dataset.jour + '"]')
      : retour.dataset && retour.dataset.sy ? box.querySelector('[data-sy="' + retour.dataset.sy + '"]') : null);
    if (cible) cible.focus({ preventScroll: true });
  }
  /** Les gestes de la page : sur sa propre boîte, avant celle de la Synthèse (sim.js n'y voit pas les clics des rangées). */
  function ecouter(box, page) {
    const ouvrirLigne = (tr, e) => { e.stopPropagation(); basculer(box, 'service:' + tr.dataset.service + '|' + tr.dataset.jour, tr); };
    page.addEventListener('click', e => {
      const b = e.target.closest('[data-sy]');
      if (b) { e.stopPropagation(); if (b.dataset.sy === 'fermer') fermer(box); else basculer(box, b.dataset.sy, b); return; }
      const tr = e.target.closest('.sy-table tbody tr[data-service]');
      if (tr && !e.target.closest('button,a,input')) ouvrirLigne(tr, e);
    });
    page.addEventListener('keydown', e => {
      if (e.key === 'Escape' && etat(box).ouvert) { e.preventDefault(); e.stopPropagation(); fermer(box); return; }
      const tr = e.target.matches && e.target.matches('.sy-table tbody tr[data-service]') ? e.target : null;
      if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ouvrirLigne(tr, e); }
    });
    // « Voir ce service dans les résultats » (sim.js) marque sa rangée : son panneau s'ouvre, le focus y va.
    if (root.MutationObserver) {
      const corps = page.querySelector('.sy-table tbody');
      if (corps) new root.MutationObserver(ms => {
        for (const m of ms) if (m.target.matches && m.target.matches('tr[data-service].pal-trouvee')) {
          const tr = m.target, q = 'service:' + tr.dataset.service + '|' + tr.dataset.jour;
          if (etat(box).ouvert !== q) basculer(box, q, tr);
          tr.focus({ preventScroll: true });
        }
      }).observe(corps, { subtree: true, attributes: true, attributeFilter: ['class'] });
    }
  }

  /**
   * La Synthèse dans `box`. `o` : { reponses, resultat, k (les indicateurs), ordre (les services, de l'amont vers l'aval),
   * essais ({ A, B } : les réponses des deux essais retenus, ou null), prevuCale (le prévu du total de l'unité d'après une
   * politique d'effectif gardée, ou null), horsListe (évolution 26 e : les compagnies de l'import hors de la liste), fixes
   * (évolution 27 c : les identifiants des départs des commandes fixes, que le nombre de vols ne compte pas) }. Sans
   * réponses : la page le dit.
   *
   * Évolution 29 (a) : la page tient la charte (règle 8). En tête, le bandeau de « Contrôles » ; quatre chiffres ; le tableau
   * « Service par service », huit colonnes. Le reste s'ouvre dans un panneau à côté (règle 7) : le service d'une rangée,
   * « Tout le détail », l'aide d'un bloc. Le panneau ouvert le reste quand la page se redessine (un réglage, un calcul).
   */
  function rendre(box, o) {
    if (!box) return;
    // Évolution 27 (c) : le nombre de vols ne compte pas les départs fixes (`o.fixes`).
    const rep = sansDepartsFixes(o && o.reponses, o && o.resultat, o && o.fixes), s = etat(box);
    installerTete(!!rep);
    rangerLeCalage(box);
    if (s.observateur) { s.observateur.disconnect(); s.observateur = null; }
    s.rep = rep; s.o = o;
    // Évolution 55 (e) : le calcul s'est arrêté alors que l'unité a des équipes (`o.arret`) : la carte de la page le dit
    // (sim.js, `majChiffresVide`), cette ligne ne dit plus qu'aucune équipe ne prépare de commande.
    if (!rep) { box.innerHTML = o && o.arret ? '' : '<p class="mini-note">Rien à résumer : aucune équipe ne prépare encore de commande.</p>'; return; }
    const k = o.resultat && o.resultat.indicateurs;
    box.innerHTML = probleme(k, o.horsListe)
      + '<div class="sy-page"><div class="sy-principal">' + blocDesChiffres(rep, o.resultat)
      + '<section class="sy-bloc sy-services" aria-labelledby="sy-titre-services"><div class="sy-bloc-tete"><h4 id="sy-titre-services">Service par service</h4>'
      + boutonAide('aide-tableau', 'Comment lire ce tableau')
      + '<button type="button" class="btn btn-sm sy-tout" data-sy="detail" aria-pressed="false" aria-controls="sy-panneau">Tout le détail</button></div>'
      + '<div class="sy-zone page-zone">' + tableau(rep, o.ordre, o.resultat) + '</div></section></div>'
      + '<aside class="sy-panneau" id="sy-panneau" tabindex="-1" aria-labelledby="sy-p-titre" hidden></aside></div>';
    const page = box.querySelector('.sy-page');
    ecouter(box, page);
    peindrePanneau(box);
  }

  /** La courbe, à la largeur de son cadre (redessinée quand il change de taille) ; la bulle suit la souris ou les flèches. */
  function dessinerCourbe(box, o) {
    const trace = box.querySelector('.sy-trace');
    if (!trace || typeof document === 'undefined') return null;
    const peindre = () => { trace.innerHTML = courbe(o.resultat, o.k, trace.clientWidth || 960, o.fixes); };
    peindre();
    let suivi = null;
    if (root.ResizeObserver) { let l = trace.clientWidth; suivi = new root.ResizeObserver(() => { if (trace.clientWidth && trace.clientWidth !== l) { l = trace.clientWidth; peindre(); } }); suivi.observe(trace); }
    let ici = null;
    const montrer = t => {
      const svg = trace.querySelector('svg'), b = box.querySelector('.sy-bulle'); if (!svg || !b) return;
      const t0 = +svg.dataset.t0, t1 = +svg.dataset.t1, g = +svg.dataset.gauche, L = +svg.getAttribute('width') - g - +svg.dataset.droite, pas = +svg.dataset.pas;
      ici = Math.min(t1 - pas, Math.max(t0, Math.floor(t / pas) * pas));
      const c = svg.querySelector('.sy-curseur'), x = (g + (ici + pas / 2 - t0) / (t1 - t0) * L).toFixed(1);
      c.setAttribute('x1', x); c.setAttribute('x2', x); c.removeAttribute('hidden'); b.textContent = bulle(o.resultat, o.k, ici);
    };
    trace.addEventListener('mousemove', e => {
      const svg = trace.querySelector('svg'); if (!svg) return;
      const rect = svg.getBoundingClientRect(), g = +svg.dataset.gauche, L = rect.width - g - +svg.dataset.droite;
      montrer(+svg.dataset.t0 + (e.clientX - rect.left - g) / L * (+svg.dataset.t1 - +svg.dataset.t0));
    });
    trace.addEventListener('keydown', e => {
      const svg = trace.querySelector('svg'); if (!svg || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault(); montrer((ici ?? +svg.dataset.t0) + (e.key === 'ArrowRight' ? 1 : -1) * +svg.dataset.pas);
    });
    return suivi;
  }

  const api = { nombre, motDuJour, motsDeLAttendu, motsDeLaCause, motsDeLEquipe, consequences, motsDeLException, heure, duree, pluriel, phrases, compteRetards, enRetardEtJamais, sansDepartsFixes, motsDesComptes, listeDesComptes, lignes, tons, tableau, creneauxDeLUnite, departs, points, decrire, courbe, bulle,
    carteCoince, carteRetard, carteEssai, rendre, COLONNES, chiffres, aideDesChiffres, ouCaCoince, heuresSup, sansTravail, arrivage, aideDuTableau, panneauService, panneauDetail,
    motSansAide };
  if (enNode) module.exports = api;
  else root.OrlySyntheseVue = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
