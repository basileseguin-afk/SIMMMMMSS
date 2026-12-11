/* PROMPT 52 (évolution 40, e) — les bulles de la vue en relief : l'état des personnes dit aussi par un signe (règle 16).
 *  1. Jamais une bulle par personne : une bulle « … n » par équipe qui a des personnes sans travail, une seule bulle
 *     « II n » au-dessus de l'aire de pause ; aucune pour les personnes au travail, en appui ou en chemin.
 *  3. Les bulles entrent dans la pose des étiquettes : aucune ne recouvre un cartouche, aucune ne sort de la toile ; si la
 *     place manque, l'étiquette passe avant la bulle (elle garde sa place, la bulle ne se pose pas).
 *  4. Le nombre d'une bulle « … » est celui des personnes sans travail de l'équipe dans direct-etat.js à cette heure ;
 *     celui de la bulle « II », le nombre de personnes dessinées sur l'aire de pause, sans celles qui y vont ou en
 *     reviennent.
 *  RETOUCHE 52.1 (c) : quand plus de trois bulles « … » se poseraient dans une même zone, elles se fondent en une seule
 *     par service — le signe, puis le total des personnes sans travail de ce service dans la zone, au-dessus de leur
 *     milieu ; trois ou moins : une par équipe. Sur la grande unité fictive à 6 h 05 : aucune zone ne porte plus de trois
 *     bulles « … », le total d'une bulle de service est la somme de ses équipes, rien ne se recouvre.
 * Sur l'unité fictive et la grande unité fictive (tests/direct-temoin.cjs), à dix heures de la journée et à l'heure des
 * captures. Aucune donnée de l'unité : tout est fictif. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const D = require('../direct-scene.js'), E = require('../direct-etat.js'), C = require('../direct-camera.js');
const { HEURES, scenes } = require('./direct-temoin.cjs');

const UNITES = scenes(path.join(__dirname, '..'));
const HEURES_BULLES = [...HEURES, 365];
const dans = (q, r) => q.x >= r.x - 1e-9 && q.x <= r.x + r.w + 1e-9 && q.y >= r.y - 1e-9 && q.y <= r.y + r.h + 1e-9;

test('bulles : une par équipe sans travail, une sur l’aire de pause, jamais une par personne ; leurs nombres sont ceux de direct-etat.js', () => {
  let vues = { sansTravail: 0, enPause: 0, ensemble: 0 };
  for (const [nom, u] of Object.entries(UNITES)) {
    const equipes = new Map(u.journee.k.equipes.map(e => [e.id, e])), avecIlot = new Set(u.ilots.map(i => i.atelier));
    for (const t of HEURES_BULLES) {
      const ps = D.personnages({ site: u.site, ilots: u.ilots }, u.journee, t), bs = D.bulles(u.site, ps), V = nom + ' à ' + t + ' min : ';
      assert.equal(new Set(bs.map(b => b.id)).size, bs.length, V + 'une bulle par id');
      assert.ok(bs.every(b => b.etat === 'sansTravail' || b.etat === 'enPause'), V + 'aucune bulle pour le travail, l’appui ou le chemin');
      assert.ok(bs.length <= avecIlot.size + 1, V + 'jamais une bulle par personne');
      // « … n » : une par équipe qui a des personnes sans travail, n = leur nombre dans direct-etat.js à cette heure — sauf
      // dans une zone chargée, où l'équipe compte dans la bulle de son service (RETOUCHE 52.1, test plus bas).
      const sans = bs.filter(b => b.etat === 'sansTravail');
      for (const id of avecIlot) {
        const attendu = E.personnesDe(equipes.get(id), t).sansTravail, b = sans.filter(x => x.atelier === id);
        if (!attendu) { assert.equal(b.length, 0, V + id + ' : pas de bulle sans personne sans travail'); continue; }
        if (sans.some(x => x.ateliers && x.ateliers.includes(id))) { assert.equal(b.length, 0, V + id + ' : dans la bulle de son service'); continue; }
        assert.equal(b.length, 1, V + id + ' : une bulle pour l’équipe');
        assert.equal(b[0].n, attendu, V + id + ' : le nombre de direct-etat.js');
        assert.equal(b[0].titre, '… ' + attendu); assert.equal(b[0].ton, 'attente');
        assert.equal(b[0].n, ps.filter(q => q.atelier === id && q.etat === 'sansTravail').length, V + id + ' : autant que de personnes sans travail dessinées');
      }
      // « II n » : une seule, n = les personnes dessinées sur l'aire de pause, sans celles qui y vont ou en reviennent.
      const surPlace = ps.filter(q => q.etat === 'enPause' && !q.enChemin), pause = bs.filter(b => b.etat === 'enPause');
      assert.ok(surPlace.every(q => dans(q, u.site.pause)), V + 'les personnes en pause sont sur l’aire de pause');
      if (!surPlace.length) assert.equal(pause.length, 0, V + 'pas de bulle « II » sans personne en pause');
      else {
        assert.equal(pause.length, 1, V + 'une seule bulle « II »');
        assert.equal(pause[0].n, surPlace.length, V + 'le nombre de personnes sur l’aire de pause');
        assert.equal(pause[0].titre, 'II ' + surPlace.length); assert.equal(pause[0].ton, 'neutre');
        assert.ok(dans(pause[0], u.site.pause), V + 'au-dessus de l’aire de pause');
      }
      vues.sansTravail += sans.length; vues.enPause += pause.length; if (sans.length && pause.length) vues.ensemble++;
    }
  }
  assert.ok(vues.sansTravail > 0 && vues.enPause > 0 && vues.ensemble > 0, 'des heures où une équipe attend et où des personnes sont en pause : ' + JSON.stringify(vues));
});

test('bulles : les personnes qui vont en pause ou en reviennent ne comptent pas dans « II »', () => {
  // À 361 min, sur l'unité fictive, des personnes marchent vers la pause (un pas après le début d'un créneau).
  const u = UNITES.fictive, ps = D.personnages({ site: u.site, ilots: u.ilots }, u.journee, 361), enChemin = ps.filter(q => q.etat === 'enPause' && q.enChemin);
  assert.ok(enChemin.length > 0, 'des personnes en chemin vers la pause à cette heure');
  const b = D.bulles(u.site, ps).find(x => x.etat === 'enPause'), surPlace = ps.filter(q => q.etat === 'enPause' && !q.enChemin).length;
  assert.equal(b ? b.n : 0, surPlace);
});

/** Les étiquettes d'une scène à une heure, comme la vue les donne à `poserEtiquettes` (sans les vols). */
function etiquettesDe(u, t, cam) {
  const etat = E.etatA(u.journee, t), fond = C.mursDuFond(cam);
  return D.etiquettes(u.site, etat, fond, []);
}
const mesure = (texte, gras) => texte.length * (gras ? 7.2 : 6.6);

