/* Évolution 29 (c), PROMPT 43 — le Planning tient la charte, sans rien à déplier ; rien ne se perd.
 *
 * Sur l'unité fictive et sur la grande unité fictive (49 équipes, 10 compagnies, 37 commandes), un programme daté de trois
 * jours, à 1 366 × 768 :
 *   1. la page tient le budget de la règle 8 (la mesure de tests/charte-budget-browser.cjs), sans dette : aucune section à
 *      déplier, « Tout déplier » et « Tout replier » partis ; en haut, le titre, la phrase « Qui travaille, quand, sur
 *      quoi », le choix du jour ; la légende tient en une ligne : les classes, l'attente, les heures sup à l'écran ;
 *   2. les services dans l'ordre de l'amont vers l'aval, leurs équipes dessous, toutes là ; la fenêtre ne défile pas ; sur
 *      la grande unité, la grille défile dans son cadre et la dernière équipe s'y atteint, à la molette et au clavier ;
 *   3. le panneau d'une barre, à côté du cadre, montre ce que la page montrait à la base (tests/lire-base.attendu.json) :
 *      l'infobulle de la barre, la bande d'avant le premier lot, le résumé du service ; l'équipe et la commande, « De … à
 *      …, n personnes », ses attentes, les heures sup de l'équipe ; il s'ouvre au clavier, Échap le ferme ;
 *   4. « Tableau des équipes » ouvre, à côté, le tableau de la charge de la base, valeur pour valeur, en sept colonnes ;
 *      « ? » ouvre la lecture de la page et tous les signes de la légende de la base ;
 *   5. « Ouvrir l'équipe » mène à sa fiche.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const BASE = L.BASE.planning;
const PHRASE = 'Qui travaille, quand, sur quoi';
const attendre = (page, ms = 250) => page.waitForTimeout(ms);

/** Le haut de la page : le titre, la phrase, le choix du jour, dans cet ordre ; les onglets des jours. */
const HAUT = () => {
  const vu = e => !!e && e.checkVisibility() && e.getBoundingClientRect().height > 0, top = e => e.getBoundingClientRect().top;
  const titre = document.getElementById('tete-titre'), phrase = document.getElementById('view-intro'), jour = document.getElementById('periode-jour') || document.querySelector('#periode-bandeau select');
  return { titre: titre.textContent.trim(), phrase: phrase.textContent.trim(), ordre: vu(titre) && vu(phrase) && vu(jour) && top(titre) < top(phrase) && top(phrase) < top(jour),
    onglets: [...document.querySelectorAll('#at-planning [data-pg-jour]')].filter(vu).length };
};
/** La légende : ses entrées, sur une ligne. */
const LEGENDE = () => {
  const p = document.querySelector('#at-planning .pg-legende'), r = p.getBoundingClientRect(), e = [...p.children];
  return { classes: e.filter(x => x.matches('.pa-classe')).map(x => x.dataset.cab), signes: e.filter(x => x.matches('.pg-cle')).map(x => x.dataset.signe),
    uneLigne: r.height <= 26 && Math.max(...e.map(x => x.getBoundingClientRect().top)) < Math.min(...e.map(x => x.getBoundingClientRect().bottom)),
    traits: [...new Set([...document.querySelectorAll('#at-planning .pg-cadre .pg-cl')].map(x => x.dataset.cab))].sort() };
};
/** La grille : les services dans leur ordre, leurs équipes ; ce qui se déplierait. */
const GRILLE = () => {
  const box = document.getElementById('at-planning');
  return { services: [...box.querySelectorAll('.pg-groupe')].map(g => ({ service: g.dataset.service, equipes: [...g.querySelectorAll('.pg-ligne')].map(l => l.dataset.equipe),
    cachees: [...g.querySelectorAll('.pg-ligne')].filter(l => !l.checkVisibility()).length })),
    plis: box.querySelectorAll('details,[aria-expanded],[data-pg-tout],.pg-replier,.pg-legende-bouton').length,
    fenetre: document.documentElement.scrollHeight > innerHeight + 1 || scrollY > 0,
    espace: (() => { const w = document.getElementById('workspace'); return w.scrollHeight > w.clientHeight + 1; })() };
};
/** Le panneau : ouvert, à côté du cadre ; son titre, ses blocs. */
const PANNEAU = () => {
  const a = document.getElementById('pg-panneau'), c = document.querySelector('#at-planning .pg-cadre'), n = s => String(s || '').replace(/\s+/g, ' ').trim();
  const bloc = t => { const s = [...a.querySelectorAll('.pg-p-bloc')].find(b => n(b.querySelector('h4').textContent) === t); return s ? [...s.querySelectorAll('li,.pg-p-texte')].map(x => x.textContent) : null; };
  const ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect();
  return { ouvert: !a.hidden && ra.width > 250, genre: a.dataset.genre, aCote: ra.left >= rc.right - 1 && rc.width > 300, titre: n((a.querySelector('.pg-p-titre') || {}).textContent),
    sous: n((a.querySelector('.pg-p-sous') || {}).textContent), commande: n((a.querySelector('.pg-p-commande') || {}).textContent), quand: n((a.querySelector('.pg-p-quand') || {}).textContent),
    attentes: bloc('Ses attentes'), sup: bloc('Ses heures supplémentaires'), barre: bloc('Ce que dit la barre'),
    service: (() => { const s = [...a.querySelectorAll('.pg-p-bloc')].find(b => / ce jour$/.test(n(b.querySelector('h4').textContent))); return s ? s.querySelector('.pg-p-texte').textContent : null; })(),
    equipe: (a.querySelector('[data-pg-equipe]') || {}).textContent || null };
};

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  const bilan = [];
  try {
    for (const unite of ['fictive', 'grande']) {
      const U = unite + ' : ', B = BASE[unite];
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
      // La référence (tests/lire-base.attendu.json) date d'avant la règle d'enchaînement (évolution 31, qui joue par
      // défaut) : la page la joue coupée.
      await require('./enchainement-fictif.cjs').couperDansLaPage(ctx);
      const page = await ctx.newPage(), erreurs = [];
      page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
      const site = await L.charger(page, nav, URL_V1, unite, 'j-chiffres');
      try {
        await nav.aller(page, 'at-planning'); await page.waitForSelector('#at-planning .pg-cadre .pg-lot'); await attendre(page, 500);

        /* ---- 1. le budget, le haut de la page, la légende ---- */
        const m = await L.mesurer(page, 'at-planning');
        assert.deepEqual(m.ecart, {}, L.dire(U + 'at-planning', m));
        assert.equal(m.mesures.deplier, 0, U + 'aucune section à déplier');
        assert.ok(!m.detail.boutons.some(b => /^Tout (déplier|replier)$|^Légende$/.test(b)), U + '« Tout déplier », « Tout replier » et « Légende » sont partis : ' + m.detail.boutons);
        const haut = await page.evaluate(HAUT);
        assert.deepEqual(haut, { titre: 'Planning des équipes', phrase: PHRASE, ordre: true, onglets: B.jours.length }, U + 'en haut : le titre, une phrase, le choix du jour');
        const leg = await page.evaluate(LEGENDE);
        assert.ok(leg.uneLigne, U + 'la légende tient en une ligne : ' + JSON.stringify(leg));
        assert.deepEqual([...leg.classes].sort(), leg.traits, U + 'la légende : les classes des barres à l’écran');
        assert.ok(leg.classes.length >= 3 && leg.signes.includes('attente') && leg.signes.every(s => ['attente', 'avant', 'sup'].includes(s)), U + 'la légende : les classes, l’attente, les heures sup : ' + JSON.stringify(leg));
        bilan.push(U + 'budget tenu (' + JSON.stringify(m.mesures) + '), la légende sur une ligne (' + leg.classes.length + ' classes, ' + leg.signes.join(', ') + ')');

        /* ---- 2. la grille : tout est là, la fenêtre ne défile pas ---- */
        const g = await page.evaluate(GRILLE);
        assert.deepEqual(g.services.map(s => s.service), B.services.map(s => s.service), U + 'les services dans l’ordre de la base, de l’amont vers l’aval, et « Sans lot ce jour » à la fin');
        for (const s of B.services) assert.deepEqual(g.services.find(x => x.service === s.service).equipes, s.lignes.map(l => l.equipe), U + s.service + ' : ses équipes dessous');
        assert.ok(g.services.every(s => s.cachees === 0) && g.plis === 0, U + 'toutes les équipes sont visibles, rien ne se déplie : ' + JSON.stringify(g));
        assert.ok(!g.fenetre && !g.espace, U + 'la fenêtre ne défile pas (règle 10)');
        if (unite === 'grande') {
          // La dernière équipe, à la molette : le cadre défile, la fenêtre non.
          const cadre = page.locator('#at-planning .pg-cadre'), b = await cadre.boundingBox();
          const derniere = () => page.evaluate(() => {
            const c = document.querySelector('#at-planning .pg-cadre'), l = [...c.querySelectorAll('.pg-ligne')].pop(), rc = c.getBoundingClientRect(), rl = l.getBoundingClientRect();
            return { vue: rl.top >= rc.top + 40 - 1 && rl.bottom <= rc.top + c.clientHeight + 1, haut: c.scrollTop, max: c.scrollHeight - c.clientHeight, fenetre: scrollY, equipe: l.dataset.equipe };
          });
          assert.equal((await derniere()).vue, false, U + 'la dernière équipe est sous le bord du cadre à l’ouverture');
          await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
          for (let i = 0; i < 40 && !(await derniere()).vue; i++) { await page.mouse.wheel(0, 400); await attendre(page, 60); }
          let d = await derniere();
          assert.ok(d.vue && d.haut > 0 && d.fenetre === 0, U + 'à la molette, la dernière équipe s’atteint dans le cadre : ' + JSON.stringify(d));
          assert.ok(!(await page.evaluate(GRILLE)).fenetre, U + 'la fenêtre n’a pas défilé');
          // Au clavier : le cadre a le focus, Fin le mène au bas.
          await page.evaluate(() => { document.querySelector('#at-planning .pg-cadre').scrollTop = 0; });
          await cadre.focus(); await page.keyboard.press('End'); await attendre(page, 200);
          d = await derniere();
          assert.ok(d.vue && d.fenetre === 0, U + 'au clavier (Fin), la dernière équipe s’atteint : ' + JSON.stringify(d));
          // Et de barre en barre : Entrée mène à la première barre, Bas descend jusqu'à la dernière équipe qui a des lots.
          await page.evaluate(() => { document.querySelector('#at-planning .pg-cadre').scrollTop = 0; });
          await cadre.focus(); await page.keyboard.press('Enter'); await attendre(page, 100);
          const derniereAvecLot = B.services.flatMap(s => s.lignes).filter(l => l.barres.length).pop().equipe;
          for (let i = 0; i < 80; i++) { await page.keyboard.press('ArrowDown'); }
          await attendre(page, 150);
          const f = await page.evaluate(() => { const e = document.activeElement, c = document.querySelector('#at-planning .pg-cadre'), r = e.getBoundingClientRect(), rc = c.getBoundingClientRect();
            return { equipe: e.closest('.pg-ligne') && e.closest('.pg-ligne').dataset.equipe, barre: e.matches('.pg-lot'), vue: r.top >= rc.top + 40 - 1 && r.bottom <= rc.top + c.clientHeight + 1, fenetre: scrollY }; });
          assert.deepEqual(f, { equipe: derniereAvecLot, barre: true, vue: true, fenetre: 0 }, U + 'au clavier, de barre en barre, jusqu’à la dernière équipe');
          await page.keyboard.press('Escape'); await page.evaluate(() => { const c = document.querySelector('#at-planning .pg-cadre'); c.scrollTop = 0; c.scrollLeft = 0; });
          bilan.push(U + 'la fenêtre ne défile pas ; la dernière équipe (' + d.equipe + ') s’atteint dans le cadre, à la molette, par Fin, et de barre en barre');
        }

        /* ---- 3. le panneau d'une barre : ce que la page montrait à la base ---- */
        const premier = B.services.find(s => s.lignes.some(l => l.barres.length && l.avant.length));
        const l0 = premier.lignes.find(l => l.barres.length && l.avant.length), lot0 = l0.barres[0][0];
        const sel = (e, lot) => `#at-planning .pg-ligne[data-equipe="${e}"] .pg-lot[data-lot="${lot}"]`;
        await page.locator(sel(l0.equipe, lot0)).scrollIntoViewIfNeeded();
        await page.locator(sel(l0.equipe, lot0) + ' .pg-seg').first().click(); await attendre(page, 400);
        let p = await page.evaluate(PANNEAU);
        const fiche = await page.evaluate(([e, lot]) => { const a = Sim.ateliers.resultat.ateliers.find(x => x.id === e); const r = Sim.ateliers.resultat;
          const l = String(lot).startsWith('x') ? a.lots[+String(lot).slice(1)] : r.lots[+lot]; return { nom: a.nom, personnes: a.personnes, commande: MoteurProduction.enClair(l.nom) }; }, [l0.equipe, lot0]);
        assert.ok(p.ouvert && p.aCote && p.genre === 'lot', U + 'un clic sur une barre ouvre son panneau, à côté du cadre : ' + JSON.stringify(p));
        assert.equal(p.titre, fiche.nom, U + 'le panneau : l’équipe');
        assert.equal(p.commande, fiche.commande, U + 'le panneau : la commande');
        assert.match(p.quand, /^De (J[-+]\d+ )?\d\d:\d\d à (J[-+]\d+ )?\d\d:\d\d, \d+(,\d)? personnes?$/, U + 'le panneau : « De … à …, n personnes »');
        assert.ok(p.sup && p.sup.length === 1 && p.equipe === 'Ouvrir l’équipe', U + 'ses heures sup, « Ouvrir l’équipe »');
        assert.deepEqual(p.attentes.slice(0, l0.avant[0].split('\n').length), l0.avant[0].split('\n'), U + 'au premier lot : le temps sans travail d’avant, comme la bande de la base');
        // Échap ferme le panneau ; Entrée sur la barre le rouvre, le focus reste sur la barre.
        await page.keyboard.press('Escape'); await attendre(page, 300);
        assert.equal((await page.evaluate(PANNEAU)).ouvert, false, U + 'Échap ferme le panneau');
        assert.equal(await page.evaluate(() => document.activeElement.matches('.pg-lot')), true, U + 'le focus revient à la barre');
        await page.keyboard.press('Enter'); await attendre(page, 400);
        p = await page.evaluate(PANNEAU);
        assert.ok(p.ouvert && p.titre === fiche.nom && (await page.evaluate(() => document.activeElement.matches('.pg-lot.pg-choisi'))), U + 'Entrée ouvre le panneau, le focus reste sur la barre');
        // Toutes les barres de la base : leur panneau dit leur infobulle, la bande d'avant, le résumé du service.
        const ecarts = await page.evaluate(([services, unite]) => {
          const out = [], n = s => String(s || '').replace(/\s+/g, ' ').trim();
          for (const s of services) for (const l of s.lignes) l.barres.forEach(([lot, info], i) => {
            const g = document.querySelector(`#at-planning .pg-ligne[data-equipe="${l.equipe}"] .pg-lot[data-lot="${lot}"]`);
            if (!g) { out.push(l.equipe + '/' + lot + ' : la barre manque'); return; }
            if (g.dataset.info !== info) out.push(l.equipe + '/' + lot + ' : l’infobulle a changé');
            const a = document.getElementById('pg-panneau');
            if (!(a.dataset.genre === 'lot' && a.querySelector('.pg-p-titre') && g.classList.contains('pg-choisi'))) g.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            if (!g.classList.contains('pg-choisi')) g.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            const blocs = [...a.querySelectorAll('.pg-p-bloc')], texte = t => { const b = blocs.find(x => n(x.querySelector('h4').textContent) === t); return b ? [...b.querySelectorAll('li,.pg-p-texte')].map(x => x.textContent) : []; };
            if (a.hidden || !g.classList.contains('pg-choisi')) { out.push(l.equipe + '/' + lot + ' : pas de panneau'); return; }
            if (texte('Ce que dit la barre').join('\n') !== info) out.push(l.equipe + '/' + lot + ' : « ' + texte('Ce que dit la barre').join('|') + ' » ≠ « ' + info + ' »');
            if (i === 0 && l.avant.length && texte('Ses attentes').slice(0, 2).join('\n') !== l.avant[0]) out.push(l.equipe + '/' + lot + ' : la bande d’avant');
            const svc = blocs.find(x => / ce jour$/.test(n(x.querySelector('h4').textContent)));
            if (s.detail && (!svc || svc.querySelector('.pg-p-texte').textContent !== s.detail)) out.push(l.equipe + '/' + lot + ' : le résumé du service');
          });
          return out;
        }, [B.services, unite]);
        const nBarres = B.services.reduce((k, s) => k + s.lignes.reduce((j, l) => j + l.barres.length, 0), 0);
        assert.deepEqual(ecarts, [], U + 'le panneau de chaque barre montre ce que la page montrait à la base');
        bilan.push(U + 'le panneau de ' + nBarres + ' barres : leur infobulle, la bande d’avant, le résumé du service de la base ; Entrée l’ouvre, Échap le ferme');

        /* ---- 4. le tableau des équipes, « ? » ---- */
        await page.keyboard.press('Escape'); await attendre(page, 200);
        await page.locator('#at-planning [data-pg-panneau="tableau"]').click(); await attendre(page, 400);
        const t = await page.evaluate(() => {
          const a = document.getElementById('pg-panneau'), n = s => String(s || '').replace(/\s+/g, ' ').trim(), tb = a.querySelector('table'), lignes = [];
          let svc = null;
          for (const tr of tb.tBodies[0].rows) { if (tr.classList.contains('pg-t-service')) { svc = n(tr.textContent); continue; } lignes.push([tr.dataset.equipe, n(tr.cells[0].textContent), svc, ...[...tr.cells].slice(1).map(c => n(c.textContent))]); }
          return { genre: a.dataset.genre, aCote: a.getBoundingClientRect().left >= document.querySelector('#at-planning .pg-cadre').getBoundingClientRect().right - 1,
            titre: n(a.querySelector('.pg-p-titre').textContent), note: n(a.querySelector('.pg-p-sous').textContent), export: n(a.querySelector('.vers-fichiers').textContent),
            resume: n(a.querySelector('.pg-p-compte').textContent), caption: n(tb.caption.textContent), colonnes: [...tb.tHead.rows[0].cells].map(c => n(c.textContent)),
            largeur: Math.max(...[...tb.rows].map(r => [...r.cells].reduce((k, c) => k + c.colSpan, 0))), lignes, pressed: document.querySelector('[data-pg-panneau="tableau"]').getAttribute('aria-pressed') };
        });
        const C = B.charge;
        assert.deepEqual([t.genre, t.aCote, t.pressed, t.titre, t.note, t.export, t.resume, t.caption], ['tableau', true, 'true', C.titre, C.note, C.export, C.resume, C.caption], U + 'le tableau des équipes, à côté : son titre, sa note, son export, sa légende');
        assert.deepEqual(t.colonnes, C.colonnes.filter(c => c !== 'Service'), U + 'ses colonnes, sans « Service » : un groupe de rangées par service');
        assert.ok(t.largeur <= 7, U + 'sept colonnes au plus');
        assert.deepEqual(t.lignes, C.lignes.map(([e, ...cases]) => [e, ...cases]), U + 'chaque équipe, valeur pour valeur, sous son service');
        await page.locator('#at-planning [data-pg-panneau="aide"]').click(); await attendre(page, 400);
        const aide = await page.evaluate(() => { const a = document.getElementById('pg-panneau'); return { genre: a.dataset.genre, titre: a.querySelector('.pg-p-titre').textContent,
          signes: [...a.querySelectorAll('.pg-cle[data-signe]')].map(x => x.dataset.signe), classes: [...a.querySelectorAll('.pa-classe[data-cab]')].length,
          dits: [...a.querySelectorAll('.pg-p-dit')].every(x => x.textContent.length > 10) }; });
        assert.ok(aide.genre === 'aide' && aide.titre === 'Lire le planning' && aide.classes >= 3 && aide.dits, U + '« ? » : lire le planning, les classes, chaque signe et ce qu’il dit');
        if (unite === 'fictive') assert.deepEqual(BASE.legende.filter(s => !aide.signes.includes(s)), [], U + 'tous les signes de la légende de la base y sont : ' + aide.signes);
        await page.locator('#pg-panneau [data-pg-fermer]').click(); await attendre(page, 300);
        assert.equal(await page.evaluate(() => document.getElementById('pg-panneau').hidden), true, U + '« Fermer » ferme le panneau');
        bilan.push(U + 'le tableau des équipes de la base (' + t.lignes.length + ' équipes, ' + t.colonnes.length + ' colonnes), « ? » et ses ' + aide.signes.length + ' signes');

        /* ---- 5. « Ouvrir l'équipe » ---- */
        await page.locator(sel(l0.equipe, lot0)).scrollIntoViewIfNeeded();
        await page.locator(sel(l0.equipe, lot0) + ' .pg-seg').first().click(); await attendre(page, 300);
        await page.locator('#pg-panneau [data-pg-equipe]').click(); await attendre(page, 600);
        const eq = await page.evaluate(() => ({ page: document.body.dataset.sous, equipe: Sim.unite.equipeOuverte,
          fiche: (() => { const f = document.querySelector('#mu-services .mu-fiche'); return !!f && f.checkVisibility(); })() }));
        assert.deepEqual(eq, { page: 'mu-services', equipe: l0.equipe, fiche: true }, U + '« Ouvrir l’équipe » mène à sa fiche');
        bilan.push(U + '« Ouvrir l’équipe » mène à la fiche de ' + fiche.nom);
        assert.deepEqual(erreurs, [], U + 'aucune erreur de page : ' + erreurs.join(' | '));
      } finally { await site.effacer(); await ctx.close(); }
    }
    console.log('planning-charte-browser : ok\n  ' + bilan.join('\n  '));
  } catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); }
})();
