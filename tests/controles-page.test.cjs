/* « Contrôles » (version 1, évolution 22 d) — deux pages et un panneau en un, sans navigateur : où mène chaque avis, le
 * nom de son bouton, la ligne d'état, les trois colonnes. Services, équipes, compagnies et vols fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../avis.js');
const C = require('../controles-page.js');

const sources = () => ({
  anomalies: [
    { code: 'commande-absente', message: 'Montage : SUD/YC n’a aucun vol ce jour-là : elle n’est pas dans la journée.', service: 'montage', atelier: 'mo' },
    { code: 'handling-sans', message: '2 vols EST : aucun handling ne charge cette compagnie.', compagnie: 'EST', service: 'quais', atelier: 'h1' },
    { code: 'cycle', message: 'Le chemin « Complet » tourne en rond.' },
    { code: 'poste', message: 'Montage : le poste finit avant le travail.', service: 'montage', atelier: 'mo' },
    { code: 'bouchon', message: 'Plonge : 40 unités attendent à 14:00.', service: 'plonge' },
    { code: 'bareme', message: 'Dressage : aucun temps par vol pour « Dressage ».', service: 'dressage', atelier: 'dr' },
    { code: 'parcours-trou', message: '« Dotation » est sur le chemin de 2 commandes, mais aucune équipe ne l’y prépare.', service: 'dotation', classes: ['NO/BC', 'SU/BC'] },
    { code: 'hors-parcours', message: 'Montage bis : ZEN/YC est cochée ici, mais son chemin ne passe pas par « Montage bis ».', service: 'montage-bis', atelier: 'mob', classes: ['ZEN/YC'] }
  ],
  fantomes: [{ id: 'vieux', nom: 'Vieux service', cases: 2, chemins: 1 }],
  liens: [
    { texte: 'Quais ne livre à personne. Normal en bout de chaîne.', grave: false },
    { texte: 'Magasin fournit sans avoir d’équipe.', grave: true }
  ],
  etapes: [
    { id: 'vols', titre: 'Les vols de la journée', texte: 'Aucun vol : importez votre programme.', page: 'v-programme' },
    { id: 'flux', titre: 'Les chemins de production', texte: '3 commandes n’ont pas de chemin.', page: 'mu-flux' },
    { id: 'services', titre: 'Vos services et leurs équipes', texte: '…', page: 'mu-services', services: [{ id: 'cuisine', nom: 'Cuisine' }, { id: 'prepa', nom: 'Prépa' }] },
    { id: 'commandes', titre: 'Chaque commande a quelqu’un pour la préparer', texte: '2 commandes ne sont préparées par aucune équipe.', page: 'mu-services' }
  ]
});
const NOMS = { 'mu-services': 'Services et équipes', 'mu-flux': 'Chemins', 'u-liens': 'Liens entre services', 'j-chiffres': 'Synthèse', 'v-programme': 'Programme des vols' };
const nomPage = id => NOMS[id] || id;
const par = (l, debut) => l.find(p => p.titre.startsWith(debut));

test('chaque avis mène à la page et à l’endroit où il se règle', () => {
  const l = A.lister(sources());
  const d = debut => C.destination(par(l, debut));
  // Une étape du chemin que personne ne prépare : « Chemins », le tableau de l'étape, la première commande en évidence.
  assert.deepEqual(d('« Dotation »'), { page: 'mu-flux', service: 'dotation', commande: 'NO/BC' });
  // Un point d'une équipe : sa fiche — sur la case de la commande cochée hors de son chemin (correction 23 c). Un service
  // sans temps par vol : la section des temps de sa fiche.
  assert.deepEqual(d('Montage bis'), { page: 'mu-services', equipe: 'mob', service: 'montage-bis', commande: 'ZEN/YC' });
  assert.deepEqual(d('Dressage'), { page: 'mu-services', service: 'dressage', lieu: 'temps' });
  // Une compagnie qu'aucun handling ne charge : l'équipe du handling.
  assert.deepEqual(d('2 vols EST'), { page: 'mu-services', equipe: 'h1', service: 'quais' });
  // Un service supprimé encore cité : les services supprimés ; un avis des liens : « Liens entre services ».
  assert.deepEqual(d('« Vieux service »'), { page: 'mu-services', lieu: 'supprimes' });
  assert.deepEqual(d('Magasin'), { page: 'u-liens' });
  assert.deepEqual(d('Quais ne livre'), { page: 'u-liens' });
  // Le chemin qui tourne en rond : « Chemins ». Les étapes : leur page ; celle des services, le premier à compléter.
  assert.deepEqual(d('Le chemin'), { page: 'mu-flux' });
  assert.deepEqual(d('Les vols'), { page: 'v-programme' });
  assert.deepEqual(d('Les chemins de production'), { page: 'mu-flux' });
  assert.deepEqual(d('Vos services'), { page: 'mu-services', service: 'cuisine' });
  assert.deepEqual(d('Chaque commande'), { page: 'mu-services' });
  // Ce que la journée montre se lit dans la Synthèse — sur la ligne de son service (correction 23 c) ; une commande sans
  // vol, dans la fiche de son équipe.
  assert.deepEqual(d('Montage : le poste'), { page: 'j-chiffres', service: 'montage' });
  assert.deepEqual(d('Montage : SUD/YC'), { page: 'mu-services', equipe: 'mo', service: 'montage' });
  // Un avis qui ne mène nulle part ailleurs : pas de bouton.
  assert.equal(C.destination({ niveau: 'corriger', titre: 'x', page: 'mu-pas' }), null);
  assert.equal(C.destination(null), null);
  assert.equal(C.bouton({ niveau: 'corriger', titre: 'x', page: 'mu-pas' }, nomPage), null);
});

test('le bouton d’un avis porte le nom de sa destination : « Régler dans… » ; une information se lit : « Voir dans… »', () => {
  const l = A.lister(sources());
  const b = debut => C.bouton(par(l, debut), nomPage).texte;
  assert.equal(b('« Dotation »'), 'Régler dans Chemins');
  assert.equal(b('Montage bis'), 'Régler dans Services et équipes');
  assert.equal(b('Magasin'), 'Régler dans Liens entre services');
  assert.equal(b('Les vols'), 'Régler dans Programme des vols');
  assert.equal(b('Montage : le poste'), 'Voir dans Synthèse');
  assert.equal(b('Quais ne livre'), 'Voir dans Liens entre services');
  // Tous les avis de ce registre ont leur bouton.
  for (const p of l) assert.ok(C.bouton(p, nomPage), p.titre);
});

test('la ligne d’état : où en est le calcul, le dernier réglage changé et son heure', () => {
  assert.equal(C.etatDuCalcul(null), 'vide');
  assert.equal(C.etatDuCalcul({ ok: true, lots: [] }), 'vide');
  assert.equal(C.etatDuCalcul({ ok: true, lots: [{}] }), 'ok');
  assert.equal(C.etatDuCalcul({ ok: false, lots: [{}] }), 'arret');
  const a = new Date(2031, 2, 4, 9, 5).getTime(), plusTard = new Date(2031, 2, 4, 17, 0).getTime(), lendemain = new Date(2031, 2, 5, 8, 0).getTime();
  assert.equal(C.direDernier({ a, texte: 'Plonge livre maintenant Dotation, dans « Complet ».' }, plusTard), 'Dernier réglage changé à 09:05 : Plonge livre maintenant Dotation, dans « Complet ».');
  // Un autre jour : sa date. Sans annonce : ce que l'historique règle.
  // Évolution 37 (PROMPT 45e) : la ligne tient en moins de douze mots ; le texte entier, derrière le « ? » de la page.
  assert.equal(C.direDernier({ a, texte: '', domaine: 'bareme' }, lendemain), 'Dernier réglage changé le 04/03 à 09:05 : les temps par…');
  assert.equal(C.direDernier({ a, texte: '', domaine: 'bareme' }, lendemain, { entier: true }), 'Dernier réglage changé le 04/03 à 09:05 : les temps par vol et les réglages');
  assert.equal(C.direDernier({ a, domaine: 'inconnu' }, plusTard), 'Dernier réglage changé à 09:05.');
  assert.equal(C.direDernier(null, plusTard), 'Aucun réglage changé dans ce navigateur pour l’instant.');
  assert.equal(C.direDernier({ a: 'hier' }, plusTard), 'Aucun réglage changé dans ce navigateur pour l’instant.');
  // Une annonce très longue est coupée.
  assert.ok(C.direDernier({ a, texte: 'x'.repeat(400) }, plusTard).length < 200);
});

test('évolution 37 : la ligne du dernier réglage tient en moins de douze mots, « … » au bout ; le texte entier à part', () => {
  const nMots = t => (String(t).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu) || []).length;
  const a = new Date(2031, 2, 4, 9, 5).getTime(), plusTard = new Date(2031, 2, 4, 17, 0).getTime(), lendemain = new Date(2031, 2, 5, 8, 0).getTime();
  const long = 'Le compte du matériel est tenu : déclarez la plonge et les équipes qui en emportent.';
  for (const quand of [plusTard, lendemain]) {
    const ligne = C.direDernier({ a, texte: long }, quand);
    assert.ok(nMots(ligne) < 12, ligne);
    assert.match(ligne, /^Dernier réglage changé (le 04\/03 )?à 09:05 : Le compte du[^:]*…$/, ligne);
    assert.equal(C.direDernier({ a, texte: long }, quand, { entier: true }).endsWith(' : ' + long), true);
  }
  // Coupé après ses premiers mots, sans la ponctuation qui finissait le dernier gardé.
  assert.equal(C.couperMots('Retours : le lendemain du départ, à la même heure.', 6), 'Retours : le lendemain du départ, à…');
  assert.equal(C.couperMots('Retours : le lendemain du départ, à la même heure.', 5), 'Retours : le lendemain du départ…');
  // Assez court : tel quel.
  assert.equal(C.couperMots('Seuils d’alerte : les défauts.', 6), 'Seuils d’alerte : les défauts.');
  assert.equal(C.direDernier({ a, texte: 'Seuils d’alerte : les défauts.' }, plusTard), 'Dernier réglage changé à 09:05 : Seuils d’alerte : les défauts.');
  // Les deux historiques nouveaux de « Réglages » se disent aussi quand le geste n'a rien annoncé.
  assert.equal(C.direDernier({ a, domaine: 'seuils' }, plusTard), 'Dernier réglage changé à 09:05 : les seuils d’alerte');
  assert.equal(C.direDernier({ a, domaine: 'horaires' }, plusTard), 'Dernier réglage changé à 09:05 : les horaires des vols');
});

test('la page : la ligne d’état, puis trois colonnes — un point par constat, au même niveau que ses avis', () => {
  const l = A.lister(sources());
  const html = C.html(l, { etat: 'ok', dernier: null, maintenant: 0, nomPage });
  assert.match(html, /<div class="ct-etat ok" data-ct-etat="ok"[^>]*>[^]*?Le calcul est à jour[^]*?Aucun réglage changé[^]*?data-page="j-chiffres">Voir la Synthèse →<\/button>/);
  const iB = html.indexOf('data-ct-niveau="bloquant"'), iC = html.indexOf('data-ct-niveau="corriger"'), iI = html.indexOf('data-ct-niveau="information"');
  assert.ok(iB > 0 && iB < iC && iC < iI, 'bloquant, à corriger, puis information');
  // Chaque colonne compte ses points (évolution 43 b : un point par constat) ; ici, chaque avis est d'une sorte à lui : un
  // point par avis, au même niveau. Le point dit son constat, plus le texte d'avant (il est dans son panneau).
  const n = A.parNiveau(l), pts = C.pointsDe(l);
  assert.deepEqual(n, { bloquant: 3, corriger: 8, information: 4 });
  assert.deepEqual(A.parNiveau(pts), n);
  for (const [id, nom] of [['bloquant', 'Bloquant'], ['corriger', 'À corriger'], ['information', 'Information']]) {
    const col = html.slice(html.indexOf(`data-ct-niveau="${id}"`), id === 'information' ? undefined : html.indexOf('<section', html.indexOf(`data-ct-niveau="${id}"`)));
    assert.match(col, new RegExp('<span>' + nom + '</span><span class="ct-n">' + n[id] + '</span>'));
    assert.equal((col.match(/class="ct-point"/g) || []).length, n[id], nom + ' : un point par constat');
    for (const pt of pts.filter(x => x.niveau === id)) assert.ok(col.includes('<b>' + pt.constat + '</b>'), pt.constat);
    assert.equal((col.match(/data-ct-aide=/g) || []).length, n[id], nom + ' : un « ? » par point');
  }
  assert.deepEqual(C.colonnes(l).map(c => [c.niveau.id, c.avis.length]), [['bloquant', 3], ['corriger', 8], ['information', 4]]);
  // Les informations : toutes se lisent, sans repli (PROMPT 45c f ; avant : trois d'emblée, les suivantes repliées).
  const infos = html.slice(iI);
  assert.equal(C.INFOS_VISIBLES, undefined);
  assert.equal((infos.match(/class="ct-point"/g) || []).length, 4);
  assert.doesNotMatch(html, /<details|ct-plus/);
  // Chaque point a son bouton, nommé par sa destination ; « C'est voulu » quand il en a un. « Vos services et leurs
  // équipes » porte ici sur deux services : un point groupé, qui mène au premier (évolution 43 b ; avant, un bouton par
  // service — correction 23 c —, qui sont maintenant dans la liste de son panneau).
  assert.equal((html.match(/data-ct-aller=/g) || []).length, l.length);
  assert.equal((html.match(/data-ct-aller="\d+" data-ct-page=/g) || []).length, l.length, 'le premier bouton de chaque avis');
  assert.match(html, /data-ct-page="mu-flux">Régler dans Chemins →<\/button>/);
  assert.match(html, /data-ct-page="j-chiffres">Voir dans Synthèse →<\/button>/);
  assert.equal((html.match(/data-ct-voulu=/g) || []).length, 1);
  assert.match(html, /data-ct-voulu="EST" aria-label="C’est voulu : pas de chargement pour cette compagnie \(EST\)"[^>]*>C’est voulu<\/button>/);
});

test('une colonne vide le dit en peu de mots', () => {
  const infos = A.lister({ anomalies: [{ code: 'commande-absente', message: 'Montage : SUD/YC n’a aucun vol ce jour-là.', service: 'montage' }] });
  const html = C.html(infos, { etat: 'vide', nomPage });
  assert.match(html, /data-ct-etat="vide"[^]*?Rien à calculer/);
  assert.match(html, /<section class="ct-niveau bloquant vide"[^]*?<span class="ct-n">0<\/span>[^]*?<p class="ct-vide">[^]*?Rien de bloquant\.<\/p>/);
  assert.match(html, /<section class="ct-niveau corriger vide"[^]*?<p class="ct-vide">[^]*?Rien à corriger\.<\/p>/);
  assert.doesNotMatch(html, /ct-plus/);
  assert.equal((html.match(/class="ct-point"/g) || []).length, 1);
  const vide = C.html([], { etat: 'arret', nomPage });
  assert.match(vide, /Le calcul est arrêté par un point bloquant/);
  assert.match(vide, /<section class="ct-niveau information vide"[^]*?Aucune information\./);
  assert.equal((vide.match(/class="ct-vide"/g) || []).length, 3);
  // Un état inconnu se lit comme « rien à calculer ».
  assert.match(C.html([], { etat: 'autre', nomPage }), /data-ct-etat="vide"/);
});

test('le texte venu d’un fichier est échappé avant d’entrer dans la page', () => {
  const l = A.lister({ anomalies: [{ code: 'bareme', message: '<img src=x onerror=alert(1)> : aucun temps par vol', service: 'a"b' },
    { code: 'handling-sans', message: '2 vols : aucun handling', compagnie: '"><b>X' }], fantomes: [{ id: 'f', nom: '<b>Faux</b>', cases: 1, chemins: 0 }] });
  const o = { etat: 'ok', dernier: { a: 0, texte: '<script>alert(2)</script>' }, maintenant: 0, nomPage: id => '<i>' + id + '</i>' };
  const html = C.html(l, o);
  assert.doesNotMatch(html, /<img|<b>Faux|<i>|<script|"><b>X/);
  assert.match(html, /« a&quot;b » n’a pas de temps par vol\./);
  assert.match(html, /« &lt;b&gt;Faux&lt;\/b&gt; » n’existe plus/);
  assert.match(html, /data-ct-voulu="&quot;&gt;&lt;b&gt;X"/);
  assert.match(html, /&lt;script&gt;alert\(2\)&lt;\/script&gt;/);
  // Évolution 43 (b) : le texte d'avant se lit dans le panneau du point, échappé lui aussi.
  const panneaux = C.pointsDe(l).map(pt => C.panneau(pt, l, o)).join('');
  assert.doesNotMatch(panneaux, /<img|<b>Faux|<i>|"><b>X/);
  assert.match(panneaux, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('en lecture seule (évolution 23 d) : la page se lit en entier ; « Régler dans… » et « C’est voulu » sont grisés, avec leur raison', () => {
  const l = A.lister(sources());
  const base = { etat: 'ok', dernier: null, maintenant: 0, nomPage };
  const avant = C.html(l, base);
  // Hors lecture seule, rien ne change : la page d'avant, au caractère près, même si l'on dit quelles pages se ferment.
  assert.equal(C.html(l, { ...base, verrou: false, ferme: () => true, motFerme: 'Paramétrage verrouillé' }), avant);
  assert.doesNotMatch(avant, /disabled|ct-raison/);

  const FERMEES = new Set(['mu-services', 'mu-flux', 'u-liens', 'v-programme']);
  const html = C.html(l, { ...base, verrou: true, ferme: id => FERMEES.has(id), motFerme: 'Paramétrage verrouillé' });
  // La page se lit en entier : la ligne d'état, les trois colonnes, chaque point avec son titre et son détail.
  assert.match(html, /data-ct-etat="ok"[^]*?Le calcul est à jour[^]*?data-page="j-chiffres">Voir la Synthèse →<\/button>/);
  assert.equal((html.match(/class="ct-point"/g) || []).length, l.length);
  const sansGestes = h => h.replace(/<div class="ct-gestes">[^]*?<\/div>/g, '');
  assert.equal(sansGestes(html), sansGestes(avant), 'hors de ses boutons, la page est celle d’avant');
  // Chaque bouton qui mène à un réglage est grisé ; ceux qui mènent à un résultat marchent.
  const boutons = [...html.matchAll(/<button type="button" class="btn btn-sm[^"]*" data-ct-aller="(\d+)" data-ct-page="([^"]+)"([^>]*)>([^<]*)<\/button>/g)]
    .map(m => ({ i: +m[1], page: m[2], attrs: m[3], texte: m[4] }));
  assert.equal(boutons.length, l.length);
  assert.ok(boutons.some(b => FERMEES.has(b.page)) && boutons.some(b => !FERMEES.has(b.page)), 'des deux sortes');
  for (const b of boutons) {
    if (FERMEES.has(b.page)) assert.equal(b.attrs, ` disabled aria-describedby="ct-raison-${b.i}"`, b.texte);
    else assert.equal(b.attrs, '', b.texte + ' : un résultat, le bouton marche');
  }
  assert.match(html, /data-ct-page="mu-flux" disabled aria-describedby="ct-raison-\d+">Régler dans Chemins →<\/button>/);
  assert.match(html, /data-ct-page="j-chiffres">Voir dans Synthèse →<\/button>/);
  // « C'est voulu » change un réglage : grisé, toujours.
  assert.match(html, /data-ct-voulu="EST" disabled aria-describedby="ct-raison-(\d+)" aria-label=/);
  assert.equal((html.match(/data-ct-voulu=/g) || []).length, 1);
  // La raison, une fois par point qui a un bouton grisé, à la suite de ses boutons ; aucun point sans bouton grisé n'en a.
  const grises = new Set(boutons.filter(b => FERMEES.has(b.page)).map(b => b.i));
  const raisons = [...html.matchAll(/<small class="ct-raison" id="ct-raison-(\d+)">([^<]*)<\/small><\/div>/g)];
  assert.deepEqual(raisons.map(m => +m[1]).sort((a, b) => a - b), [...grises].sort((a, b) => a - b));
  for (const m of raisons) assert.equal(m[2], 'Paramétrage verrouillé');
  assert.equal(new Set(raisons.map(m => m[1])).size, raisons.length, 'un identifiant par raison');
  // Sans mot donné : celui de la lecture seule, par défaut.
  assert.match(C.html(l, { ...base, verrou: true, ferme: () => true }), /<small class="ct-raison" id="ct-raison-\d+">Paramétrage verrouillé<\/small>/);
  // Un avis dont le seul geste est « C'est voulu », sans destination fermée : sa raison est dite quand même.
  const un = A.lister({ anomalies: [{ code: 'handling-sans', message: '2 vols EST : aucun handling ne charge cette compagnie.', compagnie: 'EST', service: 'quais', atelier: 'h1' }] });
  const seul = C.html(un, { ...base, verrou: true, ferme: () => false });
  assert.match(seul, /data-ct-voulu="EST" disabled aria-describedby="ct-raison-0"/);
  assert.match(seul, /<small class="ct-raison" id="ct-raison-0">Paramétrage verrouillé<\/small>/);
  // Le texte venu d'un fichier reste échappé.
  const mal = A.lister({ anomalies: [{ code: 'handling-sans', message: '2 vols : aucun handling', compagnie: '"><b>X' }] });
  assert.doesNotMatch(C.html(mal, { ...base, verrou: true, ferme: () => true, motFerme: '<i>mot</i>' }), /"><b>X|<i>mot/);
});

test('évolution 33 : un avis qui parle d’un lien de fournisseur mène à la fiche d’une de ses commandes', () => {
  const liste = A.lister({
    // Un fournisseur sans équipe, sur le chemin de ses clients : il se règle dans la fiche d'une commande.
    anomalies: [{ code: 'parcours-trou', message: '« Réception » est sur le chemin de 2 commandes, mais aucune équipe ne l’y prépare.', service: 'reception', classes: ['NO/BC', 'NO/YC'], fournisseur: true },
      { code: 'parcours-trou', message: '« Dotation » est sur le chemin de 2 commandes, mais aucune équipe ne l’y prépare.', service: 'dotation', classes: ['NO/BC'] }],
    clientsEnPartie: 2
  });
  assert.equal(liste.length, 2, 'les clients « en partie » ne font plus de point');
  const trou = liste.find(p => /Réception/.test(p.titre)), autre = liste.find(p => /Dotation/.test(p.titre));
  assert.deepEqual(C.destination(trou), { page: 'mu-commandes', commande: 'NO/BC', fournisseur: 'reception' }, 'la fiche de la première commande qu’il nomme, sur la case de ce fournisseur');
  assert.equal(C.bouton(trou, () => 'Commandes').texte, 'Régler dans Commandes');
  // Sans commande nommée : la page « Commandes », sans fiche.
  const seul = A.lister({ anomalies: [{ code: 'parcours-trou', message: 'x', service: 'reception', fournisseur: true }] })[0];
  assert.deepEqual(C.destination(seul), { page: 'mu-commandes' });
  // Une étape qui n'est pas un fournisseur garde sa destination : son tableau, dans « Chemins ».
  assert.deepEqual(C.destination(autre), { page: 'mu-flux', service: 'dotation', commande: 'NO/BC' });
  assert.equal(C.bouton(autre, () => 'Chemins').texte, 'Régler dans Chemins');
  assert.doesNotMatch(C.html(liste, { etat: 'ok', nomPage: id => (id === 'mu-flux' ? 'Chemins' : 'Commandes') }), /› Fournisseurs|en partie/);
});

/* ---- correction 23 (c) : chaque point dit quoi faire, et son bouton mène à l'endroit exact ---------------------- */