test('bulles : posées avec les étiquettes, sans recouvrir un cartouche ni sortir de la toile ; les étiquettes ne bougent pas', () => {
  let posees = 0;
  for (const [nom, u] of Object.entries(UNITES)) for (const t of [255, 365, 600]) for (const cap of [45, 135, 225, 315]) for (const site of [30, 70]) {
    const ecran = { w: 1366, h: 768, haut: 0, bas: 0, gauche: 0, droite: 0 }, cam = C.cadrer(C.camera({ cap, site }), ecran, D.boite(u.site, u.aire));
    const ps = D.personnages({ site: u.site, ilots: u.ilots }, u.journee, t), bs = D.bulles(u.site, ps), et = etiquettesDe(u, t, cam), V = nom + ' ' + t + ' min, cap ' + cap + ', ' + site + '° : ';
    const seules = D.poserEtiquettes(et, cam, ecran, mesure), avec = D.poserEtiquettes(et.concat(bs), cam, ecran, mesure);
    assert.deepEqual(avec.filter(e => !e.bulle), seules, V + 'les étiquettes gardent leur place');
    const b = avec.filter(e => e.bulle);
    assert.deepEqual(C.recouvrements(avec), [], V + 'rien ne se recouvre');
    assert.ok(b.every(e => e.x >= 0 && e.y >= 0 && e.x + e.w <= ecran.w && e.y + e.h <= ecran.h), V + 'les bulles dans la toile');
    assert.ok(b.every(e => e.h === D.BULLE.h && D.BULLE.taille >= 13), V + 'un cartouche de ' + D.BULLE.h + ' px, un texte de 13 px au moins');
    posees += b.length;
  }
  assert.ok(posees > 0, 'des bulles posées');
});

