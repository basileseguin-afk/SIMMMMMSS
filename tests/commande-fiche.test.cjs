/* Évolution 28 (d) — la fiche d'une commande (commande-fiche.js), en Node, sur l'unité fictive :
 *   - la ligne du jour (« 4 vols ce jour, prête avant 09:30 », « aucun vol ce jour », « fixe : 80 par jour… ») ;
 *   - les étapes de son chemin, dans l'ordre ; l'équipe de chaque étape (la sienne, à la chaîne, celle qui sert tout,
 *     celle d'une équipe conditionnelle, celle qui coche sa compagnie) ; son temps par vol, lu dans le récap des temps ;
 *   - le dessin : une liste « Choisir une équipe… » à une étape « à compléter », le champ du tableau de tous les temps,
 *     « comme les autres Business » et « modifier », « toujours ouvert », le handling ; ni section à déplier ni bouton plein ;
 *   - « Copier d'une autre commande » : le même chemin, les mêmes équipes, les mêmes temps ; rien d'autre ne change.
 * Unité, vols, compagnies et équipes fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('./plan-rejoue-fictif.cjs');
const CF = require('../commande-fiche.js');
const CP = require('../commandes-page.js');
const PC = require('../parcours.js');
const FO = require('../fournisseurs.js');
const P = require('../moteur/production.js');
const E = require('../mots/echanges.js');

const clone = x => JSON.parse(JSON.stringify(x));
const unite = () => { const s = F.sauvegardeFictive(); return { etat: s.contenu['ory-ateliers-v1'], bareme: s.contenu['ory-modele-v1'].bareme }; };
const idsDe = etat => etat.compagnies.flatMap(c => P.CABINES.filter(k => c.classes.includes(k)).map(k => P.idClasse(c.nom, k)));
const servicesDe = etat => [...new Set(etat.ateliers.map(a => a.service).concat(...etat.parcours.map(p => p.noeuds)))];
/** Les options des fournisseurs, comme « Chemins » les donne (la nature de chaque service, tirée de ses équipes). */
const options = etat => ({ services: servicesDe(etat), nom: id => id, nature: id => PC.natureService(etat, id, id) });
/** Le récap des temps de toutes les commandes de la liste, `vols` vols chacune. */
function recap(etat, bareme, vols = 4) {
  const classes = idsDe(etat).map(id => ({ id, cie: id.split('/')[0], cabine: id.split('/')[1], vols: Array(vols).fill({}), pax: 10 * vols }));
  const sansBareme = new Set(servicesDe(etat).filter(s => !etat.ateliers.some(a => a.service === s && a.type === 'manuel')));
  return E.recapManMinutes({ bareme, services: servicesDe(etat).map(id => ({ id, nom: id })), classes, routes: P.routesDesClasses(classes, etat),
    ateliers: etat.ateliers, sansBareme, categories: etat.categories || {}, parCompagnie: [] });
}
function modeleDe(u, id, o = {}) {
  const r = recap(u.etat, u.bareme, o.vols);
  return CF.modele({ etat: u.etat, id, classe: o.classe, fixe: o.fixe, ligne: r.lignes.find(l => l.classe.id === id),
    fournisseurs: options(u.etat), trous: CP.etapesSansEquipe(u.etat, id), commandes: idsDe(u.etat), constantes: o.constantes });
}

test('la ligne du jour : des vols et leur heure limite, aucun vol, une commande fixe', () => {
  assert.equal(CF.ligneDuJour({ vols: [{}, {}, {}, {}], echeance: 9 * 60 + 30 }, null), '4 vols ce jour, prête avant 09:30');
  assert.equal(CF.ligneDuJour({ vols: [{}] }, null), '1 vol ce jour');
  assert.equal(CF.ligneDuJour(null, null), 'aucun vol ce jour');
  assert.equal(CF.ligneDuJour({ vols: [{}, {}], calcul: false }, null), 'aucun vol ce jour');
  assert.equal(CF.ligneDuJour({ vols: [{}] }, { quantite: 80, heure: '11:00' }), 'fixe : 80 par jour, départ 11:00');
});

