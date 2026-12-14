#!/usr/bin/env node
/* ==========================================================================
 *  LE RELEVÉ DES NOTIFICATIONS (évolution 46 a) — une notification fait moins de 12 mots
 *
 *      node outils/releve-notifications.cjs            # les appels de 12 mots ou plus
 *      node outils/releve-notifications.cjs --toutes   # tous les appels
 *
 *  Lecture statique des scripts que charge index.html (hors moteur/, qui ne notifie pas). Un appel qui mène à une
 *  notification : toast, notifier, notify, annoncer, dire, status et afterHistory d'un module, save de « Liens entre
 *  services », changer (son second argument), rendre(message) des équipes (aussi appelé d'ailleurs : `at.rendre`) et des
 *  temps par vol, et les gestes qui leur
 *  passent leur message (change, migrer, changerFlux, changerCategories, changerGroupe, geste, changerCalages,
 *  changerReglages). Son message est lu comme une expression : chaînes, gabarits, « + », « ?: », « || », « && ». Une
 *  partie calculée (un nom, un nombre, un appel) compte pour un mot et s'écrit « … » ; l'appel d'une fonction du même
 *  fichier qui écrit une phrase se lit à travers ce qu'elle rend, une constante en capitales et un nom déclaré peu avant à travers leur texte,
 *  un message fait d'un seul nom dans sa déclaration, plus haut, et dans ce qu'on lui affecte avant l'appel (`let alerte = ''`,
 *  puis `alerte = …` à plusieurs endroits). On garde la forme la plus longue de chaque appel. Une consigne (`{ consigne: true }`) n'est
 *  pas une notification : elle dit le geste en cours, pas ce qui vient de se passer.
 *  Les mots se comptent comme dans les tests de la charte (tests/charte-budget-browser.cjs), « … » compris.
 *  Le relevé du PROMPT 46a (60 appels de 12 mots ou plus) suivait la même méthode, sans « dire », « afterHistory », les
 *  gestes, les fonctions ni les constantes.
 * ==========================================================================*/
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const SEUIL = 12;
const MOT = /[\p{L}\p{N}…][\p{L}\p{N}'’\-.,:…]*/gu;
const nMots = t => (String(t).match(MOT) || []).length;
const OPERATEURS = ['===', '!==', '...', '=>', '&&', '||', '??', '==', '!=', '<=', '>=', '?.', '+=', '-=', '++', '--'];
const PRECEDE_REGEX = /^[(,=:[!&|?{};+\-*%<>~^]$|^(=>|&&|\|\||\?\?|===|!==|==|!=|<=|>=)$/;

/* ---- les lexèmes ------------------------------------------------------------------------------------------------- */

/** La fin d'une chaîne entre ' ou " qui commence en `i` ; son texte. */
function lireChaine(src, i) {
  const q = src[i];
  let j = i + 1, v = '';
  while (j < src.length && src[j] !== q) {
    if (src[j] === '\\') { v += src[j + 1] === 'n' ? ' ' : src[j + 1]; j += 2; } else v += src[j++];
  }
  return { fin: j + 1, v };
}

/** La fin de l'expression `${…}` qui commence en `k` (juste après « ${ »). */
function finExpression(src, k) {
  let prof = 1;
  while (k < src.length && prof) {
    if (src[k] === '`') { k = lireGabarit(src, k).fin; continue; }
    if (src[k] === '"' || src[k] === '\'') { k = lireChaine(src, k).fin; continue; }
    if (src[k] === '{') prof++; else if (src[k] === '}') prof--;
    k++;
  }
  return k;
}

/** Un gabarit qui commence en `i` : ses morceaux de texte ({ s }) et ses expressions ({ e }). */
function lireGabarit(src, i) {
  const parts = [];
  let j = i + 1, v = '';
  while (j < src.length && src[j] !== '`') {
    if (src[j] === '\\') { v += src[j + 1]; j += 2; continue; }
    if (src[j] === '$' && src[j + 1] === '{') {
      parts.push({ s: v }); v = '';
      const k = finExpression(src, j + 2);
      parts.push({ e: src.slice(j + 2, k - 1) }); j = k; continue;
    }
    v += src[j++];
  }
  parts.push({ s: v });
  return { fin: j + 1, parts };
}

/** La fin d'une expression régulière qui commence en `i`. */
function finRegex(src, i) {
  let j = i + 1, classe = false;
  while (j < src.length && (classe || src[j] !== '/')) {
    if (src[j] === '\\') j++; else if (src[j] === '[') classe = true; else if (src[j] === ']') classe = false;
    if (src[j] === '\n') break;
    j++;
  }
  j++;
  while (/[a-z]/.test(src[j] || '')) j++;
  return j;
}

/** Un « / » ouvre-t-il une expression régulière, après ce lexème ? */
const regexPossible = prec => !prec || (prec.k === 'p' && PRECEDE_REGEX.test(prec.v))
  || (prec.k === 'id' && /^(return|typeof|case|in|of)$/.test(prec.v));

/** Les lexèmes d'une source : chaînes (s), gabarits (t), expressions régulières (r), noms (id), nombres (n), ponctuation (p). */
function lexer(src) {
  const t = [], id = /[A-Za-z_$À-ɏ][\w$À-ɏ]*/y, num = /\d[\d_.eE]*/y;
  let i = 0, prec = null;
  const pousser = (z, fin) => { prec = z; t.push(z); i = fin; };
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (src.startsWith('//', i)) { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (src.startsWith('/*', i)) { i = src.indexOf('*/', i + 2) + 2; if (i < 2) break; continue; }
    if (c === '"' || c === '\'') { const r = lireChaine(src, i); pousser({ k: 's', v: r.v, pos: i }, r.fin); continue; }
    if (c === '`') { const r = lireGabarit(src, i); pousser({ k: 't', parts: r.parts, pos: i }, r.fin); continue; }
    if (c === '/' && regexPossible(prec)) { const f = finRegex(src, i); pousser({ k: 'r', v: src.slice(i, f), pos: i }, f); continue; }
    id.lastIndex = i; let m = id.exec(src);
    if (m) { pousser({ k: 'id', v: m[0], pos: i }, i + m[0].length); continue; }
    num.lastIndex = i; m = num.exec(src);
    if (m) { pousser({ k: 'n', v: m[0], pos: i }, i + m[0].length); continue; }
    const op = OPERATEURS.find(o => src.startsWith(o, i)) || c;
    pousser({ k: 'p', v: op, pos: i }, i + op.length);
  }
  return t;
}

/* ---- les fonctions d'un fichier : ce qu'elles rendent -------------------------------------------------------------- */

const ouvre = z => z && z.k === 'p' && (z.v === '(' || z.v === '[' || z.v === '{');
const ferme = z => z && z.k === 'p' && (z.v === ')' || z.v === ']' || z.v === '}');
const estP = (z, v) => z && z.k === 'p' && z.v === v;
const MOTS_CLES = /^(if|for|while|switch|catch|function|return|typeof|new|await|else|do)$/;

/** L'indice du lexème qui ferme celui, ouvrant, de l'indice `i`. */
function fermeture(toks, i) {
  let prof = 0;
  for (let j = i; j < toks.length; j++) {
    if (ouvre(toks[j])) prof++;
    else if (ferme(toks[j]) && --prof === 0) return j;
  }
  return toks.length - 1;
}

/** Une expression qui commence en `i` : ses lexèmes, jusqu'à « ; » ou « , » au premier niveau, ou la fin du bloc. */
function expressionDepuis(toks, i, fin = toks.length) {
  const l = [];
  let prof = 0;
  for (let m = i; m < fin; m++) {
    const z = toks[m];
    if (ouvre(z)) prof++;
    else if (ferme(z)) { if (!prof) break; prof--; }
    else if (!prof && (estP(z, ';') || estP(z, ','))) break;
    l.push(z);
  }
  return l;
}

/** Ce que rend le bloc `{ … }` de l'indice `i` : l'expression de chacun de ses « return ». */
function retoursDuBloc(toks, i) {
  const fin = fermeture(toks, i), l = [];
  for (let m = i + 1; m < fin; m++) if (toks[m].k === 'id' && toks[m].v === 'return') l.push(expressionDepuis(toks, m + 1, fin));
  return l;
}

/** Après « = » d'une déclaration : une fonction fléchée ? Ce qu'elle rend. */
function retoursDeFleche(toks, i) {
  let j = i;
  if (estP(toks[j], '(')) j = fermeture(toks, j) + 1; else if (toks[j] && toks[j].k === 'id') j++;
  if (!estP(toks[j], '=>')) return null;
  return estP(toks[j + 1], '{') ? retoursDuBloc(toks, j + 1) : [expressionDepuis(toks, j + 1)];
}

/** Les fonctions nommées d'un fichier (const f = … =>, function f(…) {…}, une méthode f(…) {…}) : nom → leurs retours. */
function fonctions(toks) {
  const f = new Map();
  for (let k = 0; k < toks.length - 1; k++) {
    const z = toks[k], avant = toks[k - 1];
    if (z.k !== 'id' || MOTS_CLES.test(z.v)) continue;
    if (estP(toks[k + 1], '=') && avant && ((avant.k === 'id' && /^(const|let|var)$/.test(avant.v)) || estP(avant, ','))) {
      const r = retoursDeFleche(toks, k + 2);
      if (r && !f.has(z.v)) f.set(z.v, r);
      continue;
    }
    if (!estP(toks[k + 1], '(')) continue;
    const apres = fermeture(toks, k + 1) + 1, declaree = avant && avant.k === 'id' && avant.v === 'function';
    const methode = avant && (estP(avant, '}') || estP(avant, ';') || estP(avant, '{') || estP(avant, ','));
    if ((declaree || methode) && estP(toks[apres], '{') && !f.has(z.v)) f.set(z.v, retoursDuBloc(toks, apres));
  }
  return f;
}

/* ---- une expression : ses formes possibles ---------------------------------------------------------------------- */

const MAX_FORMES = 48;
const garder = l => {
  const u = [...new Set(l)];
  return u.length <= MAX_FORMES ? u : u.sort((a, b) => nMots(b) - nMots(a)).slice(0, MAX_FORMES);
};
const produit = (a, b) => { const r = []; for (const x of a) for (const y of b) r.push(x + y); return garder(r); };

/** Les formes d'une expression (`toks`) ; `ctx` : les fonctions du fichier et la profondeur de lecture à travers elles. */
function formes(toks, ctx) {
  const L = { toks, i: 0, ctx };
  try { const r = ternaire(L); return r.length ? r : ['']; } catch { return ['…']; }
}
const est = (L, v) => estP(L.toks[L.i], v);
function ternaire(L) {
  const c = ou(L);
  if (!est(L, '?')) return c;
  L.i++;
  const a = ternaire(L);
  if (est(L, ':')) L.i++;
  return garder([...a, ...ternaire(L)]);
}
const BINAIRES = ['||', '&&', '??', '===', '!==', '==', '!=', '<', '>', '<=', '>=', '-', '*', '/', '%'];
function ou(L) {
  let a = somme(L);
  while (BINAIRES.some(o => est(L, o))) {
    const op = L.toks[L.i++].v, b = somme(L);
    a = op === '||' || op === '??' ? garder([...a, ...b]) : op === '&&' ? garder([...b, '']) : ['…'];
  }
  return a;
}
function somme(L) {
  let a = unaire(L);
  while (est(L, '+')) { L.i++; a = produit(a, unaire(L)); }
  return a;
}
/** Une parenthèse qui contient une fonction fléchée à son premier niveau (« (a, b) => … ») : une fonction, pas un texte. */
function flecheAuPremierNiveau(toks) {
  let prof = 0;
  for (const z of toks) { if (ouvre(z)) prof++; else if (ferme(z)) prof--; else if (!prof && estP(z, '=>')) return true; }
  return false;
}
function sauterBloc(L) { L.i = fermeture(L.toks, L.i - 1) + 1; }
function unaire(L) {
  while (est(L, '!') || est(L, '-') || est(L, '+') || (L.toks[L.i] && L.toks[L.i].k === 'id' && /^(typeof|await|new|void)$/.test(L.toks[L.i].v))) L.i++;
  const x = L.toks[L.i++];
  if (!x) return [''];
  const appel = appelLu(L, x) || constanteLue(L, x);
  if (appel) return appel;
  let r;
  if (x.k === 's') r = [x.v];
  else if (x.k === 't') r = x.parts.reduce((acc, p) => produit(acc, p.s !== undefined ? [p.s] : formes(lexer(p.e), L.ctx)), ['']);
  else if (estP(x, '(')) {
    const debut = L.i; sauterBloc(L);
    const dedans = L.toks.slice(debut, L.i - 1);
    r = flecheAuPremierNiveau(dedans) ? ['…'] : formes(dedans, L.ctx);
  } else if (estP(x, '[') || estP(x, '{')) { sauterBloc(L); r = ['…']; }
  else r = ['…'];
  // Les accès et les appels qui suivent : une valeur calculée.
  let calcule = !['s', 't'].includes(x.k) && !estP(x, '(');
  while (est(L, '.') || est(L, '?.') || est(L, '(') || est(L, '[')) {
    if (est(L, '(') || est(L, '[')) { L.i++; sauterBloc(L); } else L.i += 2;
    calcule = true;
  }
  return calcule ? ['…'] : r;
}

/** La portée d'un nom local : sa déclaration est cherchée jusqu'à tant de lexèmes plus haut (sa fonction, en pratique). */
const PORTEE_LOCALE = 600;

/** Un nom seul : une constante en capitales du fichier (« VOLS_GARDES »), ou un nom déclaré peu avant avec un texte
 *  (« const qui = n > 1 ? … : … ») ; le texte de sa déclaration. */
function constanteLue(L, x) {
  const c = L.ctx;
  if (!c || x.k !== 'id' || est(L, '.') || est(L, '?.') || est(L, '(') || est(L, '[')) return null;
  if (c.constantes && c.constantes.has(x.v)) return formes(c.constantes.get(x.v), { ...c, constantes: null });
  if (!c.toks || c.locale === false) return null;
  const k = c.toks.indexOf(x), d = k > 0 ? declaration(c.toks, k, x.v, PORTEE_LOCALE) : null;
  return d && d.some(y => y.k === 's' || y.k === 't') ? formes(d, { ...c, locale: false }) : null;
}

/** Les constantes en capitales d'un fichier, déclarées avec un texte (« const VOLS_GARDES = '…' ») : nom → l'expression. */
function constantes(toks) {
  const m = new Map();
  for (let k = 1; k < toks.length - 2; k++) {
    const z = toks[k], avant = toks[k - 1];
    if (z.k !== 'id' || !/^[A-Z][A-Z0-9_]+$/.test(z.v) || !estP(toks[k + 1], '=')) continue;
    if (!((avant.k === 'id' && avant.v === 'const') || estP(avant, ','))) continue;
    const e = expressionDepuis(toks, k + 2);
    if (e.some(y => y.k === 's' || y.k === 't') && !m.has(z.v)) m.set(z.v, e);
  }
  return m;
}

/** Une expression écrit-elle une phrase (un texte d'au moins deux mots) ? Sinon, la fonction qui la rend fait une valeur
 *  (une heure, « 3 commandes », « NORD · Économie ») : une valeur compte pour un mot. */
const ecritUnePhrase = toks => toks.some(z => (z.k === 's' && nMots(z.v) >= 2) || (z.k === 't' && z.parts.some(p => p.s !== undefined && nMots(p.s) >= 2)));

/** `f(…)` ou `this.f(…)`, où f est une fonction du fichier : ce qu'elle rend (sans aller plus loin que deux niveaux). */
function appelLu(L, x) {
  const t = L.toks, c = L.ctx;
  if (!c || !c.fonctions || c.profondeur >= 2 || x.k !== 'id') return null;
  let j = L.i, nom = x.v;
  if (x.v === 'this' && estP(t[j], '.') && t[j + 1] && t[j + 1].k === 'id') { nom = t[j + 1].v; j += 2; }
  if (!estP(t[j], '(') || !c.fonctions.has(nom)) return null;
  const retours = c.fonctions.get(nom);
  if (!retours.length || !retours.some(ecritUnePhrase)) return null;
  L.i = fermeture(t, j) + 1;
  if (est(L, '.') || est(L, '[')) { while (est(L, '.') || est(L, '?.') || est(L, '(') || est(L, '[')) { if (est(L, '(') || est(L, '[')) { L.i++; sauterBloc(L); } else L.i += 2; } return ['…']; }
  const sous = { ...c, profondeur: (c.profondeur || 0) + 1 };
  return garder(retours.flatMap(r => formes(r, sous)));
}

/* ---- les appels qui notifient ------------------------------------------------------------------------------------ */

const PUITS = [
  { nom: 'toast', arg: 0 }, { nom: 'notifier', arg: 0 }, { nom: 'notify', arg: 0 }, { nom: 'annoncer', arg: 0 },
  { nom: 'dire', arg: 0, recepteur: /^this$/ }, { nom: 'status', arg: 0, recepteur: /^this$/ },
  { nom: 'afterHistory', arg: 0, recepteur: /^this$/ }, { nom: 'save', arg: 0, fichiers: /flow-center/, recepteur: /^this$/ },
  { nom: 'changer', arg: 1 }, { nom: 'rendre', arg: 0, fichiers: /^(mots\/)?(ateliers|reglages)\.js$/ },
  // Le « rendre » des équipes appelé d'ailleurs (`at.rendre(…)`, `this.at.rendre(…)` : sim.js, « Services et équipes »).
  { nom: 'rendre', arg: 0, recepteur: /^at$/ },
  // Les gestes qui passent leur message à l'un des appels ci-dessus.
  { nom: 'change', arg: 1, fichiers: /(plan-editor|flow-center)\.js$/, recepteur: /^this$/ }, { nom: 'migrer', arg: 1 },
  { nom: 'changerFlux', arg: 1 }, { nom: 'changerCategories', arg: 2 }, { nom: 'changerGroupe', arg: 0 },
  { nom: 'geste', arg: 0, fichiers: /^calage-page\.js$/ }, { nom: 'changerCalages', arg: 0 }, { nom: 'changerReglages', arg: 0 }];

/** Les arguments de l'appel dont la parenthèse ouvrante est en `i`, au premier niveau. */
function argumentsDe(toks, i) {
  const l = [[]], fin = fermeture(toks, i);
  let prof = 0;
  for (let j = i + 1; j < fin; j++) {
    const z = toks[j];
    if (ouvre(z)) prof++; else if (ferme(z)) prof--;
    if (!prof && estP(z, ',')) { l.push([]); continue; }
    l[l.length - 1].push(z);
  }
  return { args: l, fin };
}

/** Le texte écrit dans la déclaration du nom `nom`, plus haut que `k` (« const message = … ; »). */
function declaration(toks, k, nom, portee = 4000) {
  for (let j = k - 1; j > 1 && k - j < portee; j--) {
    if (!(toks[j].k === 'id' && toks[j].v === nom && estP(toks[j + 1], '='))) continue;
    const avant = toks[j - 1];
    if ((avant.k === 'id' && /^(const|let|var)$/.test(avant.v)) || estP(avant, ',')) return expressionDepuis(toks, j + 2);
  }
  return null;
}

/** Les textes que prend le nom `nom` avant `k` : celui de sa déclaration (« let alerte = '' ; »), et ceux qu'on lui
 *  affecte ensuite (« alerte = … ; »), où que ce soit entre les deux. Rien s'il n'est pas déclaré dans la portée. */
function valeursDe(toks, k, nom, portee = 4000) {
  const l = [];
  for (let j = k - 1; j > 1 && k - j < portee; j--) {
    if (!(toks[j].k === 'id' && toks[j].v === nom && estP(toks[j + 1], '='))) continue;
    const avant = toks[j - 1];
    if (avant && (estP(avant, '.') || estP(avant, '?.'))) continue;
    l.push(expressionDepuis(toks, j + 2));
    if ((avant.k === 'id' && /^(const|let|var)$/.test(avant.v)) || estP(avant, ',')) return l;
  }
  return [];
}

/** Un appel `toks[k](…)` est-il une notification ? Son puits, ou rien. */
function puitsDe(toks, k, fichier) {
  const z = toks[k];
  if (z.k !== 'id' || !estP(toks[k + 1], '(')) return null;
  const avant = toks[k - 1], rec = avant && (estP(avant, '.') || estP(avant, '?.')) ? toks[k - 2] : null;
  if (avant && avant.k === 'id' && /^(function|async)$/.test(avant.v)) return null;
  // Une définition de méthode (« nom(a, b) { ») n'est pas un appel.
  if (!rec && estP(toks[fermeture(toks, k + 1) + 1], '{')) return null;
  const p = PUITS.find(x => x.nom === z.v && !(x.fichiers && !x.fichiers.test(fichier)) && !(x.recepteur && !(rec && x.recepteur.test(rec.v))));
  return p ? { p, rec } : null;
}

const consigne = arg => arg && arg.some((z, i) => z.k === 'id' && z.v === 'consigne' && estP(arg[i + 1], ':') && arg[i + 2] && arg[i + 2].v === 'true');
const ligneDe = (src, pos) => src.slice(0, pos).split('\n').length;

/** Les notifications d'un fichier : { ou, appel, texte (la forme la plus longue), mots }. */
function releverFichier(racine, fichier) {
  const src = fs.readFileSync(path.join(racine, fichier), 'utf8'), toks = lexer(src), lignes = [];
  const ctx = { fonctions: fonctions(toks), constantes: constantes(toks), profondeur: 0, toks };
  for (let k = 0; k < toks.length - 1; k++) {
    const trouve = puitsDe(toks, k, fichier);
    if (!trouve) continue;
    const { args } = argumentsDe(toks, k + 1);
    if (consigne(args[trouve.p.arg + 1])) continue;
    const arg = args[trouve.p.arg] || [];
    // Un nom seul : le texte de sa déclaration, et ceux qu'on lui affecte avant l'appel.
    const valeurs = arg.length === 1 && arg[0].k === 'id' ? valeursDe(toks, k, arg[0].v) : [];
    const exprs = (valeurs.length ? valeurs : [arg]).filter(e => e.length);
    if (!exprs.length) continue;
    const f = exprs.flatMap(e => formes(e, ctx)).map(x => x.replace(/\s+/g, ' ').trim()).filter(x => x && x !== '…');
    if (!f.length) continue;
    const longue = f.sort((x, y) => nMots(y) - nMots(x))[0];
    lignes.push({ ou: fichier + ':' + ligneDe(src, toks[k].pos), appel: (trouve.rec ? trouve.rec.v + '.' : '') + toks[k].v, texte: longue, mots: nMots(longue) });
  }
  return lignes;
}

/** Les scripts que charge index.html, dans l'ordre (hors moteur/, sans le « ?v=… » de leur empreinte). */
function scriptsDeLaPage(racine) {
  const html = fs.readFileSync(path.join(racine, 'index.html'), 'utf8');
  return [...html.matchAll(/<script\s+src="([^"?]+)(?:\?[^"]*)?"/g)].map(m => m[1]).filter(f => f.endsWith('.js') && !f.startsWith('moteur/'));
}

/** Le relevé : toutes les notifications des scripts de la page. */
const releve = (racine, fichiers = scriptsDeLaPage(racine)) => fichiers.flatMap(f => releverFichier(racine, f));

function principal(argv) {
  const racine = path.resolve(__dirname, '..'), toutes = argv.includes('--toutes');
  const l = releve(racine), garde = l.filter(x => toutes || x.mots >= SEUIL);
  console.log('| Où | Appel | Notification (forme la plus longue ; « … » : une valeur) | Mots |');
  console.log('|---|---|---|---|');
  for (const x of garde) console.log(`| ${x.ou} | ${x.appel} | ${x.texte.replace(/\|/g, '\\|')} | ${x.mots} |`);
  console.error(`${garde.length} appels sur ${l.length} (seuil ${SEUIL})`);
}

module.exports = { SEUIL, nMots, lexer, formes, fonctions, constantes, releverFichier, scriptsDeLaPage, releve };
if (require.main === module) principal(process.argv.slice(2));