test('bulles : si la place manque, l’étiquette passe avant la bulle', () => {
  // Une toile minuscule, une étiquette et une bulle à la même ancre : l'étiquette garde sa place, la bulle ne se pose pas.
  const ecran = { w: 140, h: 40, haut: 0, bas: 0, gauche: 0, droite: 0 }, cam = C.camera({ cap: 45, zoom: 10, cx: 0, cy: 0 });
  const etiquette = { id: 'z1', x: 0, y: 0, z: 0, titre: 'Service fictif', lignes: [], compacte: true };
  const bulle = { id: 'bulle:e1', bulle: true, etat: 'sansTravail', atelier: 'e1', n: 4, x: 0, y: 0, z: 0, titre: '… 4', lignes: [], ton: 'attente' };
  const seule = D.poserEtiquettes([etiquette], cam, ecran, mesure), avec = D.poserEtiquettes([bulle, etiquette], cam, ecran, mesure);
  assert.equal(seule.length, 1);
  assert.equal(D.poserEtiquettes([bulle], cam, ecran, mesure).length, 1, 'seule, la bulle tient dans la toile');
  assert.deepEqual(avec, seule, 'la bulle ne se pose pas, l’étiquette garde sa place');
  // Avec de la place, elle se pose, à côté.
  const large = { ...ecran, w: 600, h: 300 }, deux = D.poserEtiquettes([bulle, etiquette], C.camera({ cap: 45, zoom: 10, cx: 0, cy: 0 }), large, mesure);
  assert.equal(deux.length, 2); assert.deepEqual(C.recouvrements(deux), []);
  // Une bulle dont l'ancre est hors de la toile ne se pose pas.
  assert.deepEqual(D.poserEtiquettes([{ ...bulle, x: 500 }], cam, ecran, mesure), []);
});

/** La zone de chaque bulle « … » : celle de son service (fondue) ou celle des personnes de son équipe. */
const zoneDe = (b, ps) => b.zone || ps.find(q => q.atelier === b.atelier).zone;