test('les étapes d’un chemin, dans son ordre : chacune après celles qui lui mènent, sinon dans l’ordre où il est écrit', () => {
  const p = { id: 'x', nom: 'X', noeuds: ['a', 'b', 'c', 'd', 'e'], liens: [{ de: 'a', vers: 'c' }, { de: 'b', vers: 'c' }, { de: 'e', vers: 'd' }] };
  assert.deepEqual(CF.ordre(p), ['a', 'b', 'c', 'e', 'd']);
  const { etat } = unite(), complet = etat.parcours.find(x => x.nom === 'Complet');
  const o = CF.ordre(complet);
  assert.deepEqual([...o].sort(), [...P.servicesDuParcours(complet)].sort(), 'toutes ses étapes, une fois');
  for (const a of P.arcsDuParcours(complet)) assert.ok(o.indexOf(a.from) < o.indexOf(a.to), a.from + ' avant ' + a.to);
});

test('l’équipe d’une étape : la sienne, à la chaîne, celle qui sert tout, une équipe conditionnelle, la compagnie cochée', () => {
  const { etat } = unite();
  const de = (s, id) => CF.equipeDeLEtape(etat, s, id);
  assert.deepEqual(de('cuisine', 'NORD/BC').equipes.map(a => a.id), ['cu1']);
  assert.equal(de('cuisine', 'NORD/BC').genre, 'equipe');
  assert.deepEqual(de('cuisine', 'NORD/BC').choix.map(a => a.id), ['cu1', 'cu2'], 'les équipes du service qui peuvent la recevoir');
  const chaine = de('preparation', 'NORD/YC');
  assert.equal(chaine.genre, 'chaine');
  assert.deepEqual(chaine.equipes.map(a => a.id), ['mo'], 'Montage fait la préparation à la chaîne');
  assert.equal(de('plonge', 'NORD/BC').genre, 'commune');
  assert.deepEqual(de('plonge', 'NORD/BC').equipes.map(a => a.id), ['pl1', 'pl2']);
  // Une équipe conditionnelle passe ses commandes à son équipe « sinon », les jours où sa condition n'est pas remplie.
  assert.deepEqual(de('prepa', 'EST/CREW').equipes.map(a => a.id).sort(), ['mo', 'mo2']);
  // Un service par compagnie : l'équipe qui coche la compagnie ; rien à y choisir pour une commande.
  const arm = de('armement', 'OUEST/BC');
  assert.equal(arm.genre, 'equipe');
  assert.deepEqual(arm.equipes.map(a => a.id), ['ar']);
  assert.deepEqual(arm.choix, []);
  assert.equal(de('dotation', 'NORD/BC').genre, 'aucune');
  assert.deepEqual(de('dotation', 'NORD/BC').choix, [], 'une équipe d’appui ne prépare pas de commande');
});

