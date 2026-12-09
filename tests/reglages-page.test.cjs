/* « Réglages » (version 1, évolution 23 e), sans navigateur : une liste à gauche, une fiche à droite. Les sections et
 * leur titre, la règle qui ne montre que la section choisie, la liste, « Réglages avancés », la section retenue, et le
 * bilan du matériel, qui quitte la page pour « Détails ». Services, équipes et vols fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../reglages-page.js');
const SEV = require('../seuils-vue.js');
const REP = require('../moteur/reponses.js');
const V = require('../resultats-vue.js');

const stockage = (init = {}) => { const m = new Map(Object.entries(init)); return {
  getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), cles: () => [...m.keys()] }; };

test('les sections : leur titre d’aujourd’hui, dans l’ordre de la liste, chacune avec son pictogramme', () => {
  assert.deepEqual(R.SECTIONS.map(s => [s.id, s.nom]), [
    ['horaires', 'Horaires des vols'],
    ['retours', 'Retours des vols à la plonge'],
    ['materiel', 'Matériel en boucle'],
    ['rythme', 'Rythme de travail'],
    ['pauses', 'Pauses et présence'],
    ['heures-sup', 'Heures supplémentaires'],
    ['renforts', 'Renforts'],
    ['ordre', 'Ordre des lots'],
    ['spml', 'Repas spéciaux par cabine'],
    ['seuils', 'Seuils d’alerte']
  ]);
  const TRAITS = require('../icones.js').TRAITS;
  for (const s of R.SECTIONS) assert.ok(TRAITS[s.ico], s.nom + ' : ' + s.ico);
  // Chaque section dit quel panneau de la page elle montre ; deux sections se partagent celui des retours et du matériel.
  assert.deepEqual(R.SECTIONS.map(s => s.panneau), ['#rg-sim-horaires', '#rg-sim-materiel', '#rg-sim-materiel', '#rg-sim-rythme', '#rg-sim-pauses',
    '#rg-sim-heures-sup', '#rg-sim-renforts', '#rg-sim-ordre', '#rg-sim-spml', '#rg-sim-seuils']);
  assert.deepEqual(R.SECTIONS.filter(s => s.dedans).map(s => [s.id, s.dedans]), [['retours', '.at-retours'], ['materiel', '.at-mat']]);
  assert.equal(new Set(R.SECTIONS.map(s => s.id)).size, R.SECTIONS.length);
});

test('la règle : la section choisie se montre seule ; sans section choisie, rien n’est masqué', () => {
  const css = R.regles();
  for (const s of R.SECTIONS) {
    // Dans la fiche, tout ce qui n'est pas le panneau de la section est masqué.
    assert.ok(css.includes(`#view-reglages[data-rs="${s.id}"] #rg-modele>:not(${s.panneau}){display:none}`), s.nom);
    // Un panneau partagé ne montre que la part de la section.
    if (s.dedans) assert.ok(css.includes(`#view-reglages[data-rs="${s.id}"] ${s.panneau}>:not(${s.dedans}){display:none}`), s.nom + ' : sa part du panneau');
  }
  // Chaque sélecteur tient à `#view-reglages[data-rs="…"]` : sans cet attribut (la page d'avant), aucune règle ne joue.
  for (const regle of css.split('}').map(x => x.trim()).filter(Boolean)) assert.match(regle, /^#view-reglages\[data-rs="[a-z-]+"\] /, regle);
  assert.equal((css.match(/\{display:none\}/g) || []).length, R.SECTIONS.length + 2);
});

test('la liste : une entrée par section qui a quelque chose à régler ; la section choisie est marquée', () => {
  const toutes = R.SECTIONS.map(s => s.id);
  const html = R.liste(toutes, 'pauses');
  assert.match(html, /^<nav class="rs-liste" aria-label="Les sections des réglages">/);
  assert.deepEqual([...html.matchAll(/data-rs-choisir="([^"]+)"/g)].map(m => m[1]), toutes);
  assert.deepEqual([...html.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1]), R.SECTIONS.map(s => s.nom.replace(/’/g, '’')));
  assert.equal((html.match(/aria-current="true"/g) || []).length, 1);
  assert.match(html, /class="mu-svc rs-entree actif" data-rs-choisir="pauses" aria-current="true"/);
  assert.match(html, /class="mu-svc rs-entree" data-rs-choisir="horaires" aria-current="false"/);
  // Une section qui n'a rien à régler (son panneau ne s'affiche pas) n'a pas d'entrée.
  const sans = R.liste(toutes.filter(id => id !== 'spml' && id !== 'materiel'), 'horaires');
  assert.deepEqual([...sans.matchAll(/data-rs-choisir="([^"]+)"/g)].map(m => m[1]), ['horaires', 'retours', 'rythme', 'pauses', 'heures-sup', 'renforts', 'ordre', 'seuils']);
  // Une section inconnue est ignorée ; l'ordre est celui des sections, pas celui qu'on donne.
  assert.deepEqual([...R.liste(['seuils', 'rien', 'horaires'], 'seuils').matchAll(/data-rs-choisir="([^"]+)"/g)].map(m => m[1]), ['horaires', 'seuils']);
});

test('la section à montrer : celle qu’on a choisie si elle se montre encore, sinon la première', () => {
  const toutes = R.SECTIONS.map(s => s.id);
  assert.equal(R.choix('renforts', toutes), 'renforts');
  assert.equal(R.choix(null, toutes), 'horaires');
  assert.equal(R.choix('rien', toutes), 'horaires');
  assert.equal(R.choix('spml', toutes.filter(id => id !== 'spml')), 'horaires');
  assert.equal(R.choix('spml', ['seuils', 'pauses']), 'pauses', 'la première dans l’ordre de la liste');
  assert.equal(R.choix('spml', []), null);
});

test('la section choisie se retient comme une préférence d’affichage, hors des données', () => {
  assert.match(R.CLE, /^ory-ui-/);
  const s = stockage();
  assert.equal(R.lire(s), null);
  R.ecrire(s, 'renforts');
  assert.deepEqual([R.lire(s), s.cles()], ['renforts', ['ory-ui-reglages-section']]);
  // Une valeur inconnue (une section d'une autre version) ne vaut rien ; un stockage indisponible ne casse rien.
  assert.equal(R.lire(stockage({ 'ory-ui-reglages-section': 'ancienne' })), null);
  const casse = { getItem() { throw new Error('refusé'); }, setItem() { throw new Error('refusé'); } };
  assert.equal(R.lire(casse), null);
  assert.doesNotThrow(() => R.ecrire(casse, 'seuils'));
});

test('« Réglages avancés » : les réglages rares d’une section, sous leur titre, après un trait ; rien ne se replie (PROMPT 45d)', () => {
  const champs = '<label>Délai <input type="number" value="30"></label>';
  assert.equal(R.avance('retours', champs),
    '<section class="rs-avance" data-rs-avance="retours"><h4 class="rs-avance-titre">Réglages avancés</h4><div class="rs-avance-corps">' + champs + '</div></section>');
  assert.doesNotMatch(R.avance('renforts', champs), /<details|<summary|aria-expanded/);
  // Rien à ranger : rien n'est écrit.
  assert.equal(R.avance('retours', ''), '');
  assert.equal(R.avance('retours', '  \n '), '');
  // Plus rien à retenir d'un dessin à l'autre : rien ne s'ouvre ni ne se ferme.
  assert.equal(R.retenirAvance, undefined);
  // Les sections qui ont des réglages rares, et lesquels : deux à quatre chacune.
  assert.deepEqual(Object.keys(R.RARES), ['retours', 'renforts', 'seuils']);
  assert.deepEqual(R.RARES.seuils, ['occupation', 'dureeStockMax']);
  for (const [id, l] of Object.entries(R.RARES)) assert.ok(l.length >= 2 && l.length <= 4, id + ' : ' + l.length);
});

test('les seuils d’alerte : sans rangement, le panneau d’avant ; rangés, les seuils rares sous « Réglages avancés », l’explication derrière le « ? »', () => {
  const seuils = REP.seuilsComplets();
  const avant = SEV.html(seuils, null);
  // Sans option, ou avec une option vide : le panneau d'avant, au caractère près.
  assert.equal(SEV.html(seuils, null, undefined), avant);
  assert.equal(SEV.html(seuils, null, {}), avant);
  assert.equal(SEV.html(seuils, null, { rares: [], plier: h => '<details>' + h + '</details>' }), avant, 'aucun seuil rare : rien à replier');
  const ordre = h => [...h.matchAll(/data-seuil="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(ordre(avant), ['ecartPersonnes', 'attenteLot', 'occupation', 'dureeStockMax', 'retard']);
  const opt = { rares: R.RARES.seuils, plier: h => R.avance('seuils', h), aide: (h, nom, id) => R.aideBloc(h, nom, 2, id) };
  const range = SEV.html(seuils, null, opt);
  // Les mêmes cinq champs ; les trois courants d'abord, les deux rares à leur suite, sous « Réglages avancés ».
  assert.deepEqual(ordre(range), ['ecartPersonnes', 'attenteLot', 'retard', 'occupation', 'dureeStockMax']);
  const i = range.indexOf('<section class="rs-avance"');
  assert.ok(i > 0);
  assert.deepEqual(ordre(range.slice(0, i)), ['ecartPersonnes', 'attenteLot', 'retard']);
  assert.deepEqual(ordre(range.slice(i, range.indexOf('</section>', i))), ['occupation', 'dureeStockMax']);
  // Sous chaque champ, son défaut ; ce qui l'explique passe derrière le « ? », sous le nom du champ, mot pour mot.
  assert.match(range, /<p class="mini-note" id="seuil-effet-ecartPersonnes">Défaut : 3\u00a0personnes\.<\/p>/);
  for (const cle of ordre(avant)) {
    const phrase = (avant.match(new RegExp('id="seuil-effet-' + cle + '">([^<]*)</p>')) || [])[1];
    assert.ok(phrase, cle);
    const sous = (range.match(new RegExp('id="seuil-effet-' + cle + '">([^<]*)</p>')) || [])[1];
    assert.ok(R.mots(sous) < R.LONGUE, cle + ' : « ' + sous + ' »');
    const effet = phrase.replace(/\s*Défaut : [^.]*\.\s*$/, '').trim();
    if (R.mots(effet) >= R.LONGUE) {
      assert.ok(range.includes('<div class="rs-aide" hidden data-rs-rang="2" data-rs-titre="'), cle);
      assert.ok(range.includes('id="seuil-aide-' + cle + '">' + effet + '</div>'), cle + ' : son explication derrière le « ? »');
      assert.match(range, new RegExp('aria-describedby="seuil-effet-' + cle + ' seuil-aide-' + cle + '"'));
    } else assert.equal(sous, phrase, cle + ' : une phrase courte reste');
  }
  // « Revenir aux défauts » reste hors des réglages avancés.
  const change = SEV.html({ ...seuils, retard: 12 }, null, opt);
  assert.ok(change.indexOf('data-seuils-defaut') > change.indexOf('</section>'));
});

test('l’aide d’une section : rangée cachée, puis montrée sous le nom de la section par le « ? » de la page (PROMPT 45d)', () => {
  assert.equal(R.aideBloc('Une explication.', 'Le champ', 2, 'x-aide'),
    '<div class="rs-aide" hidden data-rs-rang="2" data-rs-titre="Le champ" id="x-aide">Une explication.</div>');
  assert.equal(R.aideBloc('Une phrase.', '', 0), '<div class="rs-aide" hidden data-rs-rang="0">Une phrase.</div>');
  assert.equal(R.aideBloc('  ', 'Rien', 1), '');
  assert.match(R.aideBloc('x', 'A « b » & c', 1), /data-rs-titre="A « b » &amp; c"/);
  // Le nom de la section d'abord ; un titre répété ne se redit pas ; un bloc déjà en paragraphes reste tel quel.
  assert.equal(R.aideHTML('Seuils d’alerte', [{ titre: 'Retard', html: 'Un.' }, { titre: 'Retard', html: '<p>Deux.</p>' }, { titre: '', html: 'Trois.' }]),
    '<h3>Seuils d’alerte</h3><h4>Retard</h4><p>Un.</p><p>Deux.</p><p>Trois.</p>');
  assert.equal(R.aideHTML('Horaires des vols', []), '');
  assert.equal(R.aideHTML('Horaires des vols', [{ titre: 'x', html: ' ' }]), '');
});

test('une phrase d’état trop longue : le bout qui reste, ses mots tels quels ; la phrase entière, ailleurs', () => {
  assert.equal(R.LONGUE, 12);
  assert.equal(R.mots('Soit 6,5 h de travail effectif — 450 min moins 60 min de pause.'), 13);
  assert.equal(R.tete('Soit 6,5 h de travail effectif — 450 min moins 60 min de pause.', 6), 'Soit 6,5 h de travail effectif…');
  assert.equal(R.tete('Avec la présence par défaut (7,5 h, pauses comprises), une personne travaille au plus 9,5 h.', -7),
    '… une personne travaille au plus 9,5 h.');
  // Une phrase qui tient reste entière ; 0 ne coupe rien.
  assert.equal(R.tete('Défaut : 3 personnes.', 6), 'Défaut : 3 personnes.');
  assert.equal(R.tete('Une phrase assez longue pour être coupée quelque part, mais pas ici.', 0),
    'Une phrase assez longue pour être coupée quelque part, mais pas ici.');
  // Le bout gardé tient sous douze mots.
  for (const n of [6, 8, 10, 11, -7, -8]) assert.ok(R.mots(R.tete('un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze.', n)) < R.LONGUE, String(n));
  // La phrase de « Pauses et présence » vient d'un panneau commun avec la version 2 : elle se coupe d'ici.
  assert.deepEqual(R.COUPES, { '#rg-presence-note': 6 });
});

test('le bilan du matériel quitte « Réglages » : les six chiffres d’avant, tels quels, pour « Détails › Stocks et retours »', () => {
  const bilan = { entrees: 480, lavees: 440, resteSale: 40, consommees: 455, restePropre: 25, minPropre: 0, attente: 12.4, enAttente: 2 };
  assert.deepEqual(V.bilanMateriel(bilan), [
    { nom: 'Revenu des vols', valeur: '480 u', note: '' },
    { nom: 'Lavé', valeur: '440 u', note: '40 u sales non lavées' },
    { nom: 'Emporté', valeur: '455 u', note: '' },
    { nom: 'Reste propre', valeur: '25 u', note: 'disponible demain' },
    { nom: 'Plus bas niveau', valeur: '0 u', note: 'passé par zéro' },
    { nom: 'Attente de matériel', valeur: '12 min', note: '2 préparations jamais servies' }
  ]);
  assert.deepEqual(V.bilanMateriel({ entrees: 0, lavees: 0, resteSale: 0, consommees: 0, restePropre: 0, minPropre: 5, attente: 0, enAttente: 1 }).map(c => c.note),
    ['', '', '', 'aucun amortisseur', '', '1 préparation jamais servie']);
  assert.deepEqual(V.bilanMateriel(null), []);
  // Le bloc, pour la page : un titre, six tuiles ; sans boucle du matériel, rien.
  const html = V.blocMateriel(bilan);
  assert.match(html, /^<section class="tp-sec tp-materiel" data-tp-materiel>/);
  assert.match(html, /<h3 class="tp-titre">Le matériel en boucle<\/h3>/);
  assert.equal((html.match(/class="tp-tuile"/g) || []).length, 6);
  assert.match(html, /<span>Reste propre<\/span><b>25 u<\/b><em>disponible demain<\/em>/);
  assert.equal(V.blocMateriel(null), '');
  // Le lien qui le remplace dans « Réglages ».
  assert.match(R.versDetails(), /^<p class="mini-note rs-vers-details">[^]*<button type="button" class="lien-discret" data-page="j-stocks">Détails › Stocks et retours →<\/button><\/p>$/);
  assert.match(R.versDetails(), /revenu des vols, lavé, reste propre/);
});