test('bulles : une zone chargée — plus de trois bulles « … » se fondent en une par service (RETOUCHE 52.1)', () => {
  // La grande unité fictive à 6 h 05 : une zone porterait jusqu'à 27 bulles « … ».
  const u = UNITES.grande, t = 365, equipes = new Map(u.journee.k.equipes.map(e => [e.id, e]));
  const ps = D.personnages({ site: u.site, ilots: u.ilots }, u.journee, t), bs = D.bulles(u.site, ps), sans = bs.filter(b => b.etat === 'sansTravail');
  const sansTravail = ps.filter(q => q.etat === 'sansTravail' && !q.enChemin && !q.hors);
  // Ce qu'aurait été la règle d'avant : une bulle par équipe ; des zones en portaient plus de trois.
  const avant = new Map();
  for (const q of sansTravail) { if (!avant.has(q.zone)) avant.set(q.zone, new Set()); avant.get(q.zone).add(q.atelier); }
  const chargees = [...avant].filter(([, l]) => l.size > D.BULLES_PAR_ZONE).map(([z]) => z);
  assert.ok(chargees.length > 0 && Math.max(...[...avant.values()].map(l => l.size)) > 20, 'des zones chargées : ' + [...avant].map(([z, l]) => z + ' ' + l.size).join(', '));
  // Aucune zone ne porte plus de trois bulles « … ».
  const parZone = new Map();
  for (const b of sans) { const z = zoneDe(b, ps); parZone.set(z, (parZone.get(z) || 0) + 1); }
  for (const [z, n] of parZone) assert.ok(n <= D.BULLES_PAR_ZONE, 'la zone ' + z + ' porte ' + n + ' bulles « … »');
  // Dans une zone chargée, une bulle par service ; son total est la somme de ses équipes (direct-etat.js), et celle des
  // personnes sans travail dessinées ; elle est au-dessus de leur milieu. Ailleurs, une par équipe.
  const services = sans.filter(b => b.service);
  assert.ok(services.length > 0, 'des bulles de service');
  for (const z of chargees) {
    const ici = sansTravail.filter(q => q.zone === z), lesServices = new Set(ici.map(q => q.service));
    assert.deepEqual(sans.filter(b => zoneDe(b, ps) === z).map(b => b.service).sort(), [...lesServices].sort(), z + ' : une bulle par service, aucune par équipe');
  }
  for (const b of services) {
    const leurs = sansTravail.filter(q => q.zone === b.zone && q.service === b.service), somme = b.ateliers.reduce((s, id) => s + E.personnesDe(equipes.get(id), t).sansTravail, 0);
    assert.ok(chargees.includes(b.zone), b.id + ' : dans une zone chargée');
    assert.deepEqual(b.ateliers.slice().sort(), [...new Set(leurs.map(q => q.atelier))].sort(), b.id + ' : toutes les équipes du service dans la zone');
    assert.equal(b.n, somme, b.id + ' : le total est la somme de ses équipes');
    assert.equal(b.n, leurs.length, b.id + ' : autant que de personnes sans travail dessinées');
    assert.equal(b.titre, '… ' + somme); assert.equal(b.ton, 'attente');
    const mx = leurs.reduce((s, q) => s + q.x, 0) / leurs.length, my = leurs.reduce((s, q) => s + q.y, 0) / leurs.length;
    assert.ok(Math.abs(b.x - mx) < 1e-9 && Math.abs(b.y - my) < 1e-9, b.id + ' : au-dessus de leur milieu');
  }
  for (const b of sans.filter(x => !x.service)) assert.ok(!chargees.includes(zoneDe(b, ps)), b.id + ' : une bulle d’équipe hors des zones chargées');
  // Le total ne perd personne : toutes les bulles « … » ensemble comptent toutes les personnes sans travail dessinées.
  assert.equal(sans.reduce((s, b) => s + b.n, 0), sansTravail.length, 'personne n’est perdu');
  // Rien ne se recouvre, à « Tout voir », à quatre caps et deux inclinaisons ; les étiquettes gardent leur place.
  for (const cap of [45, 135, 225, 315]) for (const site of [30, 70]) {
    const ecran = { w: 1366, h: 768, haut: 0, bas: 0, gauche: 0, droite: 0 }, cam = C.cadrer(C.camera({ cap, site }), ecran, D.boite(u.site, u.aire)), et = etiquettesDe(u, t, cam);
    const avec = D.poserEtiquettes(et.concat(bs), cam, ecran, mesure), V = 'cap ' + cap + ', ' + site + '° : ';
    assert.deepEqual(C.recouvrements(avec), [], V + 'rien ne se recouvre');
    assert.deepEqual(avec.filter(e => !e.bulle), D.poserEtiquettes(et, cam, ecran, mesure), V + 'les étiquettes gardent leur place');
  }
});

test('bulles : trois bulles « … » dans une zone restent une par équipe ; quatre se fondent par service', () => {
  // Des personnes fictives, deux services dans une même zone : la limite de la règle.
  const q = (atelier, service, x, y, etat) => ({ quoi: 'personne', atelier, service, zone: 'z1', etat: etat || 'sansTravail', x, y });
  const trois = [q('e1', 's1', 0, 0), q('e1', 's1', 2, 0), q('e2', 's1', 4, 0), q('e3', 's2', 6, 0), q('e3', 's2', 8, 0), q('e9', 's2', 9, 9, 'travail')];
  assert.deepEqual(D.bulles(null, trois).map(b => [b.id, b.titre]), [['bulle:e1', '… 2'], ['bulle:e2', '… 1'], ['bulle:e3', '… 2']], 'trois : une par équipe, comme avant');
  const quatre = trois.concat([q('e4', 's2', 10, 0)]), b = D.bulles(null, quatre);
  assert.deepEqual(b.map(x => [x.id, x.titre, x.ateliers]), [['bulle:service:z1:s1', '… 3', ['e1', 'e2']], ['bulle:service:z1:s2', '… 3', ['e3', 'e4']]], 'quatre : une par service, dans l’ordre des équipes');
  assert.deepEqual([b[0].x, b[0].y, b[1].x, b[1].y], [2, 0, 8, 0], 'au-dessus du milieu de leurs personnes');
  // Une autre zone garde ses bulles d'équipe.
  const ailleurs = quatre.concat([{ ...q('e5', 's3', 20, 0), zone: 'z2' }]);
  assert.deepEqual(D.bulles(null, ailleurs).map(x => x.id), ['bulle:service:z1:s1', 'bulle:service:z1:s2', 'bulle:e5']);
});