test('correction 23 (c) : un point qui porte sur plusieurs services a un bouton par service, à son nom', () => {
  const trois = [{ id: 'cuisine', nom: 'Cuisine' }, { id: 'prepa', nom: 'Prépa' }, { id: 'armement', nom: 'Armement <b>' }];
  const [p] = A.lister({ etapes: [{ id: 'services', titre: 'Vos services et leurs équipes', texte: '…', page: 'mu-services', services: trois }] });
  assert.deepEqual(C.boutons(p, nomPage), [
    { page: 'mu-services', service: 'cuisine', texte: 'Cuisine' },
    { page: 'mu-services', service: 'prepa', texte: 'Prépa' },
    { page: 'mu-services', service: 'armement', texte: 'Armement <b>' }]);
  // Évolution 43 (b) : à l'écran, un point groupé (« 3 services ont un point à corriger. ») et un bouton, vers le premier ;
  // dans son panneau, un lien par service, chacun à son nom (échappé).
  const html = C.html([p], { etat: 'ok', nomPage });
  assert.match(html, /<b>3 services ont un point à corriger\.<\/b>/);
  assert.deepEqual([...html.matchAll(/data-ct-aller="0"( data-ct-geste="(\d)")? data-ct-page="mu-services">([^<]*) →<\/button>/g)].map(m => [m[2] || '0', m[3]]),
    [['0', 'Régler dans Services et équipes']], 'un bouton, vers le premier service');
  const [pt] = C.pointsDe([p]);
  const pan = C.panneau(pt, [p], { nomPage });
  assert.deepEqual([...pan.matchAll(/data-ct-aller="0"( data-ct-geste="(\d)")? data-ct-page="mu-services">([^<]*) →<\/button>/g)].map(m => [m[2] || '0', m[3]]),
    [['0', 'Cuisine'], ['1', 'Prépa'], ['2', 'Armement &lt;b&gt;']], 'trois liens, chacun au nom de son service (échappé)');
  // Le point bloquant, de même, quand il sait ses services.
  const [b] = A.lister({ etapes: [{ id: 'commandes', titre: 'Chaque commande a quelqu’un pour la préparer', texte: '…', page: 'mu-services', services: trois.slice(0, 2) }] });
  assert.deepEqual(C.boutons(b, nomPage).map(x => [x.service, x.texte]), [['cuisine', 'Cuisine'], ['prepa', 'Prépa']]);
  // Un seul service : le bouton d'avant, qui ouvre sa fiche.
  const [un] = A.lister({ etapes: [{ id: 'commandes', titre: 'Chaque commande a quelqu’un pour la préparer', texte: '…', page: 'mu-services', services: trois.slice(2) }] });
  assert.deepEqual(C.boutons(un, nomPage), [{ page: 'mu-services', service: 'armement', texte: 'Régler dans Services et équipes' }]);
  // Un avis sans destination : aucun bouton. Les autres : celui d'avant, seul.
  assert.deepEqual(C.boutons({ niveau: 'corriger', titre: 'x', page: 'mu-pas' }, nomPage), []);
  for (const x of A.lister(sources()).filter(x => !(x.services || []).length)) assert.deepEqual(C.boutons(x, nomPage), [C.bouton(x, nomPage)], x.titre);
});