test('le modèle : son chemin, qui le suit aussi, ses étapes à compléter, son temps par vol, sur la journée', () => {
  const u = unite();
  const m = modeleDe(u, 'NORD/BC', { classe: { vols: [{}, {}, {}, {}], echeance: 5 * 60 + 25 } });
  assert.equal(m.cie, 'NORD'); assert.equal(m.cabine, 'BC');
  assert.equal(m.jour, '4 vols ce jour, prête avant 05:25');
  assert.equal(m.chemin.nom, 'Complet');
  const suivent = idsDe(u.etat).filter(x => x !== 'NORD/BC' && PC.fluxDe(u.etat, x).id === m.chemin.id).length;
  assert.equal(m.autres, suivent);
  assert.ok(m.autres > 0);
  const e = Object.fromEntries(m.etapes.map(x => [x.service, x]));
  assert.deepEqual(m.etapes.map(x => x.service), CF.ordre(PC.fluxDe(u.etat, 'NORD/BC')));
  assert.deepEqual(m.etapes.filter(x => x.aCompleter).map(x => x.service).sort(), CP.etapesSansEquipe(u.etat, 'NORD/BC').sort(),
    'à compléter : les étapes que « Contrôles » dit sans équipe');
  assert.equal(e.magasin.temps.genre, 'fournisseur');
  assert.equal(e.quais.temps.genre, 'handling');
  assert.equal(e.plonge.temps.genre, 'lavage');
  assert.equal(e.cuisine.temps.genre, 'commun');
  assert.equal(e.cuisine.temps.minutes, u.bareme.cuisine['*/BC']);
  assert.equal(e.cuisine.jour, u.bareme.cuisine['*/BC'] * 4, 'sur la journée : le temps par vol × ses vols');
  // Se fournit chez (évolution 33) : une case par fournisseur de l'unité, cochée s'il fournit l'étape pour elle.
  const coches = x => Object.fromEntries(x.fournisseurs.map(f => [f.nom, f.oui]));
  assert.deepEqual(e.prepa.fournisseurs.map(f => f.id), FO.fournisseurs(u.etat, options(u.etat)), 'une case par fournisseur de l’unité, dans son ordre');
  assert.deepEqual(coches(e.prepa), { magasin: true, appros: false }, 'se fournit chez : le magasin, coché');
  assert.deepEqual(coches(e.decontam), { magasin: false, appros: true }, 'la réception fournit la décontamination');
  assert.equal(e.magasin.fournisseurs, null, 'l’étape d’un fournisseur : pas de case');
  assert.equal(e.appros.fournisseurs, null);
  assert.equal(e.prepa.pasCommeSonChemin, false);
  assert.equal(m.total.parVol, m.etapes.reduce((s, x) => s + (Number.isFinite(x.temps.minutes) && x.temps.genre !== 'compagnie' ? x.temps.minutes : 0), 0));
  // Une valeur à elle : « propre ».
  u.bareme.cuisine['NORD/BC'] = 50;
  assert.equal(Object.fromEntries(modeleDe(u, 'NORD/BC').etapes.map(x => [x.service, x])).cuisine.temps.genre, 'propre');
  // Sans vol ce jour : les mêmes étapes, zéro sur la journée.
  const sans = modeleDe(u, 'NORD/BC', { vols: 0 });
  assert.equal(sans.jour, 'aucun vol ce jour');
  assert.equal(sans.etapes.find(x => x.service === 'cuisine').jour, 0);
});

