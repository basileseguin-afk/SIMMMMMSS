/* RETOUCHE 52.2 (c 5) — la compagnie d'un chariot de la vue en relief, lue dans le résultat (direct-scene.js
 * `compagnieDuChariot`), sans navigateur : un lot en file, celle de sa commande ; un lot en cours, celle de ses commandes
 * si elles sont toutes de la même ; à défaut, celle de son vol ; aucune pour un retour sale, un lot de plusieurs
 * compagnies ou un chariot que rien ne rattache. Rien n'est ajouté aux chariots de la scène. Compagnies, commandes et
 * vols fictifs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../direct-scene.js');
const { scenes } = require('./direct-temoin.cjs');

const R = {
  classes: [{ id: 'NORD/BC', cie: 'NORD' }, { id: 'NORD/YC', cie: 'NORD' }, { id: 'SUD/YC', cie: 'SUD' }, { id: 'X/BC', cie: '' }],
  vols: [{ id: 'NO1', cie: 'NORD' }, { id: 'SU1', cie: 'SUD' }]
};
const chariot = o => ({ quoi: 'chariot', ton: 'repas', ...o });

test('un lot en file : la compagnie de sa commande', () => {
  assert.equal(D.compagnieDuChariot(R, chariot({ etat: 'file', classe: 'NORD/BC', vol: null })), 'NORD');
  assert.equal(D.compagnieDuChariot(R, chariot({ ton: 'equipement', etat: 'file', classe: 'SUD/YC' })), 'SUD');
});

test('un lot en cours : la compagnie de ses commandes, si elles sont toutes de la même ; sinon aucune', () => {
  assert.equal(D.compagnieDuChariot(R, chariot({ etat: 'en cours', classe: 'NORD/BC', classes: ['NORD/BC', 'NORD/YC'] })), 'NORD');
  assert.equal(D.compagnieDuChariot(R, chariot({ etat: 'en cours', classe: 'NORD/BC', classes: ['NORD/BC', 'SUD/YC'] })), null);
});

test('sans commande connue, la compagnie de son vol ; sans rien, aucune', () => {
  assert.equal(D.compagnieDuChariot(R, chariot({ etat: 'file', classe: 'X/BC', vol: 'SU1' })), 'SUD');
  assert.equal(D.compagnieDuChariot(R, chariot({ etat: 'file', classe: null, vol: 'NO1' })), 'NORD');
  assert.equal(D.compagnieDuChariot(R, chariot({ etat: 'file', classe: 'INCONNUE/BC', vol: null })), null);
  assert.equal(D.compagnieDuChariot(null, chariot({ etat: 'file', classe: 'NORD/BC' })), null);
});

test('un retour sale ne porte pas de compagnie : il ne change pas', () => {
  assert.equal(D.compagnieDuChariot(R, { quoi: 'chariot', ton: 'sale', etat: 'file', vol: 'NO1' }), null);
  assert.equal(D.compagnieDuChariot(R, { quoi: 'personne', ton: 'travail' }), null);
});

test('sur les deux unités fictives : chaque chariot de repas ou d’équipement en file a sa compagnie, et plusieurs compagnies se montrent', () => {
  for (const [nom, u] of Object.entries(scenes(require('node:path').join(__dirname, '..')))) {
    const vues = new Set();
    for (const t of [255, 365, 600]) {
      const chariots = D.circulation({ site: u.site, ilots: u.ilots, aire: u.aire, places: u.places, tranche: 50 }, u.journee, t).chariots;
      const avant = JSON.stringify(chariots);
      for (const o of chariots) {
        const cie = D.compagnieDuChariot(u.journee.r, o);
        if (o.ton === 'sale') assert.equal(cie, null, nom + ' : un retour sale sans compagnie');
        else if (o.etat === 'file') assert.ok(cie, nom + ' : un lot en file a sa compagnie (' + o.classe + ')');
        if (cie) vues.add(cie);
      }
      assert.equal(JSON.stringify(chariots), avant, nom + ' : rien n’est ajouté aux chariots');
    }
    assert.ok(vues.size >= 2, nom + ' : au moins deux compagnies (' + [...vues].join(', ') + ')');
  }
});
