/* Évolution 31 (PROMPT 49) — une équipe enchaîne les commandes d'une même compagnie. Ce que les tests de la règle
 * partagent : les unités fictives (l'unité fictive, la grande unité fictive, et l'unité fictive dont le Montage tient
 * une ligne par commande, rangées par échéance : la liste d'une équipe qui prépare pour plusieurs compagnies), leur
 * programme de trois jours joué par les outils, la mesure de la règle (les changements de compagnie de chaque équipe),
 * les empreintes de leurs résultats, et de quoi faire jouer la page règle coupée dans un test navigateur
 * (`couperDansLaPage`). Les empreintes se jouent sur un autre arbre (`racine`) : sur le commit d'avant
 * la règle, elles ont donné ce que tests/enchainement.test.cjs attend, règle coupée.
 * Retouche 49.1 (g) : une commande déjà en retard est protégée aussi (décision du 02/12). Sur ces trois unités, le Montage
 * est saturé (la plupart de ses commandes finissent après leur échéance dans son ordre) : la règle n'y enchaîne presque plus rien.
 * Une quatrième unité, qui n'est pas saturée, porte la mesure : la même, une ligne par commande au Montage, avec les vols
 * de la journée sans retard. Et une seconde mesure : les allers-retours entre compagnies (`allersRetours`).
 * Aucune donnée de l'unité : compagnies, vols, équipes et quantités sont fictifs.
 *
 *     node tests/enchainement-fictif.cjs               # les mesures, règle coupée puis en marche
 *     node tests/enchainement-fictif.cjs --empreintes  # les empreintes de cet arbre, règle coupée
 */
