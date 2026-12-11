/* PROMPT 52 (évolution 40, f 1) — toute couleur de la vue en relief vient d'un jeton `--dv-…` de direct.css, fait des
 * jetons du visuel (`--ds-…`), dans les deux thèmes ; aucune couleur en dur dans les scripts `direct-*.js`.
 *  - chaque nom de couleur que les scripts demandent à la palette (`pal.c`, `pal.ton`, `pal.boite`, `pal.voile`,
 *    `pal.melange`), en toutes lettres ou par les tables de la scène (tons des sols, des états, des teintes, des bulles,
 *    des objets du décor, des chariots), est un jeton de la palette (`JETONS`, direct-dessin.js) — un nom inconnu
 *    prendrait un gris écrit en dur ;
 *  - chaque jeton de la palette est déclaré dans direct.css, et chaque déclaration `--dv-…` (thème clair et thème sombre)
 *    n'est faite que de jetons (`var(--ds-…)`, `var(--dv-…)`, et depuis la RETOUCHE 52.2 les couleurs des compagnies
 *    `var(--pa-…)`), de `color-mix(in srgb, …)` et de `transparent` ; chaque jeton `--ds-…` ou `--pa-…` qu'elle lit est
 *    déclaré dans les deux thèmes du visuel ; un jeton de relief (`RELIEF`, direct-dessin.js : la part des ombres d'une
 *    boîte que prennent les faces du chariot d'inox, RETOUCHE 52.3 c) n'est pas une couleur : un nombre de 0 à 1, déclaré
 *    dans les deux thèmes ;
 *  - aucun code hexadécimal ni fonction de couleur à valeurs dans `direct-*.js` (la règle 12 tient déjà par
 *    tests/charte-couleurs.test.cjs pour tous les scripts ; ce test le redit pour la vue en relief). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const G = require('../direct-dessin.js'), D = require('../direct-scene.js'), V = require('../direct-vue.js');
const { scenes } = require('./direct-temoin.cjs');

const RACINE = path.join(__dirname, '..');
const lire = f => fs.readFileSync(path.join(RACINE, f), 'utf8');
const SCRIPTS = fs.readdirSync(RACINE).filter(f => /^direct-.*\.js$/.test(f)).sort();
const sansCommentaires = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/([;{}(,])\s*\/\/[^\n'"`]*$/gm, '$1');
const JETONS = new Set(G.JETONS);
/** Les jetons de relief : des nombres, pas des couleurs (RETOUCHE 52.3 c). */
const RELIEFS = new Set(Object.values(G.RELIEF).map(j => '--dv-' + j));