test('correction 23 (c) : des commandes sans équipe à plusieurs étapes — « Choisir ses équipes », « Lui donner un autre chemin »', () => {
  const trou = (service, classes) => ({ code: 'parcours-trou', service, classes, message: service });
  const chemin = { id: 'complet', nom: 'Complet', defaut: true };
  const [g] = A.lister({ anomalies: [trou('cuisine', ['NEUF/YC']), trou('prepa', ['NEUF/YC']), trou('dotation', ['NEUF/YC'])], cheminDe: () => chemin });
  // La première étape en cause, sur la ligne de la commande ; et la section « Qui le suit » de son chemin.
  assert.deepEqual(C.destination(g), { page: 'mu-flux', service: 'cuisine', commande: 'NEUF/YC' });
  assert.deepEqual(C.boutons(g, nomPage), [
    { page: 'mu-flux', service: 'cuisine', commande: 'NEUF/YC', texte: 'Choisir ses équipes' },
    { page: 'mu-flux', chemin: 'complet', commande: 'NEUF/YC', lieu: 'suivi', texte: 'Lui donner un autre chemin' }]);
  const html = C.html([g], { etat: 'ok', nomPage });
  assert.match(html, /data-ct-aller="0" data-ct-page="mu-flux">Choisir ses équipes →<\/button><button[^>]*data-ct-aller="0" data-ct-geste="1" data-ct-page="mu-flux">Lui donner un autre chemin →<\/button>/);
  assert.equal((html.match(/class="ct-point"/g) || []).length, 1, 'un point, pas trois');
  // Plusieurs commandes : le pluriel.
  const [gg] = A.lister({ anomalies: [trou('cuisine', ['a/YC', 'b/YC']), trou('prepa', ['a/YC', 'b/YC']), trou('dotation', ['a/YC', 'b/YC'])], cheminDe: () => chemin });
  assert.deepEqual(C.boutons(gg, nomPage).map(x => x.texte), ['Choisir leurs équipes', 'Leur donner un autre chemin']);
  // En lecture seule : ses deux boutons sont grisés, leur raison dite une fois.
  const ferme = C.html([g], { etat: 'ok', nomPage, verrou: true, ferme: () => true });
  assert.equal((ferme.match(/ disabled aria-describedby="ct-raison-0"/g) || []).length, 2);
  assert.equal((ferme.match(/class="ct-raison"/g) || []).length, 1);
});

