/* ==========================================================================
 *  « COMMANDES » (version 1, évolution 26 c) — les compagnies d'abord
 *
 *  La première page de « Régler » : la liste des commandes de l'unité,
 *  rangées par compagnie, et un geste, « + Ajouter une compagnie ».
 *    - le compte (« 11 commandes · 5 compagnies ») sous le titre de la page ;
 *    - une liste plate : une rangée par commande — la pastille et le nom de sa
 *      compagnie, l'étiquette de sa classe, son chemin, son état (« complète »,
 *      ou ce qui lui manque, dans les mots de « Contrôles ») ;
 *    - « + Ajouter une compagnie » ouvre un panneau à côté : son nom (la
 *      pastille se dessine à la frappe), ses commandes (« Avec des vols » ou
 *      « Fixe, sans vol »), ses classes, ses réglages (« Comme une autre
 *      compagnie » ou « Partir de zéro »). La liste montre par avance, à part
 *      et en tête, les commandes qui seront créées ;
 *    - un clic sur une compagnie ouvre son panneau : la renommer, lui ajouter
 *      ou lui ôter une classe, ses commandes (« Avec des vols » ou « Fixe, sans
 *      vol » ; fixes, chaque classe a sa quantité par jour, son heure de
 *      départ et ses jours — évolution 26 d), « Repas prêts combien de minutes
 *      avant le départ ? » (son délai, vide : celui des Réglages — évolution
 *      52 b), choisir sa couleur (les douze teintes), la retirer.
 *  Chaque geste se défait par « Annuler » : c'est la page qui le fait
 *  (sim.js, `a.ajouter`, `a.renommer`…), sur les équipes, les temps par vol
 *  et les couleurs à la fois.
 *
 *  `compte`, `etatDe`, `groupes`, `prevues` et `html` sont purs (testés en
 *  Node) ; `PageCommandes` dessine la page et écoute ses gestes.
 * ==========================================================================*/
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports && typeof window === 'undefined';
  const P = () => (NODE ? require('./moteur/production.js') : root.MoteurProduction);
  const PC = () => (NODE ? require('./parcours.js') : root.OrlyParcours);

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pl = (n, s, p) => n + ' ' + (n > 1 ? (p || s + 's') : s);
  const nomCabine = c => ((P().NOM_CABINE || {})[c] || c);
  const NIVEAUX_MANQUE = ['bloquant', 'corriger'];

  /** « 11 commandes · 5 compagnies ». */
  function compte(commandes, compagnies) { return pl(commandes, 'commande') + ' · ' + pl(compagnies, 'compagnie'); }

  /** Le nom d'étape qu'un point de « Contrôles » met en tête (« « Dotation » est sur le chemin de… »). */
  const etapeEnTete = t => { const m = /^« ([^»]+) »/.exec(t); return m ? m[1] : null; };
  const nommerEtapes = l => l.map(x => '« ' + x + ' »').join(l.length === 2 ? ' et ' : ', ');
  const ETAPES_NOMMEES = 1, TITRE_COURT = 60;

  /** Ce qu'un point dit d'une seule commande, en peu de mots, ou null s'il parle d'elle parmi d'autres. */
  function ditDeLaCommande(p, l) {
    const t = String(p.titre || '').trim();
    if (t.startsWith(l + ' ')) return t.slice(l.length + 1);
    if (p.code === 'hors-parcours' && p.service) return 'cochée hors de son chemin';
    return t.length <= TITRE_COURT && !(p.classes || []).length ? t : null;
  }

  /**
   * L'état d'une commande, dans les mots de « Contrôles » : « complète », ou ce que ses points bloquants ou à corriger
   * disent d'elle, en peu de mots :
   *   - un point qui commence par son nom, sans ce nom (« n'a pas d'équipe à 3 étapes du chemin « Froid » ») ;
   *   - les étapes de son chemin où personne ne la prépare (« sans équipe à « Dotation » », « sans équipe à 2 étapes ») ;
   *   - sinon, le nombre de points de « Contrôles » qui la nomment.
   * @returns {{texte:string, manque:boolean}}
   */
  function etatDe(id, avis, libelle) {
    const ps = (avis || []).filter(x => NIVEAUX_MANQUE.includes(x.niveau) && ((x.classes || []).includes(id) || x.commande === id));
    if (!ps.length) return { texte: 'complète', manque: false };
    const l = typeof libelle === 'function' ? libelle(id) : id;
    const propre = ps.map(p => ditDeLaCommande(p, l)).find(Boolean);
    if (propre) return { texte: propre, manque: true };
    const trous = ps.filter(p => p.code === 'parcours-trou').map(p => etapeEnTete(String(p.titre || ''))).filter(Boolean);
    if (trous.length) {
      const noms = trous.length > ETAPES_NOMMEES ? pl(trous.length, 'étape') : nommerEtapes(trous);
      return { texte: 'sans équipe à ' + noms, manque: true };
    }
    return { texte: pl(ps.length, 'point') + ' à voir dans « Contrôles »', manque: true };
  }

  /** Une équipe qui prépare des commandes (pas une plonge, un handling, une mise à disposition, un appui). */
  const fabrique = a => a.type === 'manuel' || a.type === 'robot' || !a.type;
  /** Un service qui n'a rien à se voir confier : une plonge, un handling, une mise à disposition, un atelier unique. */
  const sansCommande = a => a.parCompagnie || a.type === 'lavage' || a.type === 'handling' || a.type === 'dispo';
  const prepare = (a, cmd) => fabrique(a) && (a.lots || []).some(l => (Array.isArray(l) ? l : (l && l.classes) || []).includes(cmd));

  /**
   * Les étapes du chemin d'une commande où aucune équipe ne la prépare, lues dans les réglages seuls (évolution 28 a) :
   * le trou que le calcul dit (« parcours-trou »), quel que soit le jour. Une étape n'en est pas un quand une équipe du
   * service la prépare, qu'une équipe d'aval la fait à la chaîne, ou que le service n'a rien à se voir confier (une
   * plonge, un handling, une mise à disposition, un service par compagnie ou à atelier unique). Une commande d'une équipe
   * conditionnelle compte aussi dans son équipe « sinon » (`equipesPossibles`).
   * @returns {string[]} les services, dans l'ordre du chemin
   */
  function etapesSansEquipe(etat, cmd) {
    const pc = PC(), flux = pc && etat ? pc.fluxDe(etat, cmd) : null;
    if (!flux) return [];
    const ats = equipesPossibles(etat.ateliers || []), e = { ...etat, ateliers: ats }, cats = etat.categories || {};
    return P().servicesDuParcours(flux).filter(s => {
      const du = ats.filter(a => a && a.service === s);
      return !cats[s] && !du.some(sansCommande) && !du.some(a => prepare(a, cmd)) && !pc.fusionneePar(e, s, cmd);
    });
  }

  /**
   * Les équipes, chacune avec les commandes qu'elle peut recevoir : celles d'une équipe conditionnelle passent à son
   * équipe « sinon » les jours où sa condition n'est pas remplie (le calcul en décide chaque jour). Des copies ; l'unité
   * ne change pas.
   */
  function equipesPossibles(ateliers) {
    const recues = new Map();
    for (const a of ateliers) {
      const vers = a && a.condition && a.condition.sinon;
      if (vers) recues.set(vers, [...(recues.get(vers) || []), ...(a.lots || [])]);
    }
    return recues.size ? ateliers.map(a => (a && recues.has(a.id) ? { ...a, lots: [...(a.lots || []), ...recues.get(a.id)] } : a)) : ateliers;
  }

  /**
   * L'état d'une commande de la liste, qui ne dépend pas du jour affiché (évolution 28 a) : il se lit dans ses réglages,
   * avec les mots de « Contrôles », et non dans les points du calcul de la journée (une commande sans vol ce jour-là n'en
   * a aucun). Dans l'ordre : un point de la liste qui la nomme (« ne pèse sur aucun jour ») ; cochée dans une équipe dont
   * le service n'est pas sur son chemin (« cochée hors de son chemin ») ; les étapes de son chemin où personne ne la
   * prépare (« sans équipe à « Dotation » », « sans équipe à 2 étapes ») ; sinon « complète ».
   * @param {object|null} etat  l'unité (équipes, chemins) ; avis : les points de « Contrôles » ; noms : { service: nom }
   * @returns {{texte:string, manque:boolean}}
   */
  function etatDesReglages(etat, id, avis, libelle, noms) {
    const l = typeof libelle === 'function' ? libelle(id) : id;
    const p = (avis || []).find(x => x.commande === id && NIVEAUX_MANQUE.includes(x.niveau));
    const propre = p ? ditDeLaCommande(p, l) : null;
    if (propre) return { texte: propre, manque: true };
    const pc = PC();
    if (etat && pc && (etat.ateliers || []).some(a => a && prepare(a, id) && !pc.passePar(etat, id, a.service)))
      return { texte: 'cochée hors de son chemin', manque: true };
    const trous = etapesSansEquipe(etat, id), nom = s => (noms || {})[s] || s;
    if (trous.length) return { texte: 'sans équipe à ' + (trous.length > ETAPES_NOMMEES ? pl(trous.length, 'étape') : nommerEtapes(trous.map(nom))), manque: true };
    return { texte: 'complète', manque: false };
  }

  const SANS_VOL = 'aucun vol ce jour';
  /** Ce qu'une commande vaut le jour affiché (évolution 28 a) : « 4 vols », « aucun vol ce jour », ou « fixe ». */
  function valeurDuJour(classe, fixe) {
    if (fixe) return 'fixe';
    const n = classe && classe.calcul !== false ? (classe.vols || []).length : 0;
    return n ? pl(n, 'vol') : SANS_VOL;
  }

  /**
   * Les rangées de la liste : chaque compagnie et ses commandes, dans l'ordre de la liste (sans liste, celui des noms).
   * Avec une liste (évolution 28 a), toutes les classes de chaque compagnie, quel que soit le jour affiché : chacune dit
   * ce qu'elle vaut ce jour-là (`jour`), et son état se lit dans les réglages (`etatDesReglages`). Sans liste, les
   * commandes de la journée, comme avant.
   * @param {{liste:object[]|null, classes:object[], avis?:object[], cheminDe:Function, libelle?:Function, etat?:object,
   *   noms?:object}} o  classes : les commandes de la journée (`Sim.ateliers.classes`) ; cheminDe(id) : { nom } du chemin
   *   d'une commande ; etat : l'unité (ses équipes, ses chemins) ; noms : { service: son nom }
   * @returns {{nom:string, fixe:boolean, commandes:{id, cabine, chemin, etat, aCompleter, jour?}[]}[]}
   */
  function groupes(o) {
    const cab = P().CABINES, classes = (o.classes || []).filter(c => cab.includes(c.cabine));
    if (o.liste) return groupesDeLaListe(o, classes);
    const noms = [...new Set(classes.map(c => c.cie))].sort();
    return noms.map(nom => {
      const commandes = classes.filter(x => x.cie === nom).sort((a, b) => cab.indexOf(a.cabine) - cab.indexOf(b.cabine)).map(x => {
        const ch = o.cheminDe ? o.cheminDe(x.id) : null;
        return { id: x.id, cabine: x.cabine, chemin: ch ? ch.nom : '', etat: etatDe(x.id, o.avis, o.libelle), aCompleter: false };
      });
      return { nom, fixe: false, commandes };
    });
  }

  function groupesDeLaListe(o, classes) {
    const cab = P().CABINES, duJour = new Map(classes.map(c => [c.id, c]));
    return o.liste.map(c => {
      const aCompleter = c.aCompleter || [], fixe = !!c.fixe;
      const commandes = cab.filter(x => (c.classes || []).includes(x)).map(cabine => {
        const id = P().idClasse(c.nom, cabine), ch = o.cheminDe ? o.cheminDe(id) : null, a = aCompleter.includes(cabine);
        const e = a ? { texte: 'à compléter', manque: true } : etatDesReglages(o.etat, id, o.avis, o.libelle, o.noms);
        return { id, cabine, chemin: ch ? ch.nom : '', etat: e, aCompleter: a, jour: valeurDuJour(duJour.get(id), fixe) };
      });
      return { nom: c.nom, fixe, commandes };
    });
  }

  /**
   * Les commandes qu'un ajout créera, montrées à part dans la liste : leur chemin (celui du modèle, ou le chemin habituel
   * de leur classe) et leur état (« à créer », ou « à compléter » quand le modèle n'a pas la classe).
   * @param {{nom:string, cabines:string[], mode:'modele'|'zero', modele?:string}} d  le brouillon du panneau
   * @param {{classesDe:Function, cheminDe:Function, cheminHabituel:Function}} o
   */
  function prevues(d, o) {
    const nom = String(d.nom || '').trim().toUpperCase() || 'NOUVELLE', avecModele = d.mode === 'modele' && d.modele;
    const du = avecModele ? o.classesDe(d.modele) : [];
    return P().CABINES.filter(c => (d.cabines || []).includes(c)).map(cabine => {
      const copie = avecModele && du.includes(cabine), ch = copie ? o.cheminDe(P().idClasse(d.modele, cabine)) : o.cheminHabituel(cabine);
      return { nom, cabine, chemin: ch ? ch.nom : '', etat: avecModele && !copie ? 'à compléter' : 'à créer' };
    });
  }

  /** Le texte de l'action du panneau d'ajout : « Ajouter les 3 commandes ». */
  const action = n => (n > 1 ? 'Ajouter les ' + n + ' commandes' : n === 1 ? 'Ajouter la commande' : 'Ajouter');
  const bilan = n => (n > 1 ? n + ' commandes seront créées' : n === 1 ? '1 commande sera créée' : 'Cochez au moins une classe');

  /** Une pastille dessinée à la frappe : le rang de couleur qu'aura la compagnie, ses deux lettres si son nom est long. */
  function apercu(nom, rang, court) {
    if (!nom) return '<span class="co-apercu-vide"></span>';
    return `<span class="pa"><span class="pa-cie${court ? ' pa-long' : ''}" data-pa-rang="${esc(rang)}"${court ? ` data-pa-court="${esc(court)}"` : ''}>${esc(nom)}</span></span>`;
  }

  /** La cellule « Ce jour » (évolution 28 a) : ce que la commande vaut le jour affiché ; rien sans liste. */
  const celluleDuJour = (x, jour) => (jour ? `<td class="co-jour${x.jour === SANS_VOL ? ' sans' : ''}">${esc(x.jour || '—')}</td>` : '');


  /**
   * Les rangées d'une compagnie. `f` (évolution 28 d) : `choisie`, la commande dont la fiche est ouverte ; `compacte`, la
   * liste à côté de la fiche — la compagnie, la classe et ce qu'elle vaut le jour affiché, sans son chemin ni son état.
   */
  function rangees(g, ouverte, jour, f = {}) {
    const n = Math.max(1, g.commandes.length), choisie = g.nom === ouverte;
    const tete = `<th scope="rowgroup" rowspan="${n}" class="co-tete-cie"><button type="button" class="co-cie" data-co-ouvrir="${esc(g.nom)}" aria-pressed="${choisie}"`
      + ` title="Régler ${esc(g.nom)}"><span class="co-nom">${esc(g.nom)}</span></button></th>`;
    const suite = x => (f.compacte ? '' : `<td class="co-chemin">${esc(x.chemin || '—')}</td><td class="co-etat${x.etat.manque ? ' manque' : ''}">${esc(x.etat.texte)}</td>`);
    // Une rangée ouvre la fiche de sa commande (évolution 28 d) : au clic, ou au clavier (Tab, puis Entrée).
    const ligne = (x, i) => `<tr data-co-commande="${esc(x.id)}" tabindex="0" title="Ouvrir la fiche de ${esc(P().libelleClasse(x.id))}"`
      + `${x.id === f.choisie ? ' class="choisie" aria-current="true"' : ''}>${i ? '' : tete}`
      + `<td><span class="co-classe">${esc(nomCabine(x.cabine))}</span></td>${celluleDuJour(x, jour)}${suite(x)}</tr>`;
    const vide = (f.compacte ? 1 : 3) + (jour ? 1 : 0);
    const lignes = g.commandes.length ? g.commandes.map(ligne).join('') : `<tr>${tete}<td colspan="${vide}" class="co-vide">aucune classe</td></tr>`;
    return `<tbody class="co-groupe${choisie ? ' choisie' : ''}" data-co-compagnie="${esc(g.nom)}">${lignes}</tbody>`;
  }

  function rangeesPrevues(liste, jour) {
    if (!liste.length) return '';
    return `<tbody class="co-prevues" aria-label="Les commandes qui seront créées">${liste.map((x, i) => `<tr>${i ? '' : `<th scope="rowgroup" rowspan="${liste.length}" class="co-tete-cie"><span class="co-nom-prevu">${esc(x.nom)}</span></th>`}`
      + `<td><span class="co-classe">${esc(nomCabine(x.cabine))}</span></td>${celluleDuJour({}, jour)}<td class="co-chemin">${esc(x.chemin || '—')}</td><td class="co-etat${x.etat === 'à compléter' ? ' manque' : ''}">${esc(x.etat)}</td></tr>`).join('')}</tbody>`;
  }

  const coche = (oui) => (oui ? ' checked' : '');

  /** Le panneau d'ajout. `d` : le brouillon ; `noms` : les compagnies qui peuvent servir de modèle. */
  function panneauAjout(d, o) {
    const n = (d.cabines || []).length, modeles = o.noms || [], refus = d.refus ? `<p class="co-refus" role="alert">${esc(d.refus)}</p>` : '';
    const verrou = o.verrou ? ' disabled' : '';
    return `<aside class="co-panneau" data-co-panneau="ajout" aria-labelledby="co-p-titre">
      <h3 id="co-p-titre" class="co-p-titre">Ajouter une compagnie</h3>
      <label class="co-champ"><span>Nom</span><span class="co-saisie"><input data-co-champ="nom" value="${esc(d.nom || '')}" maxlength="40" autocomplete="off" spellcheck="false"${verrou}>`
      + `<span class="co-apercu" aria-hidden="true">${o.apercu || ''}</span></span></label>${refus}
      <fieldset class="co-choix"><legend>Ses commandes</legend>
        <label><input type="radio" name="co-type" data-co-champ="type" value="vols"${coche(!d.fixe)}${verrou}> Avec des vols</label>
        <label><input type="radio" name="co-type" data-co-champ="type" value="fixe"${coche(!!d.fixe)}${verrou}> Fixe, sans vol</label></fieldset>
      <fieldset class="co-choix co-classes"><legend>Ses classes</legend>${P().CABINES.map(c =>
        `<label><input type="checkbox" data-co-champ="cabine" value="${c}"${coche((d.cabines || []).includes(c))}${verrou}> ${esc(nomCabine(c))}</label>`).join('')}</fieldset>
      <fieldset class="co-choix"><legend>Ses réglages</legend>
        <span class="co-modele"><label><input type="radio" name="co-mode" data-co-champ="mode" value="modele"${coche(d.mode === 'modele')}${modeles.length ? verrou : ' disabled'}> Comme une autre compagnie</label>`
        + `<select data-co-champ="modele" aria-label="La compagnie modèle"${d.mode === 'modele' && modeles.length ? verrou : ' disabled'}>${modeles.map(m => `<option value="${esc(m)}"${m === d.modele ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></span>
        <label><input type="radio" name="co-mode" data-co-champ="mode" value="zero"${coche(d.mode !== 'modele')}${verrou}> Partir de zéro</label></fieldset>
      <p class="co-bilan">${esc(bilan(n))}</p>
      <div class="co-actions"><button type="button" class="btn" data-co-action="annuler">Annuler</button>`
      + `<button type="button" class="btn btn-play" data-co-action="valider"${n && !o.verrou ? '' : ' disabled'}>${esc(action(n))}</button></div>
    </aside>`;
  }

  const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const NOMS_DES_JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

  /**
   * Ses commandes : « Avec des vols » ou « Fixe, sans vol » (évolution 26 d). Fixes, deux cases pour la compagnie,
   * « Part en camion » et « Revient à la plonge » (évolution 27 b), puis un tableau : par classe, la quantité par jour,
   * l'heure de départ, et ses jours (une case par jour de la semaine, sous la classe).
   * @param {{classes:string[], fixe:object|null, camion?:boolean, plonge?:boolean}} c  fixe : { YC: { quantite, jours,
   *   heure } } pour chaque classe ; camion, plonge : faux si la case est décochée
   */
  function blocFixe(c, verrou) {
    const type = `<fieldset class="co-choix co-type"><legend>Ses commandes</legend>`
      + `<label><input type="radio" name="co-type-cie" data-co-champ="type-cie" value="vols"${coche(!c.fixe)}${verrou}> Avec des vols</label>`
      + `<label><input type="radio" name="co-type-cie" data-co-champ="type-cie" value="fixe"${coche(!!c.fixe)}${verrou}> Fixe, sans vol</label></fieldset>`;
    if (!c.fixe) return type;
    const depart = `<fieldset class="co-choix co-depart"><legend>Ses départs</legend>`
      + `<label><input type="checkbox" data-co-depart="camion"${coche(c.camion !== false)}${verrou}> Part en camion</label>`
      + `<label><input type="checkbox" data-co-depart="plonge"${coche(c.plonge !== false)}${verrou}> Revient à la plonge</label></fieldset>`;
    const cabs = (c.classes || []).filter(cab => c.fixe[cab]);
    if (!cabs.length) return type + depart;
    const rangee = cab => {
      const f = c.fixe[cab], n = esc(nomCabine(cab)), de = `data-co-fixe="${cab}"`;
      const jours = LETTRES.map((l, i) => `<label title="${NOMS_DES_JOURS[i]}"><input type="checkbox" ${de} data-co-fixe-champ="jour-${i + 1}"`
        + `${coche(f.jours.includes(i + 1))} aria-label="${n} : le ${NOMS_DES_JOURS[i]}"${verrou}><span aria-hidden="true">${l}</span></label>`).join('');
      return `<tbody data-co-fixe-classe="${cab}"><tr><th scope="row" rowspan="2"><span class="co-classe">${n}</span></th>`
        + `<td><input type="number" class="co-saisi" ${de} data-co-fixe-champ="quantite" value="${esc(f.quantite)}" min="0" max="99999" step="1"`
        + ` inputmode="numeric" aria-label="${n} : quantité par jour"${verrou}></td>`
        + `<td><input class="co-saisi co-heure" ${de} data-co-fixe-champ="heure" data-heure value="${esc(f.heure)}" maxlength="5" autocomplete="off"`
        + ` aria-label="${n} : heure de départ"${verrou}></td></tr>`
        + `<tr><td colspan="2"><span class="co-jours" role="group" aria-label="${n} : ses jours">${jours}</span></td></tr></tbody>`;
    };
    return type + depart + `<table class="co-fixes"><caption>Ses commandes fixes</caption>`
      + `<thead><tr><th scope="col">Classe</th><th scope="col">Par jour</th><th scope="col">Départ</th></tr></thead>${cabs.map(rangee).join('')}</table>`;
  }

  /**
   * « Repas prêts combien de minutes avant le départ ? » d'une compagnie (évolution 52 b) : son délai, saisi ; vide, elle
   * suit celui des Réglages, que le champ montre repris (« comme les Réglages (45) », règle 14).
   * @param {{delai?:number|null, delaiCommun?:number}} c
   */
  function champDelai(c, verrou) {
    const commun = Number.isFinite(c.delaiCommun) ? c.delaiCommun : 45, propre = Number.isInteger(c.delai) ? String(c.delai) : '';
    return `<label class="co-champ co-delai"><span>Repas prêts combien de minutes avant le départ ?</span>`
      + `<input data-co-champ="delai" value="${esc(propre)}" placeholder="comme les Réglages (${esc(commun)})" inputmode="numeric" autocomplete="off"`
      + ` spellcheck="false"${verrou}></label>`;
  }

  /**
   * Le panneau d'une compagnie : son nom, ses classes, ses commandes (avec des vols, ou fixes), son délai, sa couleur, la
   * retirer. Une unité sans liste a les mêmes gestes : le premier fait sa liste, sur ses réglages (retouche 42.1 g) ; le
   * délai, lui, ne la fait pas (il se garde à part).
   */
  function panneauCompagnie(c, o) {
    const verrou = o.verrou ? ' disabled' : '', refus = c.refus ? `<p class="co-refus" role="alert">${esc(c.refus)}</p>` : '';
    return `<aside class="co-panneau" data-co-panneau="compagnie" data-co-nom="${esc(c.nom)}" aria-labelledby="co-p-titre">
      <h3 id="co-p-titre" class="co-p-titre"><span class="co-nom">${esc(c.nom)}</span></h3>
      <label class="co-champ"><span>Nom</span><input data-co-champ="renommer" value="${esc(c.nom)}" maxlength="40" autocomplete="off" spellcheck="false"${verrou}></label>${refus}
      <fieldset class="co-choix co-classes"><legend>Ses classes</legend>${P().CABINES.map(cab =>
        `<label><input type="checkbox" data-co-classe="${cab}"${coche((c.classes || []).includes(cab))}${verrou}> ${esc(nomCabine(cab))}</label>`).join('')}</fieldset>
      ${blocFixe(c, verrou)}
      ${champDelai(c, verrou)}
      <fieldset class="co-choix co-couleur"><legend>Sa couleur</legend>${o.teintes || ''}</fieldset>
      <div class="co-actions"><button type="button" class="btn svc-danger" data-co-action="retirer"${verrou}>Retirer ${esc(c.nom)}</button>`
      + `<button type="button" class="btn" data-co-action="fermer">Fermer</button></div>
    </aside>`;
  }

  /**
   * La page entière.
   * @param {{groupes:object[], panneau:object|null, prevues?:object[], verrou?:boolean, apercu?:string, teintes?:string,
   *          noms?:string[], compagnie?:object, jour?:boolean, fiche?:string, choisie?:string, vue?:string}} o
   *          jour : la colonne « Ce jour » (évolution 28 a, avec une liste) ; fiche : la fiche d'une commande, à droite de la
   *          liste (évolution 28 d), quand aucun panneau n'est ouvert ; choisie : sa commande ; vue : « liste » ou
   *          « recap » (évolution 28 e) — le récap a, à la place de la liste, la place où la page pose le tableau
   */
  function html(o) {
    const gs = o.groupes || [], n = gs.reduce((k, g) => k + g.commandes.length, 0), pan = o.panneau, ajout = pan && pan.genre === 'ajout';
    const ouverte = pan && pan.genre === 'compagnie' ? pan.nom : null, jour = !!o.jour;
    // La fiche d'une commande (évolution 28 d) : la page prend la forme de « Services et équipes », la liste à gauche.
    const fiche = !pan && o.fiche ? `<section class="co-fiche" aria-label="La fiche de la commande">${o.fiche}</section>` : '';
    const f = { compacte: !!fiche, choisie: fiche ? o.choisie : null };
    const table = gs.length || (o.prevues || []).length
      ? `<table class="co-table${f.compacte ? ' compacte' : ''}"><caption class="sr-only">Les commandes, par compagnie</caption>
          <thead><tr><th scope="col">Compagnie</th><th scope="col">Classe</th>${jour ? '<th scope="col">Ce jour</th>' : ''}${f.compacte ? '' : '<th scope="col">Chemin</th><th scope="col">État</th>'}</tr></thead>
          ${rangeesPrevues(o.prevues || [], jour)}${gs.map(g => rangees(g, ouverte, jour, f)).join('')}</table>`
      : '<p class="co-aucune">Aucune compagnie pour l’instant.</p>';
    const panneau = (ajout ? panneauAjout(pan, o) : ouverte && o.compagnie ? panneauCompagnie({ ...o.compagnie, refus: pan.refus }, o) : '') || fiche;
    // « + Ajouter une compagnie » est là sur toute unité, avec ou sans liste (retouche 42.1 g : le geste n'attend aucun vol).
    const action = `<button type="button" class="btn${ajout ? '' : ' btn-play'} co-ajouter" data-co-action="ouvrir-ajout"${o.verrou ? ' disabled' : ''} aria-pressed="${!!ajout}">+ Ajouter une compagnie</button>`;
    // Deux vues (évolution 28 e) : la liste, et le récap des temps — le tableau de tous les temps, que la page pose.
    const recap = o.vue === 'recap';
    const vues = `<span class="co-vues" role="group" aria-label="Vue de la page">${[['liste', 'Liste'], ['recap', 'Récap des temps']].map(([v, t]) =>
      `<button type="button" class="btn btn-sm" data-co-vue="${v}" aria-pressed="${(v === 'recap') === recap}">${t}</button>`).join('')}</span>`;
    const entete = `<div class="co-entete"><span class="co-compte">${esc(compte(n, gs.length))}</span>${vues}
          ${action}</div>`;
    // Le récap : le tableau, puis où sont son import et son export (« Fichiers »), comme dans « Services et équipes » avant.
    if (recap) return `<div class="co-cadre co-cadre-recap"><div class="co-principal">${entete}<div class="co-recap" data-co-hote-recap></div>
        <p class="co-recap-fichiers"><button type="button" class="lien-discret" data-page="u-sauvegarde" data-lieu="classeurs">Importer ou exporter ce tableau : Fichiers →</button></p></div></div>`;
    return `<div class="co-cadre${fiche ? ' avec-fiche' : panneau ? ' avec-panneau' : ''}"><div class="co-principal">
        ${entete}
        <div class="co-liste">${table}</div></div>${panneau}</div>`;
  }

  /**
   * Le modèle que propose « Comme une autre compagnie » (évolution 27 d) : la compagnie qui a le plus de commandes ; à
   * égalité, la première dans l'ordre alphabétique. `commandes(nom)` : son nombre de commandes.
   */
  function modeleParDefaut(noms, commandes) {
    const n = nom => commandes(nom) || 0;
    return (noms || []).slice().sort((a, b) => n(b) - n(a) || (a > b) - (a < b))[0] || '';
  }

  const api = { compte, etatDe, etatDesReglages, etapesSansEquipe, equipesPossibles, valeurDuJour, groupes, prevues, action, bilan, html, modeleParDefaut };
  if (NODE) { module.exports = api; return; }

  const d = root.document;

  /** Le champ qu'avait le clavier, retrouvé après un nouveau dessin : les attributs `data-…` qui le désignent. */
  function cleDuChamp(actif) {
    if (!actif) return null;
    const x = actif.dataset, q = v => CSS.escape(v);
    if (x.coChamp) return '[data-co-champ="' + x.coChamp + '"]' + (actif.type === 'radio' || actif.type === 'checkbox' ? '[value="' + actif.value + '"]' : '');
    if (x.coAction) return '[data-co-action="' + x.coAction + '"]';
    if (x.coOuvrir) return '[data-co-ouvrir="' + q(x.coOuvrir) + '"]';
    if (x.coFixe) return '[data-co-fixe="' + x.coFixe + '"][data-co-fixe-champ="' + x.coFixeChamp + '"]';
    if (x.coClasse) return '[data-co-classe="' + x.coClasse + '"]';
    if (x.coDepart) return '[data-co-depart="' + x.coDepart + '"]';
    if (x.paTeinte) return '[data-pa-teinte="' + x.paTeinte + '"]';
    if (x.coVue) return '[data-co-vue="' + x.coVue + '"]';
    // La fiche d'une commande (évolution 28 d) : la rangée qui l'ouvre, ses listes, ses gestes, ses champs.
    if (actif.matches('tr[data-co-commande]')) return 'tr[data-co-commande="' + q(x.coCommande) + '"]';
    if (x.rgChamp) return '[data-rg-champ="' + x.rgChamp + '"]' + ['service', 'classe', 'cie', 'atelier'].filter(k => x[k]).map(k => '[data-' + k + '="' + q(x[k]) + '"]').join('');
    if (x.cfChemin !== undefined) return '[data-cf-chemin]';
    if (x.cfFournisseur) return '[data-cf-fournisseur="' + q(x.cfFournisseur) + '"][data-service="' + q(x.service) + '"]';
    if (x.cfChoisir) return '[data-cf-choisir="' + q(x.cfChoisir) + '"]';
    if (x.cfModele !== undefined) return '[data-cf-modele]';
    if (x.cfAction) return '[data-cf-action="' + x.cfAction + '"]';
    return null;
  }

  /**
   * La page. L'adaptateur (sim.js) :
   *   liste()                — la liste des compagnies, ou null (une unité d'avant) ;
   *   classes()              — les commandes de la journée ;
   *   avis()                 — le registre de « Contrôles » ;
   *   cheminDe(id)           — le chemin d'une commande ({ nom }) ; cheminHabituel(cabine) — celui de sa classe ;
   *   classesDe(nom)         — les classes d'une compagnie de la liste (ou de la journée) ;
   *   verrou()               — la lecture seule ;
   *   fixeDe(nom, cabine)    — la commande fixe d'une classe ({ quantite, jours, heure }) ;
   *   ajouter(brouillon), renommer(ancien, neuf), retirer(nom), classe(nom, cabine, dedans), couleur(nom, rang),
   *   type(nom, fixe), fixe(nom, cabine, { quantite | heure | jour, coche }) :
   *                            les gestes — une phrase d'erreur quand le geste est refusé, sinon rien.
   *   La fiche d'une commande (évolution 28 d) :
   *   recap()                — le récap des temps des commandes de la liste (`OrlyEchanges.recapManMinutes`) ;
   *   fournisseurs()         — les options des fournisseurs (fournisseurs.js), ou rien ;
   *   chemin(id, pid), equipe(service, id, equipe), copier(source, cible) : ses gestes ;
   *   fournisseur(id, service, fournisseur, oui, commandes) : cocher ou décocher un fournisseur à une étape, pour cette
   *                            commande seule (évolution 33) ; `commandes` : celles de la liste, pour « Faire pareil » ;
   *   ouvrirEquipe(id, service), voirChemin(id) : où mènent ses liens ; « Comparer avec les autres commandes » ouvre le
   *                            récap des temps, sur sa rangée.
   *   Le récap des temps (évolution 28 e) :
   *   recapPanneau()         — le panneau du tableau de tous les temps (reglages.js), gardé hors de l'écran ;
   *   rendreRecap()          — le dessine (reglages.js, que commandes-recap.js fait dessiner par commande).
   */
  class PageCommandes {
    constructor(a) {
      this.a = a;
      this.panneau = null;     // { genre: 'ajout', nom, fixe, cabines, mode, modele, refus } | { genre: 'compagnie', nom, refus }
      this.fiche = null;       // { id, modifier: [services], modele } : la fiche d'une commande (évolution 28 d)
      this.vue = 'liste';      // « liste » ou « recap » : le récap des temps (évolution 28 e)
      this.recapChoisie = null; // la commande venue de sa fiche (« Comparer avec les autres commandes »)
      this.lier();
    }

    hote() { return d.getElementById('mu-commandes'); }
    verrouille() { return !!(this.a.verrou && this.a.verrou()); }
    noms() { const l = this.a.liste(); return l ? l.map(c => c.nom) : [...new Set((this.a.classes() || []).map(c => c.cie))].sort(); }

    /** Le rang de couleur qu'aura une compagnie neuve, et ses deux lettres si son nom est long. */
    apercu(nom) {
      const PA = root.OrlyPastilles, n = String(nom || '').trim().toUpperCase();
      if (!n || !PA) return apercu(n, '', '');
      return apercu(n, PA.rangs([...this.noms(), n], PA.choix()).get(n) || '', PA.court(n) || '');
    }

    donnees() {
      const liste = this.a.liste(), pan = this.panneau;
      const gs = groupes({ liste, classes: this.a.classes(), avis: this.a.avis(), cheminDe: this.a.cheminDe, libelle: id => P().libelleClasse(id),
        etat: this.a.etat ? this.a.etat() : null, noms: this.a.nomsDesServices ? this.a.nomsDesServices() : {} });
      const o = { groupes: gs, panneau: pan, verrou: this.verrouille(), noms: this.noms(), jour: !!liste, vue: this.vue };
      if (this.vue === 'recap') return o;
      if (pan && pan.genre === 'ajout') {
        o.apercu = this.apercu(pan.nom);
        o.prevues = prevues(pan, { classesDe: this.a.classesDe, cheminDe: this.a.cheminDe, cheminHabituel: this.a.cheminHabituel });
      }
      if (pan && pan.genre === 'compagnie') {
        const g = gs.find(x => x.nom === pan.nom);
        if (!g) this.panneau = o.panneau = null;
        else {
          const classes = this.a.classesDe(g.nom), fixe = g.fixe && this.a.fixeDe;
          const l = (liste || []).find(x => x.nom === g.nom) || {};
          o.compagnie = { nom: g.nom, classes, fixe: fixe ? Object.fromEntries(classes.map(cab => [cab, this.a.fixeDe(g.nom, cab)])) : null,
            // « Part en camion » se lit dans la liste des compagnies que le handling ne charge pas (évolution 28 c).
            ...(fixe && this.a.sansChargement && this.a.sansChargement().includes(g.nom) ? { camion: false } : {}), ...(fixe && l.plonge === false ? { plonge: false } : {}),
            // Son délai (évolution 52 b), et celui des Réglages qu'elle suit sans lui.
            delai: this.a.delaiDe ? this.a.delaiDe(g.nom) : null, delaiCommun: this.a.delaiCommun ? this.a.delaiCommun() : 45 };
          o.teintes = root.OrlyPastilles && root.OrlyPastilles.teintesHTML ? root.OrlyPastilles.teintesHTML(g.nom, this.verrouille()) : '';
        }
      }
      // La fiche d'une commande (évolution 28 d), quand aucun panneau n'est ouvert ; une commande partie de la liste la ferme.
      if (this.fiche && !this.panneau) {
        const ids = gs.flatMap(g => g.commandes.map(x => x.id));
        if (!ids.includes(this.fiche.id)) this.fiche = null;
        else { o.fiche = this.ficheHTML(this.fiche, liste, ids); o.choisie = this.fiche.id; }
      }
      return o;
    }

    /**
     * La fiche d'une commande (évolution 28 d) : son modèle (commande-fiche.js), lu dans l'unité, dans ce que la commande
     * vaut le jour affiché et dans le récap des temps — les mêmes valeurs que le tableau de tous les temps.
     */
    ficheHTML(f, liste, ids) {
      const CF = root.OrlyCommandeFiche, a = this.a, etat = a.etat ? a.etat() : null;
      if (!CF || !etat) return '';
      const id = f.id, i = id.lastIndexOf('/'), cie = id.slice(0, i), cab = id.slice(i + 1);
      const r = a.recap ? a.recap() : null, l = (liste || []).find(c => c.nom === cie);
      const m = CF.modele({ etat, id, classe: (a.classes() || []).find(c => c.id === id) || null,
        fixe: l && l.fixe && a.fixeDe ? a.fixeDe(cie, cab) : null,
        ligne: r ? r.lignes.find(x => x.classe.id === id) : null, ligneCie: r ? (r.lignesCie || []).find(x => x.compagnie === cie) : null,
        noms: a.nomsDesServices ? a.nomsDesServices() : {}, fournisseurs: a.fournisseurs ? a.fournisseurs() : null,
        trous: etapesSansEquipe(etat, id), commandes: ids, constantes: a.constantes ? a.constantes() : [] });
      const verrou = this.verrouille(), sel = PC().selectChemin(etat, { id, cabine: cab }, 'data-cf-chemin');
      return CF.html(m, { verrou, modifier: f.modifier, selectChemin: verrou ? sel.replace('<select ', '<select disabled ') : sel,
        copiables: ids.filter(x => x !== id).map(x => ({ id: x, libelle: P().libelleClasse(x) })), modele: f.modele,
        retirer: !!liste });
    }

    /**
     * Une vue de la page (évolution 28 e) : « liste », ou « recap », le récap des temps ; `id` : la commande venue de sa
     * fiche, sur sa rangée. Revenue à la liste, la page retrouve sa fiche ou son panneau.
     */
    voir(vue, id) {
      this.vue = vue === 'recap' ? 'recap' : 'liste';
      this.recapChoisie = this.vue === 'recap' ? id || null : null;
      this.rendre();
      const box = this.hote(); if (!box) return;
      const r = id && box.querySelector('#rg-recap tr[data-co-recap="' + CSS.escape(id) + '"]');
      if (r && r.scrollIntoView) r.scrollIntoView({ block: 'nearest' });
      const b = box.querySelector('[data-co-vue="' + this.vue + '"]'); if (b) b.focus({ preventScroll: true });
    }
    /** Les commandes de la page, dans l'ordre de la liste : les rangées du récap. */
    ordre() {
      return groupes({ liste: this.a.liste(), classes: this.a.classes(), avis: [], cheminDe: () => null, libelle: id => id,
        etat: this.a.etat ? this.a.etat() : null, noms: {} }).flatMap(g => g.commandes.map(x => x.id));
    }

    /**
     * Le récap des temps (évolution 28 e) : le panneau du tableau de tous les temps (reglages.js), que la page garde
     * hors de l'écran, posé à sa place. La page redessinée, il reste en place — le champ qu'on saisit, l'endroit où il a
     * défilé — : seul l'en-tête se refait.
     */
    poserRecap(box, html1) {
      const tableau = this.a.recapPanneau ? this.a.recapPanneau() : null, hote = box.querySelector('[data-co-hote-recap]');
      if (tableau && hote && hote.contains(tableau)) {
        const t = d.createElement('template'); t.innerHTML = html1;
        const neuf = t.content.querySelector('.co-entete'), vieux = box.querySelector('.co-entete');
        if (neuf && vieux) { vieux.replaceWith(neuf); this.dessine = html1; return true; }
      }
      box.innerHTML = this.dessine = html1;
      const ici = box.querySelector('[data-co-hote-recap]');
      if (tableau && ici) { ici.appendChild(tableau); if (this.a.rendreRecap) this.a.rendreRecap(); }
      return true;
    }

    /** Dessine la page ; le clavier reste où il était (le même champ, au même endroit du texte). */
    rendre() {
      const box = this.hote(); if (!box) return;
      const actif = box.contains(d.activeElement) ? d.activeElement : null;
      const cle = cleDuChamp(actif);
      if (this.vue === 'recap') {
        const html1 = html(this.donnees());
        if (html1 === this.dessine && box.querySelector('[data-co-hote-recap]')) return;
        this.poserRecap(box, html1);
        const ici = cle && box.querySelector(cle); if (ici && ici !== d.activeElement) ici.focus({ preventScroll: true });
        return;
      }
      // La fiche défile dans sa colonne : redessinée (un champ validé, un recalcul), elle reste où elle était.
      const avant = box.querySelector('.co-fiche'), haut = avant ? [avant.dataset.cle, avant.scrollTop] : null;
      const sel = actif && typeof actif.selectionStart === 'number' ? [actif.selectionStart, actif.selectionEnd] : null;
      const html1 = html(this.donnees());
      if (html1 === this.dessine && box.firstElementChild) return;
      box.innerHTML = this.dessine = html1;
      const apres = box.querySelector('.co-fiche');
      if (apres) { apres.dataset.cle = this.fiche ? this.fiche.id : ''; if (haut && haut[0] === apres.dataset.cle) apres.scrollTop = haut[1]; }
      const ici = cle && box.querySelector(cle);
      if (ici) { ici.focus({ preventScroll: true }); if (sel && typeof ici.setSelectionRange === 'function') try { ici.setSelectionRange(sel[0], sel[1]); } catch (e) { /* champ sans sélection */ } }
    }

    /** Le panneau d'ajout ; `o` (« L'ajouter », depuis « Contrôles » — évolution 26 e) : le nom et les classes, remplis. */
    ouvrirAjout(o = {}) {
      if (this.verrouille()) return;
      this.vue = 'liste';
      const noms = this.noms(), cabines = (o.cabines || []).length ? o.cabines.slice() : ['YC'];
      this.fiche = null;
      this.panneau = { genre: 'ajout', nom: String(o.nom || ''), fixe: false, cabines, mode: noms.length ? 'modele' : 'zero',
        modele: modeleParDefaut(noms, nom => (this.a.classesDe(nom) || []).length) };
      this.rendre();
      const l = this.hote().querySelector('.co-liste'); if (l) l.scrollTop = 0;   // les commandes à créer, en tête, se voient
      const champ = this.hote().querySelector('[data-co-champ="nom"]'); if (champ) champ.focus();
    }
    /** Ouvre le panneau d'une compagnie ; un second clic le ferme, sauf `rester` (on y vient de « Contrôles »). */
    ouvrirCompagnie(nom, rester) {
      if (this.panneau && this.panneau.genre === 'compagnie' && this.panneau.nom === nom && !rester) return this.fermer(nom);
      // Le panneau prend la place de la fiche ouverte (règle 7 : jamais un panneau dans un panneau).
      this.panneau = { genre: 'compagnie', nom }; this.fiche = null; this.vue = 'liste';
      this.rendre();
      const g = this.hote().querySelector('[data-co-compagnie="' + CSS.escape(nom) + '"]'); if (g && g.scrollIntoView) g.scrollIntoView({ block: 'nearest' });
      const t = this.hote().querySelector('[data-co-champ="renommer"]'); if (t) t.focus({ preventScroll: true });
    }
    fermer(revenirA) {
      const nom = revenirA || (this.panneau && this.panneau.genre === 'compagnie' ? this.panneau.nom : null), ajout = this.panneau && this.panneau.genre === 'ajout';
      this.panneau = null; this.rendre();
      const b = ajout ? this.hote().querySelector('[data-co-action="ouvrir-ajout"]') : nom ? this.hote().querySelector('[data-co-ouvrir="' + CSS.escape(nom) + '"]') : null;
      if (b) b.focus({ preventScroll: true });
    }

    /**
     * La fiche d'une commande, à droite de la liste (évolution 28 d) : le panneau ouvert se ferme ; le clavier va sur son
     * titre, la rangée reste en vue. `vise` ({fournisseur, service}, évolution 33) : on vient pour ce fournisseur — le
     * clavier va sur sa première case (à cette étape, si elle est dite), quand elle se coche ; sinon sur le titre.
     */
    ouvrirFiche(id, vise) {
      if (!id) return;
      // Un nom déjà tapé dans « Ajouter » : la fiche n'ouvre pas, le brouillon reste (on le valide ou on l'annule).
      const b = this.panneau;
      if (b && b.genre === 'ajout' && String(b.nom || '').trim()) {
        const c = this.hote().querySelector('[data-co-champ="nom"]'); if (c) c.focus();
        return;
      }
      this.panneau = null; this.vue = 'liste'; this.fiche = { id, modifier: [], modele: this.fiche ? this.fiche.modele : undefined };
      this.rendre();
      const box = this.hote(); if (!box) return;
      const r = box.querySelector('tr[data-co-commande="' + CSS.escape(id) + '"]'); if (r && r.scrollIntoView) r.scrollIntoView({ block: 'nearest' });
      const c = this.caseVisee(box, vise);
      if (c) { if (c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); return void c.focus({ preventScroll: true }); }
      const t = box.querySelector('.co-fiche .cf-titre');
      if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
    }
    /** La case « Se fournit chez » de ce fournisseur (à cette étape, sinon la première), qui se coche ; ou rien. */
    caseVisee(box, vise) {
      if (!(vise && vise.fournisseur)) return null;
      const f = '.co-fiche [data-cf-fournisseur="' + CSS.escape(vise.fournisseur) + '"]:not([disabled])';
      return (vise.service && box.querySelector(f + '[data-service="' + CSS.escape(vise.service) + '"]')) || box.querySelector(f);
    }
    /** Les commandes de la liste, dans son ordre (celles que la page montre). */
    commandesDeLaListe() {
      const gs = groupes({ liste: this.a.liste(), classes: this.a.classes(), avis: this.a.avis(), cheminDe: this.a.cheminDe, libelle: id => P().libelleClasse(id),
        etat: this.a.etat ? this.a.etat() : null, noms: this.a.nomsDesServices ? this.a.nomsDesServices() : {} });
      return gs.flatMap(g => g.commandes.map(x => x.id));
    }
    /** Referme la fiche : la liste entière revient ; le clavier, sur la rangée de la commande. */
    fermerFiche() {
      const id = this.fiche && this.fiche.id; this.fiche = null; this.rendre();
      const l = id && this.hote().querySelector('tr[data-co-commande="' + CSS.escape(id) + '"]'); if (l) l.focus({ preventScroll: true });
    }

    /** Un lien ou un geste de la fiche : ouvrir une équipe, le chemin ; modifier, copier, retirer (du programme, ou de la
     *  liste), comparer. */
    gesteFiche(el) {
      const f = this.fiche, x = el.dataset; if (!f) return;
      if (x.cfEquipe) return void (this.a.ouvrirEquipe && this.a.ouvrirEquipe(x.cfEquipe, x.service));
      if (x.cfVoirChemin !== undefined) return void (this.a.voirChemin && this.a.voirChemin(f.id));
      if (x.cfAction === 'comparer') return this.voir('recap', f.id);
      if (el.disabled || this.verrouille()) return;
      if (x.cfModifier) {
        // « modifier » : son temps par vol, à elle, part de celui de toutes les compagnies de sa classe.
        if (!f.modifier.includes(x.cfModifier)) f.modifier = [...f.modifier, x.cfModifier];
        this.rendre();
        const c = this.hote().querySelector('.co-fiche input[data-rg-champ="recap"][data-service="' + CSS.escape(x.cfModifier) + '"]');
        if (c) { c.focus(); if (c.select) c.select(); }
        return;
      }
      if (x.cfAction === 'copier') {
        const s = this.hote().querySelector('.co-fiche [data-cf-modele]'); if (!s || !s.value || !this.a.copier) return;
        const refus = this.a.copier(s.value, f.id);
        f.modifier = []; this.rendre();
        const C = root.OrlyChamps, s2 = this.hote().querySelector('.co-fiche [data-cf-modele]');
        if (refus && s2 && C && C.refuser) C.refuser(s2, refus);
        return;
      }
      if (x.cfAction === 'retirer-programme') return this.retirerDuProgramme(f.id);
      if (x.cfAction === 'retirer') {
        // « Ôter de la liste » : le geste du panneau de la compagnie, qui ôte sa classe de la liste.
        const i = f.id.lastIndexOf('/'), cie = f.id.slice(0, i);
        const refus = this.a.classe(cie, f.id.slice(i + 1), false);
        if (!refus) this.fiche = null;
        this.rendre();
        const C = root.OrlyChamps, r = refus && this.hote().querySelector('.co-fiche [data-cf-action="retirer"]');
        if (r && C && C.refuser) { C.refuser(r, refus); return r.focus({ preventScroll: true }); }
        const b = this.hote().querySelector('[data-co-ouvrir="' + CSS.escape(cie) + '"]'); if (b) b.focus({ preventScroll: true });
      }
    }

    /**
     * « Retirer du programme » (retouche 45b.1 c), depuis la fiche, sur toute unité : le geste des rangées de « Détails ›
     * Commandes » d'avant le prompt 45b et de « Chemins » (ateliers.js `supprimerClasse`), un pas de l'historique
     * (« Annuler », ↶). L'adaptateur de la page ne le porte pas : il se prend à l'unité, `Sim.ateliers`. La fiche se ferme ;
     * le clavier va à la rangée de sa compagnie, ou au haut de la liste.
     */
    retirerDuProgramme(id) {
      const at = root.Sim && root.Sim.ateliers; if (!at || typeof at.supprimerClasse !== 'function') return;
      this.fiche = null;
      at.supprimerClasse(id);
      this.rendre();
      const cie = id.slice(0, id.lastIndexOf('/')), box = this.hote();
      const b = box && (box.querySelector('[data-co-ouvrir="' + CSS.escape(cie) + '"]') || box.querySelector('tr[data-co-commande]'));
      if (b) b.focus({ preventScroll: true });
    }

    /**
     * Pendant la frappe du nom, la page ne se redessine pas (rendu.js garde le champ jusqu'à sa validation) : seuls
     * l'aperçu de la pastille et les commandes à créer suivent, à leur place.
     */
    frappe(b) {
      const box = this.hote(); if (!box) return;
      const a = box.querySelector('.co-apercu'); if (a) a.innerHTML = this.apercu(b.nom);
      const r = box.querySelector('.co-refus'); if (r) r.remove();
      const t = box.querySelector('tbody.co-prevues');
      if (t) t.innerHTML = rangeesPrevues(prevues(b, { classesDe: this.a.classesDe, cheminDe: this.a.cheminDe, cheminHabituel: this.a.cheminHabituel }), !!this.a.liste())
        .replace(/^<tbody[^>]*>|<\/tbody>$/g, '');
      this.dessine = null;
    }

    /** Un champ du panneau d'ajout a changé : le brouillon suit, la page aussi. */
    saisir(el) {
      const b = this.panneau; if (!b || b.genre !== 'ajout') return;
      const k = el.dataset.coChamp;
      if (k === 'nom') { b.nom = el.value; b.refus = ''; return this.frappe(b); }
      if (k === 'type') b.fixe = el.value === 'fixe';
      else if (k === 'cabine') b.cabines = P().CABINES.filter(c => (c === el.value ? el.checked : b.cabines.includes(c)));
      else if (k === 'mode') b.mode = el.value;
      else if (k === 'modele') b.modele = el.value;
      b.refus = '';
      this.rendre();
    }

    valider() {
      const b = this.panneau; if (!b || b.genre !== 'ajout' || this.verrouille()) return;
      const refus = this.a.ajouter({ nom: b.nom, fixe: b.fixe, cabines: b.cabines.slice(), modele: b.mode === 'modele' ? b.modele : null });
      if (refus) { b.refus = refus; this.rendre(); const c = this.hote().querySelector('[data-co-champ="nom"]'); if (c) c.focus(); return; }
      const nom = String(b.nom).trim().toUpperCase();
      this.panneau = null; this.rendre();
      const n = this.hote().querySelector('[data-co-ouvrir="' + CSS.escape(nom) + '"]'); if (n) n.focus({ preventScroll: true });
    }

    renommer(el) {
      const p = this.panneau; if (!p || p.genre !== 'compagnie' || this.verrouille() || this.renommage) return;
      const neuf = String(el.value || '').trim().toUpperCase();
      if (neuf === p.nom) return;
      // Le calcul qui suit redessine la page : le champ quitté envoie son « change » pendant ce temps — c'est le même geste.
      let refus;
      this.renommage = true;
      try { refus = this.a.renommer(p.nom, el.value); } finally { this.renommage = false; }
      if (refus) { p.refus = refus; this.rendre(); return; }
      p.nom = neuf; p.refus = ''; this.rendre();
    }

    /** Une valeur d'une commande fixe : la quantité, l'heure, un jour. Refusée, le champ reprend sa valeur et dit pourquoi. */
    reglerFixe(nom, el) {
      const cab = el.dataset.coFixe, k = el.dataset.coFixeChamp, f = this.a.fixeDe(nom, cab);
      const o = k === 'quantite' ? { quantite: el.value } : k === 'heure' ? { heure: el.value } : { jour: +k.slice(5), coche: el.checked };
      if (k === 'quantite' && /^\d+$/.test(String(el.value).trim()) && Number(el.value) === f.quantite) return;
      if (k === 'heure' && el.value === f.heure) return;
      const refus = this.a.fixe(nom, cab, o);
      if (!refus) return this.rendre();
      if (el.type === 'checkbox') el.checked = !el.checked; else el.value = el.defaultValue;
      const C = root.OrlyChamps; if (C && C.refuser) C.refuser(el, refus);
    }

    /** Le délai de la compagnie (évolution 52 b). Refusé, le champ reprend sa valeur et dit pourquoi. */
    reglerDelai(nom, el) {
      if (!this.a.delai) return;
      const t = String(el.value).trim(), avant = this.a.delaiDe(nom);
      if (t === '' ? avant === null : /^\d+$/.test(t) && Number(t) === avant) return;
      const refus = this.a.delai(nom, el.value);
      if (!refus) return this.rendre();
      el.value = el.defaultValue;
      const C = root.OrlyChamps; if (C && C.refuser) C.refuser(el, refus);
    }

    lier() {
      const dans = e => e.target.closest && e.target.closest('#mu-commandes');
      d.addEventListener('click', e => {
        if (!dans(e)) return;
        const o = e.target.closest('[data-co-ouvrir]');
        if (o) return this.ouvrirCompagnie(o.dataset.coOuvrir);
        const v = e.target.closest('[data-co-vue]');
        if (v) return this.voir(v.dataset.coVue);
        // La fiche d'une commande (évolution 28 d) : un clic sur sa rangée ; ses liens et ses gestes.
        const cf = e.target.closest('.co-fiche [data-cf-equipe], .co-fiche [data-cf-voir-chemin], .co-fiche [data-cf-modifier], .co-fiche [data-cf-action]');
        if (cf) { if (cf.tagName === 'A') e.preventDefault(); return this.gesteFiche(cf); }
        const rang = e.target.closest('tr[data-co-commande]');
        if (rang && !e.target.closest('a,button,input,select,label')) return this.ouvrirFiche(rang.dataset.coCommande);
        const t = e.target.closest('[data-pa-teinte]'), p = this.panneau;
        if (t && p && p.genre === 'compagnie' && !this.verrouille()) { this.a.couleur(p.nom, +t.dataset.paTeinte); return this.rendre(); }
        const b = e.target.closest('[data-co-action]'); if (!b || b.disabled) return;
        const quoi = b.dataset.coAction;
        if (quoi === 'ouvrir-ajout') return this.panneau && this.panneau.genre === 'ajout' && this.vue === 'liste' ? this.fermer() : this.ouvrirAjout();
        if (quoi === 'annuler' || quoi === 'fermer') return this.fermer();
        if (quoi === 'valider') return this.valider();
        if (quoi === 'retirer' && p && p.genre === 'compagnie' && !this.verrouille()) { const nom = p.nom; this.panneau = null; this.a.retirer(nom); this.rendre(); const f = this.hote().querySelector('[data-co-action="ouvrir-ajout"]'); if (f) f.focus(); }
      });
      d.addEventListener('input', e => { if (dans(e) && e.target.dataset.coChamp === 'nom') this.saisir(e.target); });
      // Un bouton de souris enfoncé : un réglage qu'il fait valider attend la fin du clic.
      d.addEventListener('pointerdown', () => { this.appui = true; }, true);
      d.addEventListener('pointerup', () => { this.appui = false; const f = this.apres; this.apres = null; if (f) f(); }, true);
      d.addEventListener('change', e => {
        if (!dans(e)) return;
        const el = e.target, p = this.panneau;
        if (el.dataset.coChamp === 'renommer') return this.renommer(el);
        // La fiche d'une commande (évolution 28 d) : son chemin, l'équipe d'une étape « à compléter », le modèle à copier.
        const f = this.fiche;
        if (f && el.dataset.cfChemin !== undefined && !this.verrouille()) { this.a.chemin(f.id, el.value); return this.rendre(); }
        if (f && el.dataset.cfChoisir && el.value && !this.verrouille()) {
          // L'équipe choisie : le choix devient son lien ; le clavier y va (ou sur la rangée de l'étape).
          const svc = el.dataset.cfChoisir;
          this.a.equipe(svc, f.id, el.value); this.rendre();
          const h = this.hote(), q = CSS.escape(svc);
          const l = h.querySelector('.co-fiche [data-cf-equipe][data-service="' + q + '"]') || h.querySelector('.co-fiche [data-cf-choisir="' + q + '"]');
          if (l) l.focus({ preventScroll: true });
          return;
        }
        if (f && el.dataset.cfModele !== undefined) { f.modele = el.value; return; }
        // « Se fournit chez » (évolution 33) : pour cette commande seule ; la notification propose de faire pareil.
        if (f && el.dataset.cfFournisseur && !this.verrouille() && this.a.fournisseur) {
          this.a.fournisseur(f.id, el.dataset.service, el.dataset.cfFournisseur, el.checked, this.commandesDeLaListe());
          return this.rendre();
        }
        if (el.dataset.coClasse && p && p.genre === 'compagnie' && !this.verrouille()) { this.a.classe(p.nom, el.dataset.coClasse, el.checked); return this.rendre(); }
        if (el.dataset.coChamp === 'type-cie' && p && p.genre === 'compagnie' && !this.verrouille()) { this.a.type(p.nom, el.value === 'fixe'); return this.rendre(); }
        // « Part en camion », « Revient à la plonge » (évolution 27 b).
        if (el.dataset.coDepart && p && p.genre === 'compagnie' && !this.verrouille()) { this.a.depart(p.nom, { [el.dataset.coDepart]: el.checked }); return this.rendre(); }
        // Une quantité ou une heure se règle une fois le clavier parti (Tab), ou le clic fini (une case cochée juste après
        // la saisie garde son clic) : le dessin neuf garde le clavier où il est allé.
        if (el.dataset.coFixe && p && p.genre === 'compagnie' && !this.verrouille()) {
          const nom = p.nom;
          if (el.type === 'checkbox') return this.reglerFixe(nom, el);
          const faire = () => root.setTimeout(() => this.reglerFixe(nom, el), 0);
          if (this.appui) this.apres = faire; else faire();
          return;
        }
        // Le délai (évolution 52 b) : réglé une fois le clavier parti, ou le clic fini, comme une commande fixe.
        if (el.dataset.coChamp === 'delai' && p && p.genre === 'compagnie' && !this.verrouille()) {
          const nom = p.nom, faire = () => root.setTimeout(() => this.reglerDelai(nom, el), 0);
          if (this.appui) this.apres = faire; else faire();
          return;
        }
        // Le nom validé (ou quitté) : la page se redessine, avec lui.
        if (el.dataset.coChamp === 'nom') return this.rendre();
        if (el.dataset.coChamp) this.saisir(el);
      });
      d.addEventListener('keydown', e => {
        if (!dans(e)) return;
        if (e.key === 'Escape' && this.panneau && this.vue === 'liste') { e.preventDefault(); e.stopPropagation(); return this.fermer(); }
        // Échap dans un champ de la fiche ne la ferme pas : la valeur tapée n'est pas perdue.
        if (e.key === 'Escape' && this.fiche && this.vue === 'liste' && !e.target.matches('input, select, textarea')) { e.preventDefault(); e.stopPropagation(); return this.fermerFiche(); }
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-co-commande]')) { e.preventDefault(); return this.ouvrirFiche(e.target.dataset.coCommande); }
        if (e.key === 'Enter' && e.target.dataset.coChamp === 'nom') { e.preventDefault(); return this.valider(); }
        if (e.key === 'Enter' && e.target.dataset.coChamp === 'renommer') { e.preventDefault(); return this.renommer(e.target); }
        if (e.key === 'Enter' && e.target.dataset.coChamp === 'delai' && this.panneau && this.panneau.genre === 'compagnie' && !this.verrouille()) {
          e.preventDefault(); return this.reglerDelai(this.panneau.nom, e.target);
        }
        if (root.OrlyPastilles && root.OrlyPastilles.clavierTeintes) root.OrlyPastilles.clavierTeintes(e);
      });
    }
  }

  root.OrlyCommandesPage = { ...api, PageCommandes };
})(typeof window !== 'undefined' ? window : globalThis);
