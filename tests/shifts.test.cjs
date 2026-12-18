/* Évolution 47 (a) — les shifts d'une équipe Robot (shifts.js), et leur entrée de la sauvegarde, « ory-shifts-v1 ».
 *
 * Le premier shift reste dans les champs de l'équipe ; les suivants, et le nom du premier, dans l'entrée. Une équipe d'un
 * seul shift est l'équipe d'aujourd'hui ; une unité sans shift n'a pas l'entrée, et ses équipes, ses arguments de calcul
 * et sa sauvegarde restent ceux d'avant. Des équipes et des heures inventées. */
const test = require('node:test');
const assert = require('node:assert/strict');
const SH = require('../shifts.js');
const A = require('../ateliers.js');
const J = require('../moteur/journee.js');
const UI = require('../ui-model.js');
const F = require('./plan-rejoue-fictif.cjs');

const stockage = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m };
};
const SUIVANT = (p = {}) => ({ id: 'rb-s2', nom: 'Après-midi', debut: '13:00', jour: 0, personnes: null, ...p });
const vols = () => UI.parseFlights(F.volsCsv(), { eta: true, spmlParCabine: true, date: true });

test('l’entrée : son nom, son enveloppe, relue telle quelle', () => {
  assert.equal(SH.CLE, 'ory-shifts-v1');
  const e = SH.enveloppe({ rb: [{ nom: 'Matin' }, SUIVANT({ personnes: 6 })] });
  assert.deepEqual(e, { schema: 'ory-shifts', version: 1, equipes: { rb: [{ nom: 'Matin' }, { id: 'rb-s2', nom: 'Après-midi', debut: '13:00', jour: 0, personnes: 6 }] } });
  assert.deepEqual(SH.lireEnveloppe(JSON.parse(JSON.stringify(e))), e.equipes, 'aller-retour identique');
});

test('une entrée fausse est refusée, avec ce qu’il faut corriger', () => {
  const refus = (eq, re) => assert.throws(() => SH.valider(eq), re);
  refus({ rb: [] }, /de 1 à 6 shifts/);
  refus({ rb: [{ nom: 'Matin', debut: '05:00' }, SUIVANT()] }, /premier shift ne porte que son nom/);
  refus({ rb: [{ nom: 'Matin' }, SUIVANT({ debut: '25h' })] }, /Arrive à/);
  refus({ rb: [{ nom: 'Matin' }, SUIVANT({ jour: -2 })] }, /J−1 ou J/);
  refus({ rb: [{ nom: 'Matin' }, SUIVANT({ personnes: 2.5 })] }, /calculé/);
  refus({ rb: [{ nom: 'Matin' }, SUIVANT({ nom: ' ' })] }, /un nom de shift/);
  refus({ rb: [{ nom: 'Matin' }, SUIVANT()], rc: [{ nom: 'Matin' }, SUIVANT()] }, /en double/);
  refus({ rb: [{ nom: 'Matin' }, SUIVANT({ id: 'rc' })], rc: [{ nom: 'Matin' }] }, /à la fois une équipe et un shift/);
  assert.throws(() => SH.lireEnveloppe({ schema: 'ory-shifts', version: 2, equipes: {} }), /version 2 inconnue/);
  assert.throws(() => SH.lireEnveloppe({ schema: 'ory-shifts', version: 1, equipes: {}, autre: 1 }), /champ inconnu/);
});

test('le navigateur : sans shift, aucune entrée ; une entrée abîmée se lit comme aucune, et le dit', () => {
  const s = stockage({ [SH.CLE]: 'vieux' });
  assert.equal(SH.ecrire(s, {}), null);
  assert.equal(s.getItem(SH.CLE), null, 'sans shift, l’entrée est retirée');
  SH.ecrire(s, { rb: [{ nom: 'Matin' }, SUIVANT()] });
  assert.deepEqual(SH.lire(s).equipes.rb[1], SUIVANT());
  const abimee = SH.lire(stockage({ [SH.CLE]: '{pas du json' }));
  assert.deepEqual([abimee.equipes, abimee.abimee], [{}, true]);
  assert.ok(abimee.erreur);
});

test('relue avec les équipes : seules les équipes Robot qui existent gardent leurs shifts', () => {
  const ateliers = [{ id: 'rb', type: 'robot' }, { id: 'mo', type: 'manuel' }];
  assert.deepEqual(SH.desEquipes(undefined, ateliers), {});
  const lu = SH.desEquipes({ rb: [{ nom: 'Matin' }, SUIVANT()], mo: [{ nom: 'Matin' }, SUIVANT({ id: 'mo-s2' })], parti: [{ nom: 'Nuit' }] }, ateliers);
  assert.deepEqual(Object.keys(lu), ['rb']);
  assert.throws(() => SH.desEquipes({ rb: [{ nom: 'Matin' }, SUIVANT({ id: 'mo' })] }, ateliers), /à la fois une équipe et un shift/);
});