/** Les déclarations `--dv-…` d'un bloc de direct.css, par son sélecteur. */
function bloc(css, selecteur) {
  const i = css.indexOf(selecteur + '{'); assert.ok(i >= 0, 'le bloc ' + selecteur);
  const corps = css.slice(i + selecteur.length + 1, css.indexOf('}', i));
  return new Map([...corps.matchAll(/(--dv-[\w-]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
}
const CSS = lire('direct.css').replace(/\/\*[\s\S]*?\*\//g, '');
const CLAIR = bloc(CSS, '.direct,.direct-legende'), SOMBRE = bloc(CSS, ':root[data-theme="sombre"] .direct,:root[data-theme="sombre"] .direct-legende');

test('jetons : chaque nom de couleur demandé à la palette est un jeton', () => {
  const noms = new Set();
  for (const f of SCRIPTS) for (const m of sansCommentaires(lire(f)).matchAll(/pal\.(?:c|ton|boite|voile|melange)\(([^)]*)\)/g)) for (const s of m[1].matchAll(/'([^']+)'/g)) noms.add(s[1]);
  // Les tables de la scène : les tons des sols, des états, des bulles, des teintes, des marques des chariots.
  for (const t of Object.values(V.TON_SOL)) noms.add(t);
  for (const t of Object.values(D.TON_ETAT)) noms.add(t);
  for (const t of Object.values(D.TON_BULLE)) noms.add(t);
  for (const [t] of Object.values(V.TEINTE)) noms.add(t);
  for (const t of Object.keys(V.MARQUES)) noms.add(t);
  // Les tons des objets du décor et de ce qui circule, sur les deux unités fictives.
  for (const u of Object.values(scenes(RACINE))) {
    const d = D.decor(u.site, u.ilots, u.aire);
    for (const o of d.objets) noms.add(o.ton);
    for (const s of d.sols) assert.ok(V.TON_SOL[s.ton], 'le sol « ' + s.ton + ' » a son ton');
    for (const t of [255, 365, 600]) for (const c of D.circulation({ site: u.site, ilots: u.ilots, aire: u.aire, places: u.places, tranche: 50 }, u.journee, t).chariots) noms.add(c.ton);
  }
  noms.add('mur'); noms.add('chariot');
  const inconnus = [...noms].filter(n => !JETONS.has(n));
  assert.deepEqual(inconnus, [], 'des noms hors de la palette : ' + inconnus.join(', '));
  assert.ok(noms.size >= 30, 'les noms relevés (' + noms.size + ')');
});

test('jetons : chaque jeton est déclaré dans direct.css, fait des jetons du visuel, dans les deux thèmes', () => {
  for (const n of JETONS) assert.ok(CLAIR.has('--dv-' + n), '--dv-' + n + ' est déclaré');
  const visuel = lire('visuel.css') + lire('ds.css');
  const declare = (jeton, sombre) => {
    const re = new RegExp((sombre ? ':root\\[data-theme="sombre"\\]' : ':root') + '\\{[^}]*' + jeton + '\\s*:');
    return re.test(visuel);
  };
  for (const j of RELIEFS) assert.ok(CLAIR.has(j) && SOMBRE.has(j), j + ' est déclaré dans les deux thèmes');
  for (const [theme, decl] of [['clair', CLAIR], ['sombre', SOMBRE]]) for (const [nom, valeur] of decl) {
    const V2 = theme + ', ' + nom + ' : ' + valeur;
    if (RELIEFS.has(nom)) { assert.match(valeur, /^(?:0(?:\.\d+)?|1(?:\.0+)?)$/, V2 + ' : un nombre de 0 à 1'); continue; }
    assert.doesNotMatch(valeur, /#[0-9a-fA-F]{3,8}\b|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|\b(?:white|black|red|green|blue|gray|grey)\b/, V2 + ' : aucune couleur en dur');
    const reste = valeur.replace(/var\(--(?:ds|dv|pa)-[\w-]+\)/g, '').replace(/color-mix\(in srgb\s*,/g, '').replace(/transparent|\d+(?:\.\d+)?%|[\s,()]/g, '');
    assert.equal(reste, '', V2 + ' : rien que des jetons, color-mix et transparent');
    for (const m of valeur.matchAll(/var\((--(?:ds|pa)-[\w-]+)\)/g)) assert.ok(declare(m[1], false) && declare(m[1], true), V2 + ' : ' + m[1] + ' est un jeton du visuel, dans les deux thèmes');
    for (const m of valeur.matchAll(/var\((--dv-[\w-]+)\)/g)) assert.ok(CLAIR.has(m[1]), V2 + ' : ' + m[1] + ' est déclaré');
  }
  for (const nom of SOMBRE.keys()) assert.ok(CLAIR.has(nom), nom + ' : le thème sombre ne change qu’un jeton déclaré');
});

test('jetons : aucune couleur en dur dans les scripts de la vue en relief', () => {
  for (const f of SCRIPTS) {
    const t = sansCommentaires(lire(f));
    assert.deepEqual(t.match(/(?<![\w&$-])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g) || [], [], f + ' : aucun code hexadécimal');
    assert.deepEqual(t.match(/(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*-?[\d.]/g) || [], [], f + ' : aucune fonction de couleur à valeurs');
  }
  assert.ok(SCRIPTS.includes('direct-dessin.js') && SCRIPTS.includes('direct-vue.js') && SCRIPTS.includes('direct-scene.js'));
});
