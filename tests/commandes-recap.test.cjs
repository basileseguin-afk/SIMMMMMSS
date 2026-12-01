/* Évolution 28 (e) — « Commandes », le récap des temps : le tableau de tous les temps par vol, dessiné par commande de
 * la liste (commandes-recap.js). Une rangée par commande, dans l'ordre de la liste ; une colonne par service ; puis
 * « Total par vol », « Vols » et « Sur la journée » ; une ligne de total par service. Les champs sont ceux du tableau
 * d'avant (`data-rg-champ`), que reglages.js écoute. Compagnies, services et équipes fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const CR = require('../commandes-recap.js');
const P = require('../moteur/production.js');

/** Un récap des temps (la forme de `OrlyEchanges.recapManMinutes`), à la main : trois commandes, trois services. */
function recap() {
  return {
    colonnes: [{ id: 'arm', nom: 'Armement', parCompagnie: true }, { id: 'mont', nom: 'Montage', robot: true }, { id: 'cui', nom: 'Cuisine' }],
    lignes: [
      { classe: { id: 'NORD/BC', cie: 'NORD', cabine: 'BC' }, vols: 4, parVol: 95, jour: 380, cellules: {
        arm: { source: 'compagnie' }, mont: { source: 'propre', parVol: 60, jour: 240 }, cui: { source: 'commun', parVol: 35, jour: 140 } } },
      { classe: { id: 'NORD/YC', cie: 'NORD', cabine: 'YC' }, vols: 0, parVol: 0, jour: 0, cellules: {
        arm: { source: 'compagnie' }, mont: { source: 'robot', debit: 300, debitRobot: 300, debitPropre: false, equipe: { id: 'rb', nom: 'Robot' } }, cui: { source: 'hors' } } },
      { classe: { id: 'EST/YC', cie: 'EST', cabine: 'YC' }, vols: 2, parVol: 30, jour: 60, cellules: {
        arm: { source: 'compagnie' }, mont: { source: 'case', parVol: 30, jour: 60, atelier: 'Montage 1' }, cui: { source: 'manque', parVol: null, jour: null } } }
    ],
    lignesCie: [
      { compagnie: 'NORD', cellules: { arm: { source: 'propre', parVol: 18, commun: 12 } } },
      { compagnie: 'EST', cellules: { arm: { source: 'commun', parVol: 12, commun: 12 } } }
    ],
    totaux: { jour: { arm: 100, mont: 300, cui: 140 }, jourTotal: 540 }
  };
}
const cellules = (h, id) => h.match(new RegExp(`<tr data-co-recap="${id.replace('/', '\\/')}"[\\s\\S]*?</tr>`))[0];

test('les rangées : les commandes de la liste, dans son ordre, rangées par compagnie ; « Chercher » les filtre', () => {
  const r = recap();
  const ids = g => g.map(x => [x.cie, x.lignes.map(l => l.classe.id)]);
  assert.deepEqual(ids(CR.rangees(r, ['EST/YC', 'NORD/BC', 'NORD/YC', 'SUD/BC'])), [['EST', ['EST/YC']], ['NORD', ['NORD/BC', 'NORD/YC']]],
    'l’ordre de la liste ; une commande sans ligne au récap n’a pas de rangée');
  assert.deepEqual(ids(CR.rangees(r, ['EST/YC', 'NORD/BC', 'NORD/YC'], 'nord')), [['NORD', ['NORD/BC', 'NORD/YC']]]);
  assert.deepEqual(ids(CR.rangees(r, [])), [['EST', ['EST/YC']], ['NORD', ['NORD/BC', 'NORD/YC']]], 'sans liste : par compagnie et par classe');
});

