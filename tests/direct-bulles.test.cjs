/* PROMPT 52 (évolution 40, e) — les bulles de la vue en relief : l'état des personnes dit aussi par un signe (règle 16).
 *  1. Jamais une bulle par personne : une bulle « … n » par équipe qui a des personnes sans travail, une seule bulle
 *     « II n » au-dessus de l'aire de pause ; aucune pour les personnes au travail, en appui ou en chemin.
 *  3. Les bulles entrent dans la pose des étiquettes : aucune ne recouvre un cartouche, aucune ne sort de la toile ; si la
 *     place manque, l'étiquette passe avant la bulle (elle garde sa place, la bulle ne se pose pas).
 *  4. Le nombre d'une bulle « … » est celui des personnes sans travail de l'équipe dans direct-etat.js à cette heure ;
 *     celui de la bulle « II », le nombre de personnes dessinées sur l'aire de pause, sans celles qui y vont ou en
 *     reviennent.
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
      // « … n » : une par équipe qui a des personnes sans travail, n = leur nombre dans direct-etat.js à cette heure.
      const sans = bs.filter(b => b.etat === 'sansTravail');
      for (const id of avecIlot) {
        const attendu = E.personnesDe(equipes.get(id), t).sansTravail, b = sans.filter(x => x.atelier === id);
        if (!attendu) { assert.equal(b.length, 0, V + id + ' : pas de bulle sans personne sans travail'); continue; }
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
