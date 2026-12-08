/* PROMPT 45c (a) — comment la mesure du budget (règle 8, `mesurer` de tests/charte-budget-browser.cjs) reconnaît une
 * liste, une rangée de tableau et les étapes d'un schéma, sur des écrans fabriqués à 1 366 × 768, sans l'outil.
 *
 * Une liste est une liste plate au sens de la règle 11 : un seul cadre, des rangées séparées par un trait. Ses mots ne
 * comptent pas, ses phrases longues ne sont pas des phrases d'explication, ses boutons sont les gestes d'une rangée. Le
 * test vérifie que la mesure la reconnaît sous ses deux formes (un cadre qui tient des rangées séparées par un trait ;
 * des rangées qui dessinent le cadre ensemble), seule ou d'une rangée, et qu'elle ne prend pour une liste ni une barre de
 * boutons (côte à côte, qui passe à la ligne, déclarée `role=toolbar`), ni des cartes, ni des rangées sans trait ou sans
 * cadre, ni des sections à titre, ni des blocs de genres différents, ni une rangée plus haute que le tiers de la
 * fenêtre. Les boutons d'une rangée de tableau (une rangée du corps) et les étapes d'un schéma ne comptent pas ; ceux de
 * l'en-tête d'un tableau et la barre d'un schéma comptent. Aucune donnée. */
const assert = require('node:assert/strict'), path = require('node:path');
const { mesurer } = require('./charte-budget-browser.cjs');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');

/** Une phrase de seize mots : une phrase d'explication, si elle est hors d'une liste et d'un tableau. */
const P = 'Une phrase longue qui explique ce que fait la rangée et pourquoi on la regarde ici.';
const B = t => '<button type="button">' + t + '</button>';
const STYLE = `<style>
  body{margin:0;font:14px/1.4 sans-serif;color:#222;background:#fff}
  #z{width:900px;padding:16px}
  .cadre{border:1px solid #888}
  .plate{list-style:none;margin:0;padding:0}
  .plate>li{padding:8px 10px}
  .plate>li+li{border-top:1px solid #888}
  .rangs{display:flex;flex-direction:column;gap:4px}
  .rangs>.r{display:block;width:100%;margin-top:-4px;padding:8px;text-align:left;border:1px solid #888;background:#fff;font:inherit}
  .rangs>.r:first-child{margin-top:0}
  .rangs>.r:has(+ .r){border-bottom-color:transparent}
  button{font:inherit}
</style>`;