test('le dessin : le choix d’une équipe à une étape à compléter, le champ du temps par vol, ses liens, ses gestes', () => {
  const s = F.sauvegardeComplete(), etat = s.contenu['ory-ateliers-v1'], bareme = s.contenu['ory-modele-v1'].bareme;
  // EST · Économie n'a plus d'équipe à « preparation » : l'étape est à compléter.
  etat.ateliers.find(a => a.id === 'pr').lots = etat.ateliers.find(a => a.id === 'pr').lots.filter(l => !l.includes('EST/YC'));
  const m = modeleDe({ etat, bareme }, 'EST/YC');
  const trou = m.etapes.find(x => x.aCompleter);
  assert.equal(trou && trou.service, 'preparation');
  const h = CF.html(m, { selectChemin: PC.selectChemin(etat, { id: 'EST/YC', cabine: 'YC' }, 'data-cf-chemin'),
    copiables: [{ id: 'NORD/YC', libelle: 'NORD · Économie' }], modifier: [] });
  assert.match(h, /<select data-cf-choisir="preparation" data-commande="EST\/YC"[^>]*>\s*<option value="">Choisir une équipe…<\/option><option value="pr">Prépa<\/option>/);
  assert.match(h, /à compléter : pas d’équipe/);
  assert.match(h, /<select data-cf-chemin="EST\/YC"/);
  assert.match(h, /data-cf-voir-chemin/);
  assert.match(h, /suivi aussi par \d+ autres commandes/);
  assert.match(h, /toujours ouvert/);
  assert.match(h, /les camions, réglés par compagnie · <a href="#" class="cf-lien" data-cf-equipe="h"/);
  assert.match(h, /data-cf-action="copier"/); assert.match(h, /data-cf-action="retirer"/); assert.match(h, /data-cf-action="comparer"/);
  assert.match(h, /Total par vol <b>/); assert.match(h, /Sur la journée <b>/);
  assert.doesNotMatch(h, /<details|aria-expanded|btn-play/, 'ni section à déplier, ni bouton plein');
  // Le temps pris à toutes les compagnies de sa classe : dit, et « modifier » lui donne le sien, dans le champ du tableau.
  const n = modeleDe({ etat, bareme }, 'NORD/BC');
  const h2 = CF.html(n, {});
  assert.match(h2, /comme les autres Business · <a href="#" class="cf-lien" data-cf-modifier="cuisine"/);
  assert.doesNotMatch(h2, /data-rg-champ="recap" data-service="cuisine"/);
  assert.match(CF.html(n, { modifier: ['cuisine'] }), /data-rg-champ="recap" data-service="cuisine" data-classe="NORD\/BC"/);
  // Ses deux façons de la retirer (retouche 45b.1 c) : « Retirer du programme » toujours ; « Ôter de la liste » avec la
  // liste ; chacune dit ce qu'elle fait, en moins de douze mots.
  const dit = (x, a) => (new RegExp('data-cf-dit="' + a + '">([^<]*)<').exec(x) || [])[1];
  const mots = t => t.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
  assert.match(h2, /data-cf-action="retirer-programme">Retirer du programme</); assert.match(h2, /data-cf-action="retirer">Ôter de la liste</);
  assert.equal(dit(h2, 'retirer-programme'), 'Sort de la liste ; aucune équipe ne la prépare plus.');
  assert.equal(dit(h2, 'retirer'), 'Sort de la liste ; ses équipes gardent sa préparation.');
  const sans = CF.html(n, { retirer: false });
  assert.doesNotMatch(sans, /data-cf-action="retirer"/, 'sans liste, pas « Ôter de la liste »');
  assert.match(sans, /data-cf-action="retirer-programme">Retirer du programme</, 'sans liste, « Retirer du programme »');
  assert.equal(dit(sans, 'retirer-programme'), 'Sort du programme ; aucune équipe ne la prépare plus.');
  for (const t of [dit(h2, 'retirer-programme'), dit(h2, 'retirer'), dit(sans, 'retirer-programme')]) assert.ok(mots(t) < 12, t);
  // En lecture seule, tout est grisé.
  assert.doesNotMatch(CF.html(n, { verrou: true, copiables: [{ id: 'SUD/BC', libelle: 'SUD · Business' }] }).replace(/<a [^>]*>/g, ''), /<(select|button|input)(?![^>]*disabled)[^>]*data-(cf|rg)-/);
});