test('les noms par défaut suivent l’heure d’arrivée, pas le jour : Matin, Après-midi, Nuit ; un nom pris reçoit un numéro', () => {
  assert.deepEqual(['05:00', '12:00', '19:59', '20:00', '02:00'].map(h => SH.nomParDefaut(h, 0)), ['Matin', 'Après-midi', 'Après-midi', 'Nuit', 'Nuit']);
  assert.equal(SH.nomParDefaut('22:00', -1), 'Nuit');
  // La veille n'est pas la nuit (retouche 56.1 a) : seule l'heure compte.
  assert.deepEqual(['03:59', '04:00', '06:00', '11:59', '13:30', '19:59', '20:00'].map(h => SH.nomParDefaut(h, -1)),
    ['Nuit', 'Matin', 'Matin', 'Matin', 'Après-midi', 'Après-midi', 'Nuit']);
  assert.equal(SH.nomParDefaut('30:00', 0), 'Matin', 'une heure du lendemain se lit à son heure');
  assert.equal(SH.nomParDefaut('06:00', 0, ['Matin', 'matin 2']), 'Matin 3');
});

/** Une petite unité : un robot du matin, calculé ou saisi. */
const etat = (p = {}) => ({ ateliers: [{ id: 'rb', nom: 'Robot', service: 'prepa', type: 'robot', debut: '05:00', jour: 0, personnes: 4, ...p }] });
const calcule = a => a.effectif === 'calcule';

test('ajouter un shift : il arrive à la fin de la présence du dernier, le jour du vol, calculé, nommé par son heure ; puis un troisième', () => {
  const e = etat();
  const s = SH.ajouter(e, 'rb', 450, calcule);
  assert.deepEqual(s, { id: 'rb-s2', nom: 'Après-midi', debut: '12:30', jour: 0, personnes: null });
  assert.deepEqual(e.shifts.rb[0], { nom: 'Matin' }, 'le premier prend son nom par défaut');
  SH.ajouter(e, 'rb', 450, calcule);
  assert.deepEqual(e.shifts.rb.slice(1).map(x => [x.id, x.nom, x.debut]), [['rb-s2', 'Après-midi', '12:30'], ['rb-s3', 'Nuit', '20:00']]);
  assert.ok(SH.aDesShifts(e, 'rb'));
  assert.deepEqual(SH.shiftsDe(e, e.ateliers[0], calcule).map(x => [x.id, x.debut, x.personnes, x.premier]),
    [['rb', '05:00', 4, true], ['rb-s2', '12:30', null, false], ['rb-s3', '20:00', null, false]]);
  assert.throws(() => SH.ajouter({ ateliers: [{ id: 'mo', type: 'manuel', debut: '05:00' }] }, 'mo', 450), /seule une équipe Robot/);
});

test('les shifts se rangent par heure d’arrivée : un shift qui arrive avant le premier prend les champs de l’équipe', () => {
  const e = etat();
  SH.ajouter(e, 'rb', 450, calcule);
  SH.regler(e, 'rb', 'rb-s2', 'personnes', 6, calcule);
  // La « Nuit » de la veille arrive avant le matin : elle devient le premier shift, l'ancien premier un shift suivant.
  SH.regler(e, 'rb', 'rb-s2', 'debut', '22:00', calcule);
  SH.regler(e, 'rb', 'rb-s2', 'jour', -1, calcule);
  SH.regler(e, 'rb', 'rb', 'nom', 'Nuit', calcule);
  const a = e.ateliers[0];
  assert.deepEqual([a.debut, a.jour, a.personnes, a.effectif], ['22:00', -1, 6, 'fixe']);
  // Chaque nom suit son shift : l'ancien premier, « Matin », devient le second.
  assert.deepEqual(e.shifts.rb, [{ nom: 'Nuit' }, { id: 'rb-s2', nom: 'Matin', debut: '05:00', jour: 0, personnes: 4 }]);
  assert.throws(() => SH.regler(e, 'rb', 'rb', 'debut', '06:00', calcule), /celles de l’équipe/);
});