test('correction 23 (c) : ce que la journée montre dans un service s’ouvre sur sa ligne, dans la Synthèse', () => {
  const l = A.lister({ anomalies: [{ code: 'poste', message: 'Montage : le poste finit avant le travail.', service: 'montage' }, { code: 'bouchon', message: 'Bouchon.' }] });
  assert.deepEqual(l.map(C.destination), [{ page: 'j-chiffres', service: 'montage' }, { page: 'j-chiffres' }]);
  assert.equal(C.bouton(l[0], nomPage).texte, 'Voir dans Synthèse');
});

test('retouche 40.1 (b) : un point peut nommer son bouton (« Programme des vols ») ; il mène à sa page', () => {
  const [p] = A.lister({ points: [{ niveau: 'information', cle: 'liste', titre: 'Les compagnies de cette unité viennent encore des vols.',
    detail: 'Importez d’abord votre programme : votre liste se fera sur vos vols.', page: 'v-programme', bouton: 'Programme des vols' }] });
  assert.deepEqual(C.bouton(p, nomPage), { page: 'v-programme', texte: 'Programme des vols' });
  assert.deepEqual(C.boutons(p, nomPage), [{ page: 'v-programme', texte: 'Programme des vols' }]);
  assert.match(C.html([p], { etat: 'ok', nomPage }), /data-ct-page="v-programme">Programme des vols →<\/button>/);
  // Sans nom propre, le bouton d'avant : nommé par sa destination.
  assert.equal(C.bouton({ ...p, bouton: undefined }, nomPage).texte, 'Voir dans Programme des vols');
});