test('bulles : plus de trois services sans travail dans une zone — une seule bulle pour la zone, au total juste (RETOUCHE 52.2 f)', () => {
  // Des personnes fictives : quatre services, cinq équipes, dans la même zone ; une autre zone à côté.
  const q = (atelier, service, x, y, zone, etat) => ({ quoi: 'personne', atelier, service, zone: zone || 'z1', etat: etat || 'sansTravail', x, y });
  const quatre = [q('e1', 's1', 0, 0), q('e1', 's1', 2, 0), q('e2', 's2', 4, 0), q('e3', 's3', 6, 0), q('e3', 's3', 8, 0), q('e4', 's4', 10, 0), q('e5', 's4', 12, 0),
    q('e9', 's4', 9, 9, 'z1', 'travail'), q('e6', 's5', 30, 0, 'z2')];
  const b = D.bulles(null, quatre);
  assert.deepEqual(b.map(x => [x.id, x.titre, x.n]), [['bulle:zone:z1', '… 7', 7], ['bulle:e6', '… 1', 1]], 'une bulle pour la zone, sept personnes ; l’autre zone garde la sienne');
  assert.deepEqual([b[0].zone, b[0].services, b[0].ateliers], ['z1', ['s1', 's2', 's3', 's4'], ['e1', 'e2', 'e3', 'e4', 'e5']], 'ses services et ses équipes');
  assert.deepEqual([b[0].x, b[0].y], [6, 0], 'au-dessus du milieu de ses personnes sans travail');
  assert.equal(b[0].ton, 'attente');
  // Trois services seulement (quatre équipes) : une bulle par service, comme à la RETOUCHE 52.1.
  const trois = quatre.filter(x => x.service !== 's2');
  assert.deepEqual(D.bulles(null, trois).map(x => [x.id, x.titre]), [['bulle:service:z1:s1', '… 2'], ['bulle:service:z1:s3', '… 2'], ['bulle:service:z1:s4', '… 2'], ['bulle:e6', '… 1']]);
});

test('bulles : sur les unités fictives, aucune zone ne porte plus de trois bulles « … », et personne n’est perdu', () => {
  for (const [nom, u] of Object.entries(UNITES)) for (const t of HEURES_BULLES) {
    const ps = D.personnages({ site: u.site, ilots: u.ilots }, u.journee, t), sans = D.bulles(u.site, ps).filter(b => b.etat === 'sansTravail');
    const parZone = new Map();
    for (const b of sans) { const z = zoneDe(b, ps); parZone.set(z, (parZone.get(z) || 0) + 1); }
    for (const [z, n] of parZone) assert.ok(n <= D.BULLES_PAR_ZONE, nom + ' à ' + t + ' : la zone ' + z + ' porte ' + n + ' bulles');
    assert.equal(sans.reduce((s, b) => s + b.n, 0), ps.filter(q => q.etat === 'sansTravail' && !q.enChemin && !q.hors).length, nom + ' à ' + t + ' : personne n’est perdu');
  }
});

/** L'inclinaison (°) à partir de laquelle la tête d'une personne debout à l'ancre d'une bulle touche le pied de la bulle :
 *  le haut de sa coiffe (1,1 m de corps, puis 0,30 m à l'écran, sans raccourci, à l'échelle des personnes) atteint le bas
 *  du cartouche, posé à `haut` m. Au dixième de degré, de 25° à 80° ; null si jamais. */