test('« Se fournit chez » (évolution 33) : une case par fournisseur, « — » à l’étape d’un fournisseur, « pas comme son chemin »', () => {
  const u = unite();
  const h = m => CF.html(m, {});
  const avant = h(modeleDe(u, 'EST/YC'));
  assert.match(avant, /<label class="cf-fournisseur"><input type="checkbox" data-cf-fournisseur="magasin" data-service="prepa"\s+aria-label="magasin fournit prepa pour EST · Économie" checked>magasin<\/label>/);
  assert.match(avant, /<tr data-cf-etape="magasin"><th scope="row">magasin<\/th>[\s\S]*?<td class="cf-fournit">—<\/td>/, 'l’étape d’un fournisseur : « — »');
  assert.doesNotMatch(avant, /pas comme son chemin/);
  assert.equal((avant.match(/<th scope="col">/g) || []).length, 5, 'le tableau garde ses cinq colonnes');
  // EST/YC ne se fournit plus chez le magasin au Montage : la case décochée, le mot ; le magasin sort de son chemin à elle.
  u.etat.fournisseursCommandes = { 'EST/YC': { prepa: { magasin: false } } };
  const m = modeleDe(u, 'EST/YC'), e = Object.fromEntries(m.etapes.map(x => [x.service, x]));
  assert.deepEqual(e.prepa.fournisseurs.find(f => f.id === 'magasin'), { id: 'magasin', nom: 'magasin', oui: false });
  assert.equal(e.prepa.pasCommeSonChemin, true);
  assert.equal(e.preparation.pasCommeSonChemin, false, 'à ses autres étapes : comme son chemin');
  assert.equal(e.magasin, undefined, 'sans client dans son chemin à elle, le magasin n’est plus une de ses étapes');
  const apres = h(m);
  assert.match(apres, /data-cf-fournisseur="magasin" data-service="prepa"\s+aria-label="[^"]*">magasin<\/label>(<label[^]*?<\/label>)?<span class="cf-ecart">pas comme son chemin<\/span>/);
  assert.doesNotMatch(apres, /class="cf-ecart"[^>]*style|btn-play/, 'un mot, pas une couleur, pas un bouton plein');
  // Les autres commandes du même chemin : comme avant.
  assert.equal(Object.fromEntries(modeleDe(u, 'SUD/YC').etapes.map(x => [x.service, x])).prepa.fournisseurs.find(f => f.id === 'magasin').oui, true);
  // Verrouillé : les cases ne se cochent pas.
  assert.match(CF.html(m, { verrou: true }), /data-cf-fournisseur="magasin" data-service="prepa"\s+aria-label="[^"]*" disabled>/);
  // Sans les options des fournisseurs : aucune case.
  const sans = CF.modele({ etat: u.etat, id: 'EST/YC', commandes: idsDe(u.etat) });
  assert.ok(sans.etapes.every(x => !x.fournisseurs || !x.fournisseurs.length));
});