test('évolution 32 (seconde moitié) : un point de la page « Calage » mène à son panneau ; son bouton dit « Calage »', () => {
  const nom = id => (id === 'rg-calage' ? 'Calage' : id);
  const refaire = { niveau: 'corriger', cle: 'calage-a-refaire', titre: 'x', page: 'rg-calage', lieu: 'calage:c1' };
  const mois = { niveau: 'information', cle: 'mois-ecartees:2031-01', titre: 'x', page: 'rg-calage', lieu: 'mois:2031-01' };
  assert.deepEqual(C.destination(refaire), { page: 'rg-calage', lieu: 'calage:c1' });
  assert.deepEqual(C.destination(mois), { page: 'rg-calage', lieu: 'mois:2031-01' });
  assert.deepEqual(C.destination({ niveau: 'information', titre: 'x', page: 'rg-calage' }), { page: 'rg-calage' });
  assert.equal(C.bouton(refaire, nom).texte, 'Régler dans Calage');
  assert.equal(C.bouton(mois, nom).texte, 'Voir dans Calage');
});

test('PROMPT 45c (e) : un point de l’organisation d’avant (« Points à regarder ici », sur « Chemins ») ramène au chemin, sur l’étape de son service ; son geste se fait dans « Contrôles »', () => {
  const nom = id => (id === 'mu-flux' ? 'Chemins' : id === 'mu-services' ? 'Services et équipes' : id);
  const handling = { niveau: 'corriger', cle: 'ancien-handling', titre: 'Handling : 1 équipe le prépare commande par commande (ancienne logique).',
    page: 'mu-flux', service: 'quais', gestes: [{ action: 'handling-convertir', texte: 'Passer au handling par vol' }] };
  assert.deepEqual(C.destination(handling), { page: 'mu-flux', service: 'quais' });
  assert.equal(C.bouton(handling, nom).texte, 'Régler dans Chemins');
  // Des boutiques par vagues : l'équipe qui les règle ; une copie d'avant la fusion : ses deux gestes, rien d'autre.
  const vagues = { niveau: 'information', cle: 'par-vagues', titre: 'Légumerie sert par vagues.', page: 'mu-services', equipe: 'lg', service: 'decontam', gestes: [{ action: 'boutiques', texte: 'Les ouvrir de 07:00 à 18:00' }] };
  assert.deepEqual(C.destination(vagues), { page: 'mu-services', equipe: 'lg', service: 'decontam' });
  assert.equal(C.bouton(vagues, nom).texte, 'Voir dans Services et équipes');
  const copie = { niveau: 'information', cle: 'avant-fonte', titre: 'Une copie…', page: 'mu-pas', gestes: [{ action: 'avant-fonte', texte: 'Revenir' }, { action: 'oublier-copie', texte: 'Oublier cette copie' }] };
  assert.equal(C.destination(copie), null);
  const h = C.html(A.lister({ points: [handling, vagues, copie] }), { etat: 'ok', nomPage: nom });
  for (const a of ['handling-convertir', 'boutiques', 'avant-fonte', 'oublier-copie']) assert.match(h, new RegExp('data-ct-action="' + a + '"'), a);
  assert.equal((h.match(/btn-play/g) || []).length, 0, 'aucun bouton plein : rien n’est bloquant');
});