const crypto = require('node:crypto'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const F = require('./plan-rejoue-fictif.cjs');
const G = require('./grande-unite-fictive.cjs');

const RACINE = path.resolve(__dirname, '..');
const empreinte = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');

/**
 * L'unité fictive, le Montage une ligne par commande, dans l'ordre des échéances — ce que donne « Toutes les
 * commandes, une par ligne » : NORD, SUD, OUEST, puis de nouveau NORD, SUD et OUEST pour leurs repas d'équipage et
 * leurs repas spéciaux… Ses commandes sont celles qu'il avait, réunies autrement.
 */
function sauvegardeUneLigneParCommande() {
  const s = F.sauvegardeFictive(), mo = s.contenu['ory-ateliers-v1'].ateliers.find(a => a.id === 'mo');
  mo.lots = ['NORD/YC', 'SUD/YC', 'OUEST/YC', 'NORD/BC', 'SUD/BC', 'OUEST/BC', 'NORD/PC', 'OUEST/PC', 'NORD/CREW', 'OUEST/CREW',
    'NORD/SPML', 'SUD/SPML', 'OUEST/SPML'].map(id => [id]);
  return s;
}

/** La journée sans retard de l'unité fictive (`F.volsSansRetardCsv()`), datée : `jours` jours de suite, les mêmes vols chaque jour. */
function volsSansRetardDatesCsv(jours = 3, debut = '2031-03-03') {
  const [tete, ...vols] = F.volsSansRetardCsv().trim().split('\n'), [a, m, j] = debut.split('-').map(Number), lignes = [];
  for (let i = 0; i < jours; i++) {
    const d = new Date(Date.UTC(a, m - 1, j + i)).toISOString().slice(0, 10);
    for (const v of vols) lignes.push(d + ',' + v);
  }
  return 'date,' + tete + '\n' + lignes.join('\n') + '\n';
}

/**
 * Les unités fictives : leur sauvegarde, une journée de vols, le programme de trois jours. Les trois premières ont un
 * Montage saturé (`saturee`) : la plupart de ses commandes finissent après leur échéance, règle coupée. La quatrième ne
 * l'est pas : le Montage une ligne par commande, et les vols de la journée sans retard — aucune commande en retard.
 */
const UNITES = {
  fictive: { nom: 'unité fictive', saturee: true, sauvegarde: () => F.sauvegardeFictive(), jour: () => F.volsCsv(), troisJours: () => F.volsDatesCsv(3) },
  grande: { nom: 'grande unité fictive', saturee: true, sauvegarde: () => G.sauvegarde(), jour: () => G.volsCsv(), troisJours: () => G.volsDatesCsv(3) },
  lignes: { nom: 'unité fictive, une ligne par commande au Montage', saturee: true, sauvegarde: sauvegardeUneLigneParCommande, jour: () => F.volsCsv(),
    troisJours: () => F.volsDatesCsv(3) },
  nonSaturee: { nom: 'unité fictive non saturée (une ligne par commande au Montage, la journée sans retard)', saturee: false,
    sauvegarde: sauvegardeUneLigneParCommande, jour: () => F.volsSansRetardCsv(), troisJours: () => volsSansRetardDatesCsv(3) }
};

/**
 * Une unité jouée par les outils de `racine` : `periode` (son programme de trois jours, tel que
 * outils/simuler-periode.cjs l'écrit) et `journee` (une journée, outils/simuler-journee.cjs). `sansEnchainer` : la
 * règle coupée (un arbre d'avant la règle ne connaît pas l'option : il joue sa journée).
 */
async function jouer(cle, { sansEnchainer = false, racine = RACINE } = {}) {
  const OJ = require(path.join(racine, 'outils/simuler-journee.cjs')), OP = require(path.join(racine, 'outils/simuler-periode.cjs'));
  const u = UNITES[cle], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ory-enchainement-'));
  try {
    const f = (nom, texte) => { const x = path.join(dir, nom); fs.writeFileSync(x, texte); return x; };
    const sv = f('unite-fictive.json', JSON.stringify(u.sauvegarde()));
    const journee = await OJ.simulerJournee(sv, f('vols-fictifs.csv', u.jour()), undefined, { sansEnchainer });
    const { _journees, _vols, ...periode } = await OP.simulerPeriode(sv, f('trois-jours-fictifs.csv', u.troisJours()), undefined, { sansEnchainer });
    return { journee, periode };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

/** Les empreintes de l'unité fictive, de la grande et de l'unité non saturée, règle coupée : ce que la base rendait, octet pour octet. */
async function empreintes(racine = RACINE) {
  const out = {};
  for (const cle of ['fictive', 'grande', 'nonSaturee']) {
    const r = await jouer(cle, { sansEnchainer: true, racine });
    out[cle] = { journee: empreinte(r.journee), periode: empreinte(r.periode) };
  }
  return out;
}

/**
 * Dans un test navigateur : la page joue règle coupée. La page n'a aucun réglage pour la règle (elle joue par défaut) ;
 * un test qui compare la page à une référence relevée avant la règle pose, avant de l'ouvrir, l'interrupteur du moteur
 * (`enchainer: false`) sur chaque journée qu'elle calcule. `cible` : la page ou le contexte de Playwright ; à appeler
 * avant d'ouvrir la page (le script se pose à chaque chargement). Rien d'autre ne change dans la page.
 */
async function couperDansLaPage(cible) {
  await cible.addInitScript(() => {
    let moteur;
    Object.defineProperty(window, 'MoteurProduction', { configurable: true, get: () => moteur,
      set: api => { const simuler = api.simuler; moteur = { ...api, simuler: args => simuler({ ...args, enchainer: false }) }; } });
  });
}

/* ---- la mesure ------------------------------------------------------------- */

const compagnies = l => new Set((l.classes || []).map(id => String(id).slice(0, String(id).lastIndexOf('/'))));
/** Les lots qu'une équipe qui prépare a commencés, dans l'ordre où elle les a faits. */
const lotsFaits = v => v.lots.filter(l => !l.dispo && !l.handling && !l.retourVol && Number.isFinite(l.debut) && (!l.impossible || l.fait > 0))
  .map((l, i) => ({ l, i })).sort((x, y) => x.l.debut - y.l.debut || x.i - y.i).map(x => x.l);
/**
 * Les changements de compagnie d'une journée, équipe par équipe (celles qui préparent des commandes : à la main, robot) :
 * un changement chaque fois que deux lots faits à la suite n'ont aucune compagnie en commun (un lot de plusieurs
 * compagnies est de chacune). `{ parEquipe: { id: n }, total }`.
 */
function changementsDeCompagnie(resultat) {
  const parEquipe = {};
  for (const v of resultat.ateliers.filter(x => x.type === 'manuel' || x.type === 'robot')) {
    const lots = lotsFaits(v);
    let n = 0;
    for (let i = 1; i < lots.length; i++) { const avant = compagnies(lots[i - 1]); if (![...compagnies(lots[i])].some(c => avant.has(c))) n++; }
    parEquipe[v.id] = n;
  }
  return { parEquipe, total: Object.values(parEquipe).reduce((n, x) => n + x, 0) };
}
/**
 * Les allers-retours entre compagnies d'une journée, équipe par équipe : les suites « une compagnie, une autre, retour à
 * la première ». Trois lots qu'une équipe fait à la suite en comptent un quand le deuxième n'a aucune compagnie en commun
 * avec le premier, ni le troisième avec le deuxième, et que le troisième en a une en commun avec le premier (un lot de
 * plusieurs compagnies est de chacune). `{ parEquipe: { id: n }, total }`.
 */
function allersRetours(resultat) {
  const parEquipe = {}, commun = (x, y) => { const cx = compagnies(x); return [...compagnies(y)].some(c => cx.has(c)); };
  for (const v of resultat.ateliers.filter(x => x.type === 'manuel' || x.type === 'robot')) {
    const lots = lotsFaits(v);
    let n = 0;
    for (let i = 2; i < lots.length; i++) if (!commun(lots[i - 2], lots[i - 1]) && !commun(lots[i - 1], lots[i]) && commun(lots[i - 2], lots[i])) n++;
    parEquipe[v.id] = n;
  }
  return { parEquipe, total: Object.values(parEquipe).reduce((n, x) => n + x, 0) };
}
/** L'ordre où une équipe a fait ses lots : leurs noms. */
const ordreDe = (resultat, id) => lotsFaits(resultat.ateliers.find(v => v.id === id)).map(l => l.nom);

const somme = (l, f) => l.reduce((n, x) => n + (f(x) || 0), 0);
const arrondi = (x, d = 1) => (Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : x);
/**
 * Ce que la preuve mesure d'une journée : les changements de compagnie et les allers-retours entre compagnies (« une
 * compagnie, une autre, retour à la première ») ; les commandes en retard, celles qui ne sont
 * pas finies, le plus grand retard ; les vols (à l'heure, chargés en retard, pas chargés du tout) et leur plus grand
 * retard ; les effectifs calculés ; les heures de travail (personnes × minutes, en heures : celles des équipes qui
 * préparent, puis celles de toutes les équipes) et les heures sup ; les attentes (celle des équipes devant leur amont,
 * et le séjour des commandes entre deux services).
 */
function mesuresDuJour(resultat) {
  const k = resultat.indicateurs, c = changementsDeCompagnie(resultat), ar = allersRetours(resultat);
  const sejours = (resultat.stocks && resultat.stocks.sejours) || [];
  const heures = equipes => arrondi(somme(equipes, v => v.travail * (+v.personnes || 0)) / 60, 2);
  return {
    changements: c.total, changementsParEquipe: Object.fromEntries(Object.entries(c.parEquipe).filter(([, n]) => n > 0)),
    allersRetours: ar.total, allersRetoursParEquipe: Object.fromEntries(Object.entries(ar.parEquipe).filter(([, n]) => n > 0)),
    enRetard: k.enRetard, pasFinies: k.pasFinies, retardMax: arrondi(k.retardMax), retardMoyen: arrondi(k.retardMoyen),
    volsAHeure: k.volsAHeure, volsEnRetard: k.volsCharges - k.volsAHeure, volsNonCharges: resultat.vols.length - k.volsCharges,
    retardVolMax: arrondi(k.retardVolMax),
    effectifs: Object.fromEntries(Object.entries(resultat.effectifs || {}).map(([id, e]) => [id, e.personnes])),
    heuresPreparation: heures(resultat.ateliers.filter(v => v.type === 'manuel' || v.type === 'robot')), heures: heures(resultat.ateliers),
    heuresSup: arrondi(somme(resultat.ateliers, v => v.heuresSupPersonnes) / 60, 2),
    attenteEquipes: arrondi(k.attenteTotale), attenteEntreServices: arrondi(somme(sejours, s => s.duree))
  };
}
/** Les mesures d'une unité sur son programme de trois jours : `{ date: mesures }`. */
const mesuresDeLaPeriode = periode => Object.fromEntries(periode.journees.map(j => [j.date, mesuresDuJour(j.resultat)]));

/** Les retards d'une journée, commande par commande, en minutes (null : pas finie). */
const retardsDe = resultat => Object.fromEntries(Object.values(resultat.parClasse).filter(c => !c.absente).map(c => [c.id, c.fin == null ? null : arrondi(c.retard)]));

module.exports = { UNITES, jouer, empreintes, empreinte, couperDansLaPage, changementsDeCompagnie, allersRetours, ordreDe, mesuresDuJour, mesuresDeLaPeriode, retardsDe,
  sauvegardeUneLigneParCommande, volsSansRetardDatesCsv };

if (require.main === module) (async () => {
  if (process.argv.includes('--empreintes')) { console.log(JSON.stringify(await empreintes(process.argv[3] ? path.resolve(process.argv[3]) : RACINE), null, 2)); return; }
  for (const cle of Object.keys(UNITES)) {
    const avant = (await jouer(cle, { sansEnchainer: true })).periode, apres = (await jouer(cle)).periode;
    console.log('\n== ' + UNITES[cle].nom + ' ==');
    const ma = mesuresDeLaPeriode(avant), mp = mesuresDeLaPeriode(apres);
    for (const d of Object.keys(ma)) {
      console.log(d);
      for (const m of Object.keys(ma[d])) console.log('  ' + m.padEnd(22) + JSON.stringify(ma[d][m]) + (JSON.stringify(ma[d][m]) === JSON.stringify(mp[d][m]) ? '  (inchangé)' : '  →  ' + JSON.stringify(mp[d][m])));
      const ra = retardsDe(avant.journees.find(j => j.date === d).resultat), rp = retardsDe(apres.journees.find(j => j.date === d).resultat);
      const change = Object.keys(ra).filter(id => ra[id] !== rp[id]);
      if (change.length) console.log('  retards qui changent  ' + change.map(id => id + ' ' + ra[id] + ' → ' + rp[id]).join(' ; '));
    }
  }
})();