/** Chaque cas : son écran (dans `#z`), et ce que la mesure doit en dire. */
const CAS = [
  ['une liste plate : un cadre, trois rangées séparées par un trait, chacune une phrase longue et deux boutons',
    `<ul class="plate cadre">${[1, 2, 3].map(i => `<li>${P} ${B('Ouvrir ' + i)} ${B('Retirer ' + i)}</li>`).join('')}</ul>`,
    { listes: 1, mots: 0, phrases: 0, boutons: 0, liste: 6 }],
  ['des rangées qui dessinent le cadre ensemble (chaque rangée un bouton, comme les listes de gauche)',
    `<div class="rangs">${[1, 2, 3, 4].map(i => `<button type="button" class="r">Rangée ${i}</button>`).join('')}</div>`,
    { listes: 1, mots: 0, boutons: 0, liste: 4 }],
  ['une liste d’une seule rangée : l’unique li d’un ul, dans un cadre, avec du texte hors de ses boutons',
    `<ul class="plate cadre"><li>${P} ${B('Régler')}</li></ul>`,
    { listes: 1, mots: 0, phrases: 0, boutons: 0, liste: 1 }],
  ['un texte hors de la liste compte, la liste non',
    `<p>${P}</p><ul class="plate cadre">${[1, 2].map(i => `<li>${P} ${B('Ouvrir ' + i)}</li>`).join('')}</ul>`,
    { listes: 1, mots: 16, phrases: 1, boutons: 0, liste: 2 }],
  // Une barre de boutons n'est jamais une liste.
  ['une barre de boutons côte à côte, dans un cadre, séparés par un trait vertical',
    `<div class="cadre" style="display:flex">${[1, 2, 3, 4, 5].map(i => `<button type="button" style="border:0;border-left:1px solid #888;padding:8px">Geste ${i}</button>`).join('')}</div>`,
    { listes: 0, boutons: 5 }],
  ['une barre qui passe à la ligne, ses boutons soulignés d’un trait, dans un cadre',
    `<div class="cadre" style="display:flex;flex-wrap:wrap;width:300px">${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<button type="button" style="border:0;border-bottom:1px solid #888;padding:8px">Geste ${i}</button>`).join('')}</div>`,
    { listes: 0, boutons: 8 }],
  ['une barre déclarée (role=toolbar), même posée en colonne, bord à bord, avec un trait',
    `<div class="cadre" role="toolbar">${[1, 2, 3, 4].map(i => `<button type="button" style="display:block;width:100%;margin:0;border:0;border-bottom:1px solid #888;padding:8px">Geste ${i}</button>`).join('')}</div>`,
    { listes: 0, boutons: 4 }],
  ['un ul d’une seule rangée qui ne porte que des boutons côte à côte',
    `<ul class="plate cadre"><li>${B('Un')} ${B('Deux')} ${B('Trois')}</li></ul>`,
    { listes: 0, boutons: 3 }],
  ['des boutons du même genre l’un sous l’autre, séparés par un espace (ils ne se touchent pas)',
    `<div class="cadre" style="display:flex;flex-direction:column;gap:6px">${[1, 2, 3].map(i => `<button type="button" class="g" style="border:1px solid #888;padding:8px">Geste ${i}</button>`).join('')}</div>`,
    { listes: 0, boutons: 3 }],
  // Ni des cartes, ni des rangées sans trait ou sans cadre, ni des sections.
  ['des cartes : chaque rangée son cadre, séparées par un espace',
    `<ul class="plate">${[1, 2, 3].map(i => `<li class="cadre" style="margin:8px 0">${P} ${B('Ouvrir ' + i)}</li>`).join('')}</ul>`,
    { listes: 0, phrases: 3, boutons: 3 }],
  ['des rangées dans un cadre, sans trait entre elles',
    `<ul class="cadre" style="list-style:none;margin:0;padding:0">${[1, 2, 3].map(i => `<li style="padding:8px">${P}</li>`).join('')}</ul>`,
    { listes: 0, phrases: 3 }],
  ['des rangées séparées par un trait, sans cadre',
    `<ul class="plate">${[1, 2, 3].map(i => `<li>${P}</li>`).join('')}</ul>`,
    { listes: 0, phrases: 3 }],
  ['des sections à titre, dans un cadre, séparées par un trait',
    `<div class="cadre">${[1, 2].map(i => `<section style="padding:8px;${i > 1 ? 'border-top:1px solid #888' : ''}"><h3 style="margin:0">Section ${i}</h3><p style="margin:0">${P}</p></section>`).join('')}</div>`,
    { listes: 0, phrases: 2 }],
  ['des blocs de genres différents, dans un cadre, séparés par un trait',
    `<div class="cadre"><p class="tete" style="margin:0;padding:8px">${P}</p><div class="champs" style="padding:8px;border-top:1px solid #888">${P}</div></div>`,
    { listes: 0, phrases: 2 }],
  ['des rangées plus hautes que le tiers de la fenêtre',
    `<ul class="plate cadre">${[1, 2].map(i => `<li style="height:300px">${P}</li>`).join('')}</ul>`,
    { listes: 0, phrases: 2 }],
  ['une section à déplier, son titre et son corps séparés par un trait',
    `<details class="cadre" open><summary class="x" style="padding:8px">Plus</summary><div class="x" style="padding:8px;border-top:1px solid #888">${P}</div></details>`,
    { listes: 0, phrases: 1, deplier: 1, boutons: 1 }],
  // Un tableau, un schéma.
  ['un tableau : le bouton de l’en-tête compte, ceux des rangées du corps non ; ses mots ne comptent pas',
    `<table><thead><tr><th>Nom ${B('Trier')}</th><th>Geste</th></tr></thead><tbody>${[1, 2, 3].map(i => `<tr><td>${P}</td><td>${B('Ouvrir ' + i)}</td></tr>`).join('')}</tbody></table>`,
    { listes: 0, mots: 0, phrases: 0, boutons: 1, tableau: 3, colonnes: 2 }],
  ['un schéma : ses étapes ne comptent pas, sa barre compte',
    `<div>${B('Tout voir')} ${B('Réorganiser')}</div><svg width="400" height="120">${[0, 1, 2].map(i => `<g role="button" tabindex="0" aria-label="Étape ${i + 1}"><rect x="${10 + i * 130}" y="20" width="110" height="60" fill="#eee" stroke="#888"/><text x="${20 + i * 130}" y="55">Étape ${i + 1}</text></g>`).join('')}</svg>`,
    { listes: 0, boutons: 2, schema: 3 }]
];

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const erreurs = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', e => erreurs.push(e.message));
    for (const [nom, html, attendu] of CAS) {
      await page.setContent('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">' + STYLE + '</head><body><div id="z">' + html + '</div></body></html>');
      const r = await page.evaluate(mesurer, '#z');
      assert.ok(r, nom + ' : la zone se mesure');
      const lu = { listes: r.detail.listes.length, ...r.mesures, ...r.detail.gestes };
      const vu = Object.fromEntries(Object.keys(attendu).map(k => [k, lu[k]]));
      assert.deepEqual(vu, attendu, nom + ' — ' + JSON.stringify({ listes: r.detail.listes, boutons: r.detail.boutons, longues: r.detail.longues }));
    }
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    console.log('charte-mesure-listes-browser : ok — ' + CAS.length + ' écrans fabriqués : la mesure reconnaît une liste plate (un seul cadre, des rangées séparées par un trait) et ne prend pour une liste ni une barre de boutons, ni des cartes, ni des sections ; les gestes d’une rangée de tableau et les étapes d’un schéma ne comptent pas.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