test('le nom d’un shift fait 30 caractères au plus ; un nom plus long d’une sauvegarde d’avant reste tel quel (évolution 48 b)', () => {
  assert.equal(SH.NOM_MAX, 30);
  const long = 'Relève de la ligne du soir, côté B', trente = 'Relève de la ligne du soir, cô';
  assert.deepEqual([long.length, trente.length], [34, 30]);
  // Une sauvegarde d'avant : le nom du premier, celui d'un suivant, 34 caractères ; relus sans erreur, tels quels.
  const avant = { schema: 'ory-shifts', version: 1, equipes: { rb: [{ nom: long }, SUIVANT({ nom: long + ' 2' })] } };
  const lu = SH.lireEnveloppe(JSON.parse(JSON.stringify(avant)));
  assert.deepEqual(lu.rb.map(s => s.nom), [long, long + ' 2'], 'relus tels quels');
  const e = { ...etat(), shifts: lu };
  // Régler un autre champ, ranger, ajouter : le nom ne bouge pas.
  SH.regler(e, 'rb', 'rb-s2', 'debut', '14:00', calcule);
  SH.ajouter(e, 'rb', 450, calcule);
  assert.deepEqual(e.shifts.rb.slice(0, 2).map(s => s.nom), [long, long + ' 2'], 'il ne se raccourcit pas de lui-même');
  assert.deepEqual(SH.lireEnveloppe(SH.enveloppe(e.shifts)).rb.slice(0, 2).map(s => s.nom), [long, long + ' 2'], 'réécrit, il reste entier');
  // L'utilisateur le change : 30 caractères au plus, le premier comme un suivant.
  SH.regler(e, 'rb', 'rb', 'nom', long + ' ', calcule);
  SH.regler(e, 'rb', 'rb-s2', 'nom', 'x'.repeat(45), calcule);
  assert.deepEqual(e.shifts.rb.slice(0, 2).map(s => s.nom), [trente, 'x'.repeat(30)]);
  // Un nom coupé ne finit pas par une espace.
  SH.regler(e, 'rb', 'rb', 'nom', 'Relève de la ligne du soir et du matin', calcule);
  assert.equal(e.shifts.rb[0].nom, 'Relève de la ligne du soir et');
  SH.regler(e, 'rb', 'rb', 'nom', trente, calcule);
  assert.equal(e.shifts.rb[0].nom, trente, '30 caractères : entier');
});

test('retirer un shift : le suivant prend la place du premier ; revenue à un shift, l’équipe n’a plus d’entrée', () => {
  const e = etat({ effectif: 'calcule' });
  SH.ajouter(e, 'rb', 450, calcule);
  SH.regler(e, 'rb', 'rb-s2', 'personnes', 5, calcule);
  SH.retirer(e, 'rb', 'rb', calcule);
  assert.deepEqual([e.ateliers[0].debut, e.ateliers[0].personnes, e.ateliers[0].effectif], ['12:30', 5, 'fixe']);
  assert.equal(e.shifts, undefined, 'un seul shift : l’équipe d’aujourd’hui');
  assert.throws(() => SH.retirer(e, 'rb', 'rb', calcule), /au moins un shift/);
});

test('ateliers.js garde les shifts des robots avec les équipes ; sans eux, l’état d’avant', () => {
  const s = F.sauvegardeFictive(), brut = s.contenu['ory-ateliers-v1'];
  assert.equal('shifts' in A.valider(brut), false, 'une sauvegarde d’avant : aucun champ de plus');
  const avec = A.valider({ ...brut, shifts: { rb: [{ nom: 'Matin' }, SUIVANT()], mo: [{ nom: 'Matin' }, SUIVANT({ id: 'mo-s2' })] } });
  assert.deepEqual(Object.keys(avec.shifts), ['rb'], 'seul le robot garde les siens');
});

test('les outils relisent l’entrée ; le calcul la reçoit sur l’équipe, seulement avec deux shifts ou plus', () => {
  const base = F.sauvegardeFictive(), v = vols();
  const argsBase = J.argumentsDeLaJournee(base, v);
  assert.equal(argsBase.ateliers.some(a => 'shifts' in a), false, 'sans entrée, aucune équipe ne porte de shifts');
  const avec = F.sauvegardeFictive();
  avec.contenu['ory-shifts-v1'] = SH.enveloppe({ rb: [{ nom: 'Matin' }, SUIVANT()] });
  const args = J.argumentsDeLaJournee(avec, v);
  assert.deepEqual(args.ateliers.find(a => a.id === 'rb').shifts, [{ nom: 'Matin' }, SUIVANT()]);
  // Un seul shift nommé : l'équipe d'aujourd'hui, champ par champ — les arguments de la base, à l'octet.
  const un = F.sauvegardeFictive();
  un.contenu['ory-shifts-v1'] = SH.enveloppe({ rb: [{ nom: 'Matin' }] });
  assert.equal(JSON.stringify(J.argumentsDeLaJournee(un, v)), JSON.stringify(argsBase));
  const fausse = F.sauvegardeFictive();
  fausse.contenu['ory-shifts-v1'] = { schema: 'ory-shifts', version: 1, equipes: { rb: [] } };
  assert.throws(() => J.argumentsDeLaJournee(fausse, v), /shifts des équipes/);
});