test('le récap : une colonne par service, puis « Total par vol », « Vols », « Sur la journée » ; une ligne de total par service', () => {
  const h = CR.html(recap(), { ordre: ['EST/YC', 'NORD/BC', 'NORD/YC'] });
  const tetes = [...h.match(/<thead>[\s\S]*?<\/thead>/)[0].matchAll(/<th scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
  assert.deepEqual(tetes, ['Commande', 'Armement', 'Montage', 'Cuisine', 'Total par vol', 'Vols', 'Sur la journée']);
  assert.equal((h.match(/<tr data-co-recap=/g) || []).length, 3, 'une rangée par commande');
  assert.match(cellules(h, 'NORD/BC'), /<th scope="row"><span class="co-nom">NORD<\/span> <span class="co-classe">Business<\/span><\/th>/, 'la pastille, l’étiquette');
  // Les totaux de la rangée : par vol, ses vols, sur la journée.
  assert.match(cellules(h, 'NORD/BC'), new RegExp(`<td class="rg-recap-total g">${P.heuresFr(95)}</td><td class="rg-recap-vols">4</td><td class="rg-recap-total">${P.heuresFr(380, 2)}</td>`));
  // Une commande sans vol le jour affiché garde sa rangée, avec « aucun vol ».
  assert.match(cellules(h, 'NORD/YC'), /<td class="rg-recap-vols aucun">aucun vol<\/td>/);
  // La ligne de total : chaque service sur la journée, et le tout.
  const pied = h.match(/<tfoot>[\s\S]*?<\/tfoot>/)[0];
  assert.match(pied, /<th scope="row">Total sur la journée<\/th>/);
  for (const m of [100, 300, 140]) assert.ok(pied.includes(P.heuresFr(m, 2) + ' h'), 'le total d’un service : ' + m);
  assert.ok(pied.includes(P.heuresFr(540, 2) + ' h'));
  assert.doesNotMatch(h, /<details|aria-expanded|data-rg-action/, 'ni bloc à déplier, ni bouton');
});

test('les champs sont ceux du tableau de tous les temps : saisi, repris, à renseigner ; un robot, son débit ; une case, du texte', () => {
  const h = CR.html(recap(), { ordre: ['EST/YC', 'NORD/BC', 'NORD/YC'] });
  // Sa valeur, dans le champ ; celle de toutes les compagnies, reprise (le champ vide la suit) ; à renseigner.
  assert.match(cellules(h, 'NORD/BC'), /<td class="rgr propre g"><input type="number" min="0" step="any" value="1"\s+placeholder="" data-rg-champ="recap" data-service="mont" data-classe="NORD\/BC"/);
  assert.match(cellules(h, 'NORD/BC'), new RegExp(`<td class="rgr commun g"><input type="number" min="0" step="any" value=""\\s+placeholder="${P.heuresFr(35)}" data-rg-champ="recap" data-service="cui" data-classe="NORD/BC"`));
  assert.match(cellules(h, 'EST/YC'), /<td class="rgr manque g"><input [^>]*placeholder="à saisir" data-rg-champ="recap" data-service="cui" data-classe="EST\/YC"/);
  assert.match(cellules(h, 'NORD/YC'), /<td class="rgr hors g"[^>]*><\/td>/, 'hors de son chemin : une case vide');
  assert.match(cellules(h, 'NORD/YC'), /data-rg-champ="recap-debit" data-atelier="rb" data-classe="NORD\/YC"[^>]*> <small>pl\/h<\/small>/);
  assert.match(cellules(h, 'EST/YC'), new RegExp(`<td class="rgr case g" title="Fixée dans l’équipe « Montage 1 » : elle se change dans sa fiche">${P.heuresFr(30)}</td>`));
  // Un service par compagnie : un seul champ, sur toutes ses rangées.
  assert.equal((h.match(/data-rg-champ="recap-cie"/g) || []).length, 2, 'un champ par compagnie');
  assert.match(cellules(h, 'NORD/BC'), /<td class="rgr propre g co-recap-cie" rowspan="2"><input type="number" min="0" step="any" value="0.3"\s+placeholder="0,2" data-rg-champ="recap-cie" data-service="arm" data-cie="NORD"/);
  assert.doesNotMatch(cellules(h, 'NORD/YC'), /recap-cie/, 'la seconde rangée de la compagnie : la case du dessus la couvre');
  assert.match(cellules(h, 'EST/YC'), /<td class="rgr commun g co-recap-cie"><input type="number" min="0" step="any" value=""\s+placeholder="0,2" data-rg-champ="recap-cie" data-service="arm" data-cie="EST"/);
});

test('la commande venue de sa fiche est choisie ; en lecture seule, les champs sont grisés ; un nom venu d’un fichier est échappé', () => {
  const r = recap();
  const h = CR.html(r, { ordre: ['EST/YC', 'NORD/BC', 'NORD/YC'], choisie: 'NORD/YC', verrou: true });
  assert.match(h, /<tr data-co-recap="NORD\/YC" class="choisie" aria-current="true">/);
  assert.equal((h.match(/class="choisie"/g) || []).length, 1);
  assert.doesNotMatch(h, /<input(?![^>]*disabled)[^>]*>/, 'en lecture seule, chaque champ est grisé');
  r.lignes[2].classe = { id: '<img src=x>/YC', cie: '<img src=x>', cabine: 'YC' };
  const e = CR.html(r, {});
  assert.doesNotMatch(e, /<img/);
  assert.match(e, /&lt;img src=x&gt;/);
  assert.match(CR.html({ colonnes: [], lignes: [], totaux: {} }, {}), /Rien à montrer/);
  assert.match(CR.html(recap(), { filtre: 'ZZZ' }), /Aucune commande ne correspond à « ZZZ »/);
});
