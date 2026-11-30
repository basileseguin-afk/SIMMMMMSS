/* Évolution 29 (PROMPT 43) — la grande unité fictive : une page qui tient la charte sur six équipes peut déborder sur
 * quarante. On part de l'unité fictive des tests (`tests/plan-rejoue-fictif.cjs`) et l'on y ajoute cinq compagnies
 * fictives (LAC, MONT, PIC, VAL, RIVE), quatre classes chacune, leurs vols et sept équipes chacune : dix compagnies,
 * 37 commandes, 49 équipes. Aucune donnée de l'unité : les noms, les heures et les quantités sont inventés, dérivés des
 * vols fictifs de la référence. Partagé par les tests navigateur des pages « Lire ». */
const F = require('./plan-rejoue-fictif.cjs');
const REF = require('./non-regression.attendu.json');

const S = REF.scenarios.find(s => s.nom === 'unite-vol');
/** Les compagnies ajoutées : un nom, un préfixe de vol de trois lettres, un décalage de leurs heures. */
const AJOUTS = [
  { nom: 'LAC', pre: 'LAC', d: 20 },
  { nom: 'MONT', pre: 'MNT', d: 35 },
  { nom: 'PIC', pre: 'PCX', d: 50 },
  { nom: 'VAL', pre: 'VLX', d: 65 },
  { nom: 'RIVE', pre: 'RVX', d: 80 }
];
const CLASSES = ['BC', 'YC', 'CREW', 'SPML'];
const hh = t => (t == null ? '' : String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'));
const TETE = 'vol_id,compagnie,type_avion,sens,heure_std,heure_sta,nb_BC,nb_PC,nb_YC,nb_CREW,nb_SPML';
const LIGNE = v => [v.id, v.cie, v.avion, v.sens, v.sens === 'DEP' ? hh(v.std) : '', v.sens === 'RET' ? hh(v.sta) : '', v.bc, v.pc, v.yc, v.crew, v.spml].join(',');

/** Les vols de la grande unité : ceux de l'unité fictive, puis trois départs et deux retours par compagnie ajoutée. */
function vols() {
  const base = S.args.vols.filter(v => v.cie === 'NORD');
  const out = S.args.vols.slice();
  AJOUTS.forEach((c, k) => {
    const dep = base.filter(v => v.sens === 'DEP').slice(0, 3), ret = base.filter(v => v.sens === 'RET').slice(0, 2);
    dep.forEach((v, i) => out.push({ ...v, id: c.pre + (500 + 2 * i + 1), cie: c.nom, std: Math.min(23 * 60 + 30, v.std + c.d), pc: 0, yc: 120 + 10 * k }));
    ret.forEach((v, i) => out.push({ ...v, id: c.pre + (500 + 2 * i), cie: c.nom, sta: Math.min(23 * 60 + 30, v.sta + c.d), pc: 0, yc: 120 + 10 * k }));
  });
  return out;
}
/** Les vols, en CSV, une journée. */
const volsCsv = () => TETE + '\n' + vols().map(LIGNE).join('\n') + '\n';
/** Les mêmes vols, datés : `jours` jours de suite à partir de `debut` (une date fictive). */
function volsDatesCsv(jours = 3, debut = '2031-03-03') {
  const [a, m, j] = debut.split('-').map(Number), lignes = [];
  for (let i = 0; i < jours; i++) {
    const d = new Date(Date.UTC(a, m - 1, j + i)).toISOString().slice(0, 10);
    for (const v of vols()) lignes.push(d + ',' + LIGNE(v));
  }
  return 'date,' + TETE + '\n' + lignes.join('\n') + '\n';
}

/** Une équipe manuelle de plus. */
const equipe = (id, nom, service, debut, jour, personnes, lots) =>
  ({ id, nom, service, type: 'manuel', debut, jour, personnes, pauses: [], lots, regime: { actif: true } });

/** La sauvegarde de la grande unité : l'unité fictive, ses zones en grille, et ce qu'on y ajoute. */
function sauvegarde() {
  const s = F.sauvegardeFictive(), st = s.contenu['ory-ateliers-v1'];
  for (const c of AJOUTS) {
    st.compagnies.push({ nom: c.nom, classes: CLASSES.slice() });
    const n = c.nom.toLowerCase(), cmd = k => c.nom + '/' + k;
    st.ateliers.push(
      equipe('cu-' + n, 'Cuisine ' + c.nom, 'cuisine', '21:00', -1, 2, [[cmd('BC')]]),
      equipe('cs-' + n, 'Cuisine équipage ' + c.nom, 'cuisine', '22:00', -1, 1, [[cmd('CREW'), cmd('SPML')]]),
      equipe('pr-' + n, 'Prépa ' + c.nom, 'preparation', '01:00', 0, 2, [[cmd('BC')]]),
      equipe('my-' + n, 'Montage ' + c.nom, 'prepa', '03:30', 0, 4, [[cmd('YC')]]),
      equipe('mb-' + n, 'Montage affaires ' + c.nom, 'prepa', '04:00', 0, 2, [[cmd('BC')]]),
      equipe('me-' + n, 'Montage équipage ' + c.nom, 'prepa', '04:30', 0, 2, [[cmd('CREW'), cmd('SPML')]]),
      equipe('ar-' + n, 'Armement ' + c.nom, 'armement', '03:00', 0, 1, [[c.nom + '/@ARM']])
    );
  }
  return s;
}

/** Ce que compte la grande unité, pour s'assurer qu'elle est bien grande. */
function taille() {
  const st = sauvegarde().contenu['ory-ateliers-v1'];
  return { equipes: st.ateliers.length, compagnies: st.compagnies.length, commandes: st.compagnies.reduce((s, c) => s + c.classes.length, 0) };
}

module.exports = { AJOUTS, vols, volsCsv, volsDatesCsv, sauvegarde, taille };