test('PROMPT 45f (a) : le point du décalage des vols est une information ; il mène à « Réglages », sur la section « Horaires des vols »', () => {
  const H = require('../horaires-vols.js');
  const nom = id => (id === 'rg-simulation' ? 'Réglages' : id);
  const p = H.point({ decalage: 10 });
  assert.deepEqual(C.destination(p), { page: 'rg-simulation', lieu: 'horaires' });
  assert.deepEqual(C.boutons(p, nom), [{ page: 'rg-simulation', lieu: 'horaires', texte: 'Voir dans Réglages › Horaires des vols' }]);
  const [l] = A.lister({ points: [p] });
  assert.ok(!A.estProbleme(l), 'une information : elle ne compte pas parmi les points à corriger');
  const h = C.html([l], { etat: 'ok', nomPage: nom });
  assert.match(h, /Les vols sont décalés de \+10 min\./);
  assert.match(h, /data-ct-aller="0" data-ct-page="rg-simulation">Voir dans Réglages › Horaires des vols →<\/button>/);
  assert.equal((h.match(/btn-play/g) || []).length, 0, 'aucun bouton plein : rien n’est bloquant');
  // Sans lieu, la page seule.
  assert.deepEqual(C.destination({ niveau: 'information', titre: 'x', page: 'rg-simulation' }), { page: 'rg-simulation' });
});