test('un nom venu d’un fichier est échappé', () => {
  const u = unite();
  u.etat.ateliers.find(a => a.id === 'cu1').nom = '<img src=x onerror=alert(1)>';
  const h = CF.html(modeleDe(u, 'NORD/BC'), {});
  assert.doesNotMatch(h, /<img/);
  assert.match(h, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('« Copier d’une autre commande » : le chemin, les équipes à chaque étape, les temps — rien d’autre', () => {
  const u = unite(), avant = clone(u);
  u.bareme.prepa['NORD/YC'] = 47;                                                   // un temps à elle
  const x = { etat: u.etat, bareme: u.bareme, complet: u.bareme, detail: {} };
  const r = CF.copier(x, 'NORD/YC', 'SUD/BC');
  assert.deepEqual(u.etat, avant.etat, 'l’unité donnée ne change pas');
  // 1. Le chemin.
  assert.equal(PC.fluxDe(r.etat, 'SUD/BC').id, PC.fluxDe(r.etat, 'NORD/YC').id);
  // 2. Les équipes : là où est la source, et nulle part ailleurs.
  const equipes = (st, id) => st.ateliers.filter(a => (a.lots || []).some(l => l.includes(id))).map(a => a.id).sort();
  assert.deepEqual(equipes(r.etat, 'SUD/BC'), equipes(r.etat, 'NORD/YC'));
  for (const a of r.etat.ateliers) for (const l of a.lots || []) if (l.includes('SUD/BC') && l.length > 1) assert.fail('SUD/BC est seule dans son lot : ' + a.id);
  // 3. Les temps : les mêmes, étape par étape.
  const temps = (b, id) => { const [cie, cabine] = id.split('/'); return Object.fromEntries(P.servicesDuParcours(PC.fluxDe(r.etat, id)).map(s => [s, P.minutesParVol(b[s] || {}, { cie, cabine, id })])); };
  assert.deepEqual(temps(r.bareme, 'SUD/BC'), temps(r.bareme, 'NORD/YC'));
  assert.equal(r.bareme.prepa['SUD/BC'], 47);
  assert.equal(r.detail.prepa, 'compagnie');
  // Les autres commandes ne changent pas.
  for (const id of idsDe(u.etat).filter(x => x !== 'SUD/BC')) {
    assert.equal(PC.fluxDe(r.etat, id).id, PC.fluxDe(u.etat, id).id, id + ' : son chemin');
    assert.deepEqual(equipes(r.etat, id), equipes(u.etat, id), id + ' : ses équipes');
  }
  // Un temps égal à celui de toutes les compagnies de sa classe le suit : pas de valeur à elle.
  const r2 = CF.copier({ etat: u.etat, bareme: u.bareme, complet: u.bareme }, 'NORD/BC', 'SUD/BC');
  assert.equal('SUD/BC' in (r2.bareme.cuisine || {}), false);
  // Copier une commande sur elle-même : rien ne change.
  assert.deepEqual(CF.copier(x, 'NORD/BC', 'NORD/BC').etat, u.etat);
});

test('« Copier » : un service qui suit le barème d’un autre n’en reçoit pas un à lui quand rien n’est à écrire', () => {
  const u = unite();
  // Le barème complet donne à « cuisine » celui d'un service père ; le barème réglé ne lui en donne aucun.
  const complet = clone(u.bareme), bareme = clone(u.bareme); delete bareme.cuisine;
  const r = CF.copier({ etat: u.etat, bareme, complet, detail: {} }, 'NORD/BC', 'SUD/BC');
  assert.equal('cuisine' in r.bareme, false, 'il suit toujours son père');
  assert.equal('cuisine' in r.detail, false);
  // Une valeur à écrire : le service reçoit alors un barème à lui, qui part du complet.
  complet.cuisine = { ...complet.cuisine, 'NORD/BC': 91 };
  const r2 = CF.copier({ etat: u.etat, bareme, complet, detail: {} }, 'NORD/BC', 'SUD/BC');
  assert.equal(r2.bareme.cuisine['SUD/BC'], 91);
});

test('« Commandes », la fiche ouverte : la liste resserrée à gauche, la commande choisie, la fiche à droite', () => {
  const groupes = [{ nom: 'NORD', fixe: false, commandes: [
    { id: 'NORD/BC', cabine: 'BC', chemin: 'Complet', etat: { texte: 'complète', manque: false }, aCompleter: false, jour: '4 vols' },
    { id: 'NORD/YC', cabine: 'YC', chemin: 'Complet', etat: { texte: 'complète', manque: false }, aCompleter: false, jour: 'aucun vol ce jour' }] }];
  const h = CP.html({ groupes, panneau: null, jour: true, fiche: '<article class="cf">LA FICHE</article>', choisie: 'NORD/BC' });
  assert.match(h, /<div class="co-cadre avec-fiche">/);
  assert.match(h, /<thead><tr><th scope="col">Compagnie<\/th><th scope="col">Classe<\/th><th scope="col">Ce jour<\/th><\/tr><\/thead>/, 'la compagnie, la classe, ce jour');
  assert.doesNotMatch(h, /co-chemin|co-etat/, 'ni son chemin ni son état');
  assert.match(h, /<tr data-co-commande="NORD\/BC" tabindex="0" title="Ouvrir la fiche de NORD · Business" class="choisie" aria-current="true">/);
  assert.match(h, /<tr data-co-commande="NORD\/YC" tabindex="0" title="Ouvrir la fiche de NORD · Économie">/);
  assert.match(h, /<section class="co-fiche" aria-label="La fiche de la commande"><article class="cf">LA FICHE<\/article><\/section>/);
  // Un panneau ouvert prend la place de la fiche (jamais un panneau dans un panneau).
  const p = CP.html({ groupes, panneau: { genre: 'compagnie', nom: 'NORD' }, compagnie: { nom: 'NORD', classes: ['BC', 'YC'] }, jour: true, fiche: '<article>LA FICHE</article>', choisie: 'NORD/BC' });
  assert.doesNotMatch(p, /LA FICHE|avec-fiche|class="choisie"/);
  assert.match(p, /avec-panneau/);
});