function inclinaisonDuContact(haut, echelle) {
  for (let site = C.SITE_MIN; site <= C.SITE_MAX + 1e-9; site = Math.round((site + 0.1) * 10) / 10) {
    const p = C.projecteur(C.camera({ cap: 45, site, zoom: 30, cx: 0, cy: 0 }), { w: 800, h: 600, haut: 0, bas: 0, gauche: 0, droite: 0 });
    if ((1.1 * p.haut + 0.30 * p.sol) * echelle >= haut * p.haut) return site;
  }
  return null;
}

test('bulles : elles montent avec les personnes, 2,2 m × 1,2, « II » comprise (RETOUCHE 52.3 d)', () => {
  const G = require('../direct-dessin.js');
  assert.ok(Math.abs(D.HAUT_BULLE - 2.2 * G.PERSONNE.echelle) < 1e-9, 'la hauteur des bulles : ' + D.HAUT_BULLE + ' m');
  for (const [nom, u] of Object.entries(UNITES)) for (const t of HEURES_BULLES) {
    const bs = D.bulles(u.site, D.personnages({ site: u.site, ilots: u.ilots }, u.journee, t));
    assert.ok(bs.every(b => b.z === D.HAUT_BULLE), nom + ' à ' + t + ' min : « … » et « II » à la même hauteur');
  }
  // La tête touche le pied d'une bulle à la même inclinaison qu'avant les personnes agrandies (74,2°, au-delà de celle
  // d'ouverture) : à 2,2 m, avec des personnes 1,2 fois plus grandes, dès 65,9°.
  assert.equal(inclinaisonDuContact(2.2, 1), 74.2);
  assert.equal(inclinaisonDuContact(2.2, 1.2), 65.9);
  assert.equal(inclinaisonDuContact(D.HAUT_BULLE, G.PERSONNE.echelle), 74.2);
  assert.ok(inclinaisonDuContact(D.HAUT_BULLE, G.PERSONNE.echelle) > C.SITE_MAQUETTE);
});

test('bulles : aucune ne recouvre une étiquette ni une autre bulle — deux unités, « Tout voir » et de près, à l’inclinaison d’ouverture et à la plus forte (RETOUCHE 52.3 d)', () => {
  const ecran = { w: 1366, h: 768, haut: 0, bas: 0, gauche: 0, droite: 0 };
  let posees = 0, pres = 0;
  for (const [nom, u] of Object.entries(UNITES)) for (const t of [255, 365, 600]) for (const cap of [45, 135, 225, 315]) for (const site of [C.SITE_MAQUETTE, C.SITE_MAX]) {
    const bs = D.bulles(u.site, D.personnages({ site: u.site, ilots: u.ilots }, u.journee, t));
    const toutVoir = C.cadrer(C.camera({ cap, site }), ecran, D.boite(u.site, u.aire));
    // De près : 30 pixels par mètre, centré sur chaque bulle.
    const cams = [['Tout voir', toutVoir], ...bs.map(b => ['de près sur ' + b.id, C.camera({ cap, site, zoom: 30, cx: b.x, cy: b.y })])];
    for (const [ou, cam] of cams) {
      const et = etiquettesDe(u, t, cam), avec = D.poserEtiquettes(et.concat(bs), cam, ecran, mesure), V = nom + ' ' + t + ' min, cap ' + cap + ', ' + site.toFixed(1) + '°, ' + ou + ' : ';
      assert.deepEqual(C.recouvrements(avec), [], V + 'rien ne se recouvre');
      assert.deepEqual(avec.filter(e => !e.bulle), D.poserEtiquettes(et, cam, ecran, mesure), V + 'les étiquettes gardent leur place');
      const b = avec.filter(e => e.bulle);
      posees += b.length; if (ou !== 'Tout voir') pres += b.length;
    }
  }
  assert.ok(posees > 0 && pres > 0, 'des bulles posées, de près aussi');
});
