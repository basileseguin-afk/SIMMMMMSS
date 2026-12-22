/* Évolution 54 (d) — les heures sup sont « indicatives », sans navigateur. Partout où leur total est un chiffre principal
 * (la Synthèse, « Période », « Comparer »), le mot « indicatif » se lit à côté, dans un élément à lui (l'encre secondaire,
 * sans couleur d'alerte : tests/heures-sup-indicatives-browser.cjs) ; dans les tableaux, rien dans chaque case : l'en-tête
 * le porte. Le « ? » des trois pages dit pourquoi, avec les mêmes deux phrases. Unité, vols et équipes fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const R = require('../moteur/reponses.js');
const SV = require('../synthese-vue.js');
const PV = require('../periode-vues.js');
const CV = require('../comparer-vue.js');
const C = require('../mots/comparaison.js');
const F = require('./plan-rejoue-fictif.cjs');

const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
/** Les deux phrases du « ? » : ce que le chiffre montre, ce qu'il ne montre pas. */
const POURQUOI = 'Les heures sup sont indicatives : elles montrent une équipe trop chargée pour sa présence. Elles ne montrent ni les absences ni les imprévus.';
const MOT = '<span class="sy-indicatif">indicatif</span>';

const fictive = () => { const p = F.heureDuPicAttendue(F.sauvegardeFictive(), F.volsCsv()); return { ...p, rep: R.reponses(p.resultat, p.args, { k: p.k }) }; };
/** Les réponses, avec des heures sup sur le premier service (90 min) — ou sans aucune. */
const avecHeuresSup = (rep, min) => ({ ...rep, fins: { ...rep.fins, services: rep.fins.services.map((s, i) => ({ ...s, heuresSup: { ...s.heuresSup, total: i === 0 ? min : 0 } })) } });

test('la Synthèse : « indicatif » suit le total des heures sup, dans un élément à lui ; « aucune » reste seul ; les autres chiffres, rien', () => {
  const { rep } = fictive();
  const c = SV.chiffres(avecHeuresSup(rep, 90));
  assert.equal(c[2].cle, 'heures-sup');
  assert.equal(c[2].valeur, '1 h 30 ' + MOT);
  assert.ok(c.filter(x => x.cle !== 'heures-sup').every(x => !x.valeur.includes('indicatif')), 'les autres chiffres n’ont pas le mot');
  assert.equal(SV.chiffres(avecHeuresSup(rep, 0))[2].valeur, 'aucune', 'sans heures sup : « aucune », rien à côté');
  // Le « ? » des chiffres : pourquoi, en deux phrases.
  assert.ok(SV.aideDesChiffres().includes(POURQUOI), SV.aideDesChiffres());
});

test('« Période » : le chiffre des heures sup a « indicatif » à côté ; ses tableaux le portent dans l’en-tête, jamais dans une case', () => {
  const ch = { personnes: { moyenne: 12, min: 10, max: 14, jours: 3 }, pic: { date: '2031-03-04', personnes: 14, vols: 20 },
    heuresSup: { total: 150, jours: 2 }, retards: { total: 0, jours: 0 } };
  const html = PV.chiffres(ch);
  const parChiffre = Object.fromEntries([...html.matchAll(/data-chiffre="([^"]+)">([^]*?)<\/div>/g)].map(m => [m[1], m[2]]));
  assert.match(parChiffre['heures-sup'], /<p class="pv-ch-valeur"><b class="pv-ch-nombre">2 h 30<\/b> <span class="pv-ch-unite"><\/span> <span class="pv-indicatif">indicatif<\/span><\/p>/);
  assert.ok(['personnes', 'pic', 'retards'].every(k => !parChiffre[k].includes('indicatif')), 'les autres chiffres n’ont pas le mot');
  assert.match(PV.chiffres({ ...ch, heuresSup: { total: 0, jours: 0 } }), /<b class="pv-ch-nombre">0<\/b> <span class="pv-ch-unite">h<\/span> <span class="pv-indicatif">indicatif<\/span>/, '0 h : le mot aussi');
  // Les en-têtes des tableaux de « Par service », de « Jour par jour » et du détail d'un jour.
  const src = lire('periode-vues.js') + lire('periode-vue.js');
  const entetes = [...src.matchAll(/<th scope="col"[^>]*>(Heures sup[^<]*)(<span class="pv-indicatif">indicatif<\/span>)?<\/th>/g)];
  assert.equal(entetes.length, 3, 'trois en-têtes « Heures sup »');
  assert.ok(entetes.every(m => m[2]), 'chacun porte le mot : ' + entetes.map(m => m[0]).join(' | '));
  assert.ok(src.includes(POURQUOI), 'le « ? » de « Période » dit pourquoi');
});

test('« Comparer » : la ligne des heures sup est indicative (son en-tête porte le mot), les autres non ; le « ? » dit pourquoi', () => {
  const essai = csv => { const p = F.heureDuPicAttendue(F.sauvegardeFictive(), csv);
    return { ...C.capturer(p.resultat, { source: 'fictif', ateliers: p.args.ateliers, etat: {}, vols: [], reglages: {}, liaisons: [], decalage: 0 }), reponses: R.reponses(p.resultat, p.args) }; };
  const g = CV.rubriques(essai(F.volsCsv()), essai(F.volsSansRetardCsv())), lignes = g.flatMap(x => x.lignes);
  assert.deepEqual(lignes.filter(l => l.indicatif).map(l => l.lib), ['Heures sup (personnes × heures)']);
  // La page écrit le mot dans la case de l'intitulé (sim.js), pas dans celles des valeurs.
  assert.match(lire('sim.js'), /escapeHTML\(l\.lib\) \+ \(l\.indicatif \? ' <span class="cmp-indicatif">indicatif<\/span>' : ''\)/);
  const aide = /<details class="aide"><summary aria-label="Comparer deux scénarios">[^]*?<\/details>/.exec(lire('index.html'));
  assert.ok(aide && aide[0].includes(POURQUOI), 'le « ? » de « Comparer » dit pourquoi');
});

test('les trois « ? » disent la même chose, en deux phrases au plus ; aucune autre page ne dit « indicatif »', () => {
  assert.equal(POURQUOI.split(/(?<=\.)\s/).length, 2);
  const v1 = fs.readdirSync(path.join(__dirname, '..')).filter(f => /\.js$/.test(f));
  const disent = v1.filter(f => /indicatif/.test(lire(f))).sort();
  assert.deepEqual(disent, ['comparer-vue.js', 'periode-vue.js', 'periode-vues.js', 'sim.js', 'synthese-vue.js'], 'le mot, seulement là où il est demandé');
});
