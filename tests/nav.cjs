/* Aller à une page du menu, comme on le ferait à la main : son entrée dans le
 * menu, puis son onglet interne si elle en est un (la version 1, évolution
 * 22 a) ; la partie, puis l'onglet de la page (la version 2). Partagé par les
 * tests navigateur.
 *
 * `vue(page, v)` garde l'ancienne écriture des tests (« aller à la vue des
 * ateliers ») : elle ouvre la page qui était la première de cette vue.
 *
 * `v1(page)` dit si la page est la version 1 d'après l'évolution 22 (b) : « Services et équipes » y a repris cinq pages. */
const PREMIERE = { vols: 'v-departs', ateliers: 'at-chemins', reglages: 'rg-minutes', plan: 'j-plan', flux: 'u-liens' };

/** La version 1 d'après l'évolution 22 (b) ? (La version 2, gelée, garde ses pages d'avant.) */
const v1 = page => page.evaluate(() => !!(window.OrlyOnglets && OrlyOnglets.ANCIENNES));

/* Le plan de l'unité (refonte, étape 5) ouvre l'édition, et le menu attend
 * qu'on la termine : on la termine avant d'aller ailleurs, comme à la main. */
async function terminerPlan(page) {
  if (await page.evaluate(() => document.body.classList.contains('plan-editing'))) {
    await page.locator('#edit-done').click(); await page.waitForTimeout(150);
  }
}
/* « En direct » montre la journée « En relief » (le site généré d'après les réglages, évolution 16) ou « À plat » (le plan
 * dessiné de l'unité), avec les mêmes données. Depuis l'évolution 23 (a), la page n'offre plus le choix : elle s'ouvre
 * toujours en relief, et la vue à plat ne s'ouvre que par son nom, dans « Aller à… ».
 * `vueDuPlan(page, 'plat' | 'relief')` y mène, comme à la main : « Aller à… » pour la vue à plat, l'entrée du menu pour
 * la vue en relief. Avant l'évolution 23 (et tant que le choix est sur la page), elle clique le choix ; sans vue en relief
 * (la version 2), elle ne fait rien. */
async function vueDuPlan(page, mode) {
  const b = page.locator(`#direct-choix [data-direct-mode=${mode}]`);
  if (await b.count()) {
    if (!(await b.isVisible())) return;
    if (await page.evaluate(() => document.body.dataset.direct) !== mode) { await b.click(); await page.waitForTimeout(150); }
    return;
  }
  const ici = await page.evaluate(() => ({ direct: document.body.dataset.direct, parNom: !!(window.OrlyOnglets && OrlyOnglets.PAR_NOM && OrlyOnglets.PAR_NOM['j-plan:plat']) }));
  if (!ici.parNom || ici.direct === mode) return;
  if (mode === 'plat') await parNom(page, await page.evaluate(() => OrlyOnglets.PAR_NOM['j-plan:plat'].nom));
  else { await page.locator('#menu [data-entree="j-plan"]').click(); await page.waitForTimeout(150); }
}
/* « Aller à… » : chercher par son nom, et ouvrir — une page hors du menu, ou une vue qui ne s'ouvre que par son nom. */
async function parNom(page, nom) {
  await page.keyboard.press('Control+k'); await page.waitForSelector('dialog.palette [role=option]');
  await page.keyboard.type(nom); await page.waitForTimeout(200);
  const options = page.locator('dialog.palette [role=option]');
  const i = (await options.evaluateAll(os => os.map(o => (o.querySelector('.pal-nom') || o).textContent.trim()))).findIndex(t => t === nom || t.endsWith('› ' + nom));
  if (i < 0) throw new Error('introuvable par « Aller à… » : ' + nom);
  await options.nth(i).click(); await page.waitForTimeout(150);
}
/* `aller(page, 'j-plan')` choisit « À plat » : les tests d'avant l'évolution 16 y lisent le plan dessiné (depuis
 * l'évolution 23 a, par « Aller à… »). Ceux de la vue en
 * relief demandent `{ relief: true }`. En relief, « En ce moment » est fermé à l'ouverture (évolution 29 b ; avant elle,
 * sous 1 500 px de large) : ces tests lisent le panneau, il s'ouvre donc par son bouton, comme à la main — sauf avec
 * `{ panneau: false }`, pour les tests qui regardent la page telle qu'elle s'ouvre. */
/* « Aller à… » : chercher une page par son nom, et l'ouvrir — pour une page hors du menu. */
async function parAllerA(page, id) {
  await parNom(page, await page.evaluate(id => OrlyOnglets.page(id).nom, id));
}
/* Le menu de la version 1 (évolution 22 a) : toutes ses entrées sont visibles. Une page est une entrée, ou un onglet
 * interne de son entrée (« Services et équipes », « Chemins », « Contrôles », « Détails ») ; « Fichiers » est en bas ;
 * une page hors du menu (« Liens entre services » quand toutes les commandes ont un chemin) s'ouvre par « Aller à… ». */
async function parLeMenu(page, id) {
  // Une page que « Services et équipes » a reprise (évolution 22 b : « Équipes une par une », « Horaires des équipes »,
  // « Temps par vol », « Temps par vol par service », « Liste des services ») n'existe plus : son identifiant mène à
  // l'entrée de la page nouvelle. Ce qu'on y fait ensuite — ouvrir un service, une équipe, une section — se fait par
  // `service`, `equipe`, `section`, plus bas.
  id = await page.evaluate(id => (OrlyOnglets.resoudre ? OrlyOnglets.resoudre(id) : id), id);
  if (await page.evaluate(() => document.body.dataset.sous) === id) return;
  const e = await page.evaluate(id => {
    const o = OrlyOnglets.page(id);
    if (!OrlyOnglets.auMenu(id, document.body.dataset.sous)) return { allerA: true };
    if (OrlyOnglets.partieDe(id).bas) return { bas: true };
    return { cle: o.groupe ? 'groupe:' + o.groupe : id };
  }, id);
  if (e.allerA) return parAllerA(page, id);
  await page.locator(e.bas ? '#btn-sauvegarde' : `#menu [data-entree="${e.cle}"]`).click(); await page.waitForTimeout(120);
  if (await page.evaluate(() => document.body.dataset.sous) !== id) await page.locator(`#onglets-internes [data-sous-onglet=${id}]`).click();
}
async function aller(page, id, options) {
  const partie = await page.evaluate(id => (OrlyOnglets.partieDe(id) || {}).id, id);
  if (!partie) throw new Error('page inconnue : ' + id);
  if (id !== 'u-plan') await terminerPlan(page);
  if (await page.evaluate(() => typeof OrlyOnglets.entrees === 'function')) await parLeMenu(page, id);
  else {
    // La version 2 (gelée) : la partie dans le menu, puis l'onglet de la page.
    if (partie !== 'fichier') {
      const actif = await page.evaluate(() => document.body.dataset.partie);
      if (actif !== partie) { await page.locator(`#menu [data-vers-partie=${partie}]`).click(); await page.waitForTimeout(120); }
    } else {
      await page.locator('#btn-sauvegarde').click(); await page.waitForTimeout(120);
    }
    if (await page.evaluate(() => document.body.dataset.sous) !== id) {
      const direct = page.locator(`#sous-onglets [data-sous-onglet=${id}]`);
      if (await direct.count()) await direct.click();
      else if (await page.evaluate(id => typeof OrlyOnglets.auMenu === 'function' && !OrlyOnglets.page(id).groupe && !OrlyOnglets.auMenu(id), id)) await parAllerA(page, id);
      else {
        // Une page d'un groupe (« Détails », évolution 15 c) : son entrée au menu, puis son onglet interne, comme à la main.
        const entree = await page.evaluate(id => {
          const g = OrlyOnglets.page(id).groupe, o = g && OrlyOnglets.menuDe(document.body.dataset.partie, Sim.onglets.choix).find(x => x.groupe === g);
          return o ? o.id : null;
        }, id);
        if (!entree) throw new Error('page absente du menu : ' + id);
        await page.locator(`#sous-onglets [data-sous-onglet=${entree}]`).click(); await page.waitForTimeout(120);
        if (await page.evaluate(() => document.body.dataset.sous) !== id) await page.locator(`#onglets-internes [data-sous-onglet=${id}]`).click();
      }
    }
  }
  await page.waitForTimeout(150);
  if (id === 'j-plan') await vueDuPlan(page, options && options.relief ? 'relief' : 'plat');
  if (id === 'j-plan' && options && options.relief && options.panneau !== false && await page.evaluate(() => document.body.classList.contains('sans-en-ce-moment'))) {
    await page.locator('#btn-en-ce-moment').click(); await page.waitForTimeout(150);
  }
}
/* Comme l'ancienne barre d'étapes : aller à une vue, c'est retrouver sa
 * dernière page ouverte (sinon sa première) ; y être déjà ne change rien. */
async function vue(page, v) {
  if (!PREMIERE[v]) return aller(page, v);
  // Y être par l'ouverture de l'application sur la Synthèse (v1, évolution 22 a) n'est pas y être allé : on retrouve
  // alors la dernière page choisie de la vue, comme en arrivant de l'accueil.
  const ici = await page.evaluate(() => ({ vue: document.body.dataset.vue, ouverture: !!Sim.onglets.ouverture }));
  if (ici.vue === v && !ici.ouverture) return;
  const id = await page.evaluate(([v, o]) => (o ? Sim.onglets.retenue(v) : Sim.onglets.actif(v)), [v, ici.ouverture]);
  await aller(page, id);
}
/* L'effectif saisi à la main partout (05/10) : depuis l'effectif calculé, un
 * service qui prépare déduit les personnes de ses homme-minutes. Les tests qui
 * règlent les personnes d'une équipe à la main et vérifient les durées qui en
 * découlent (récap, Excel…) imposent donc l'effectif dans tous les services
 * (« Effectif imposé (essai) », 06/10) : les minutes par vol s'appliquent à
 * l'effectif saisi. (« Constant » n'aurait plus de minutes par vol.) */
async function effectifSaisi(page) {
  await page.evaluate(() => Sim.ateliers.changer(() => {
    Sim.ateliers.state.effectifs = Object.fromEntries(Sim.ateliers.a.services().map(s => [s.id, 'impose']));
  }, ''));
  await page.waitForTimeout(100);
}
/* Ouvrir une entrée du menu, comme à la main : en version 1 (évolution 22 a), l'entrée `v1` — un identifiant de page, ou
 * « groupe:<groupe> » pour une entrée qui réunit plusieurs pages ; en version 2 (gelée), la partie `v2`. */
async function entree(page, v1, v2) {
  const neuf = await page.evaluate(() => typeof OrlyOnglets.entrees === 'function');
  await page.locator(neuf ? `#menu [data-entree="${v1}"]` : `#menu [data-vers-partie=${v2}]`).click();
  await page.waitForTimeout(150);
}
/* La fiche d'une équipe, dans la fiche de son service — ou d'un service `depuis` qu'elle fait aussi, à la chaîne.
 * Version 1 (évolution 22 b) : dans « Services et équipes », le service dans la liste, puis la ligne de l'équipe dans le
 * tableau « Ses équipes », comme à la main ; sa fiche s'ouvre à la place de celle du service, avec tous ses réglages.
 * Version 2 (gelée) : la fiche du service porte déjà celles de ses équipes — choisir le service suffit.
 * `retour(page)` revient à la fiche du service. */
async function equipe(page, id, depuis) {
  const service = depuis || await page.evaluate(id => { const a = Sim.ateliers.state.ateliers.find(x => x.id === id); return a ? a.service : null; }, id);
  if (!service) throw new Error('équipe inconnue : ' + id);
  await aller(page, 'mu-services');
  const neuf = await page.evaluate(() => !!(Sim.unite && Sim.unite.ouvrirEquipe));
  if (neuf && await page.evaluate(([id, s]) => Sim.unite.equipeOuverte === id && Sim.unite.choisi === s, [id, service])) return;
  await page.locator(`#mu-services .mu-liste [data-mu-choisir="${service}"]`).click(); await page.waitForTimeout(150);
  // (PROMPT 45c c : le tableau de ses équipes est dans l'onglet « Équipes » de la fiche.)
  if (neuf) { await section(page, 'equipes'); await page.locator(`#mu-services .se-equipes .se-eq-nom[data-se-equipe="${id}"]`).click(); await page.waitForTimeout(200); }
}
/* Tous les réglages d'une équipe, à l'écran — ce que montrait sa carte dépliée dans « Équipes une par une ».
 * Version 1 (évolution 22 b) : sa fiche dans « Services et équipes », « Plus de réglages » déplié (PROMPT 45c d : il ne
 * se replie plus, ses réglages sont sous son titre) ; les champs qui suivent les Réglages, montrés (évolution 49 a). Version 2 (gelée) :
 * sa carte, dépliée, dans « Équipes une par une ». Rend le sélecteur de sa fiche. */
async function reglagesEquipe(page, id) {
  if (await v1(page)) {
    await equipe(page, id);
    const d = page.locator(`#mu-services details.mu-plus[data-mu-plus="${id}"]`);
    if (await d.count() && !(await d.evaluate(e => e.open))) { await d.locator('> summary').click(); await page.waitForTimeout(150); }
    // Évolution 49 (a) : ce qui suit les Réglages (sa présence, ses pauses, l'ordre de ses lots) ne se montre qu'à la
    // demande, par les liens « + … » de la ligne « Différent des Réglages pour cette équipe : » ; tous ses réglages : tous.
    for (let i = 0; i < 4; i++) {
      const lien = page.locator('#mu-services .se-fiche [data-se-exception]').first();
      if (!(await lien.count())) break;
      await montrer(page, lien);
      await lien.click(); await page.waitForTimeout(120);
    }
    // La fiche d'un handling (évolution 50) : ses trois onglets ; on repart du premier, comme à une nouvelle visite.
    const premier = page.locator('#mu-services .se-fiche [data-fh-onglet]').first();
    if (await premier.count() && await premier.getAttribute('aria-pressed') !== 'true') { await premier.click(); await page.waitForTimeout(120); }
    return '#mu-services .se-equipe';
  }
  await aller(page, 'at-equipes');
  await page.evaluate(id => { Sim.ateliers.ouvert = id; if (Sim.ateliers.aDessiner) Sim.ateliers.aDessiner.add('at-equipes'); Sim.ateliers.rendre(); }, id);
  await page.waitForTimeout(150);
  return `#at-liste [data-at="${id}"]`;
}
/* La fiche d'une équipe de handling (version 1, évolution 50) : trois onglets, et deux vues de sa grille en 24 h/24. Ce qui
 * se saisit dans un onglet ou une vue cachés se montre comme à la main : son onglet, puis sa vue, se cliquent. `cible` :
 * un sélecteur ou un `Locator` (son premier élément). Sans onglets (version 2, une autre équipe) : rien à faire. */
async function montrer(page, cible) {
  const loc = typeof cible === 'string' ? page.locator(cible) : cible;
  if (!(await loc.count())) return;
  const ou = await loc.first().evaluate(e => {
    const c = e.closest('[data-fh-corps]'), v = e.closest('[data-fh-vue-corps]');
    return { onglet: c && c.hidden ? c.dataset.fhCorps : null, vue: v && v.hidden ? v.dataset.fhVueCorps : null };
  });
  if (ou.onglet) { await page.locator(`#mu-services .se-fiche [data-fh-onglet="${ou.onglet}"]`).click(); await page.waitForTimeout(150); }
  if (ou.vue) { await page.locator(`#mu-services .se-fiche [data-fh-vue="${ou.vue}"]`).click(); await page.waitForTimeout(150); }
}
/* « Comment se compte le lavage ? », comme à la main, pour la plonge de l'équipe `id` (« vol », « debit »). Version 1
 * (évolution 49 d) : la ligne de la fiche de son service, onglet « Équipes » — la page reste sur cette fiche ; version 2 :
 * le choix de la fiche de l'équipe. */
async function lavage(page, id, v) {
  const svc = await page.evaluate(i => (Sim.ateliers.state.ateliers.find(a => a.id === i) || {}).service, id);
  if (await v1(page)) {
    await service(page, svc); await section(page, 'equipes');
    await page.locator('#mu-services .se-fiche [data-se-lavage]').selectOption(v);
  } else await page.locator(`[data-at="${id}"] [data-at-champ="plonge-mode"]`).first().selectOption(v);
  await page.waitForTimeout(300);
}
/* Une équipe de plus dans un service, comme à la main. Version 1 : « Ajouter une équipe », dans la fiche du service — sa
 * fiche s'ouvre. Version 2 : le même bouton, dans la fiche du service. Rend l'identifiant de l'équipe née. */
async function ajouterEquipe(page, id) {
  await service(page, id); await section(page, 'equipes');
  const avant = await page.evaluate(() => Sim.ateliers.state.ateliers.map(a => a.id));
  await page.locator('#mu-services [data-mu-action=equipe]').first().click(); await page.waitForTimeout(200);
  return page.evaluate(avant => (Sim.ateliers.state.ateliers.find(a => !avant.includes(a.id)) || {}).id || null, avant);
}
/* La fiche d'un service : son bouton dans la liste de « Services et équipes » (en version 1, la fiche d'une équipe ouverte se referme). */
async function service(page, id) {
  await aller(page, 'mu-services');
  await page.locator(`#mu-services .mu-liste [data-mu-choisir="${id}"]`).click(); await page.waitForTimeout(150);
}
/* La fiche d'un service, son choix d'effectif à l'écran : en version 1, la ligne « Effectif de ses équipes » de l'onglet
 * « Équipes » (PROMPT 45c c) ; en version 2, ses cases. */
async function effectif(page, id) { await service(page, id); await section(page, 'effectif'); }
/* L'effectif d'un service, choisi comme à la main (« calcule », « fixe », « impose ») : en version 1 (PROMPT 45c c), sa liste
 * de choix « Effectif de ses équipes », dans l'onglet « Équipes » ; en version 2, ses cases « Effectif constant » et
 * « Effectif imposé (essai) ». `effectifChoisi` rend le choix lu à l'écran, de la même façon. */
async function choisirEffectif(page, id, v) {
  await effectif(page, id);
  const l = page.locator(`#mu-services [data-se-effectif="${id}"]`);
  if (await l.count()) { await l.selectOption(v); await page.waitForTimeout(250); return; }
  const fixe = page.locator(`#mu-services [data-mu-effectif="${id}"]`), imp = page.locator(`#mu-services [data-mu-impose="${id}"]`);
  if (v === 'fixe') await fixe.check();
  else if (v === 'impose') await imp.check();
  else if (await imp.count() && await imp.isChecked()) await imp.uncheck();
  else await fixe.uncheck();
  await page.waitForTimeout(250);
}
async function effectifChoisi(page, id) {
  const l = page.locator(`#mu-services [data-se-effectif="${id}"]`);
  if (await l.count()) return l.inputValue();
  const fixe = page.locator(`#mu-services [data-mu-effectif="${id}"]`), imp = page.locator(`#mu-services [data-mu-impose="${id}"]`);
  if (await fixe.count() && await fixe.isChecked()) return 'fixe';
  return await imp.count() && await imp.isChecked() ? 'impose' : 'calcule';
}
/* Une section de la fiche d'un service (« equipes », « temps », « avance » ; en version 1, « effectif » : le choix de l'effectif
 * du service, sous le tableau de ses équipes ; « retours » : l'arrivée des retours de la plonge, derrière le « ? »). Version 1 (PROMPT 45c c) : la fiche a trois onglets, « Équipes », « Temps par
 * vol », « Réglages avancés » : on clique le sien, comme à la main ; l'effectif est dans « Équipes ». Version 2 (gelée) : la
 * section repliée s'ouvre par son titre. */
const ONGLETS_SERVICE = { equipes: 'equipes', effectif: 'equipes', retours: 'equipes', temps: 'temps', avance: 'avance' };
async function section(page, cle) {
  const o = page.locator(`#mu-services [data-se-onglet="${ONGLETS_SERVICE[cle] || cle}"]`);
  if (await o.count()) {
    if (await o.getAttribute('aria-pressed') !== 'true') { await o.click(); await page.waitForTimeout(150); }
    // « L'arrivée des retours, face à ses horaires » (la plonge) : une lecture, derrière le « ? » de la page (PROMPT 45c c).
    if (cle === 'retours' && await page.evaluate(() => { const a = document.getElementById('page-aide'); return !!a && a.hidden; })) {
      await page.locator('#page-aide-btn').click(); await page.waitForTimeout(200);
    }
    return;
  }
  const d = page.locator(`#mu-services details[data-mu-section="${cle}"]`);
  if (await d.count() && !(await d.evaluate(e => e.open))) { await d.locator('> summary').click(); await page.waitForTimeout(150); }
}
/* La page « Chemins » (v1, évolution 22 c) : une section repliée de la fiche d'un chemin (« suivi » : qui le suit ;
 * « commandes » : les commandes exclues et ajoutées), et « Ajouter un chemin », en tête de la liste. En version 2, les
 * unes sont dépliées et l'autre est déjà là : rien à faire. */
/* Une partie de la fiche d'un chemin : depuis le PROMPT 45c (e), une de ses trois vues, « Schéma », « Qui le suit »,
 * « Commandes retirées » (avant : des sections repliées, `suivi` et `commandes`). */
const VUES_CHEMIN = { suivi: 'suivi', commandes: 'retirees', retirees: 'retirees', schema: 'schema' };
async function sectionChemin(page, cle) {
  const b = page.locator(`#mu-flux [data-ch-onglet="${VUES_CHEMIN[cle] || cle}"]`);
  if (await b.count()) {
    if (await b.getAttribute('aria-pressed') !== 'true') { await b.click(); await page.waitForTimeout(200); }
    return;
  }
  const d = page.locator(`#mu-flux details[data-ch-section="${cle}"]`);
  if (await d.count() && !(await d.evaluate(e => e.open))) { await d.locator('> summary').click(); await page.waitForTimeout(150); }
}
/* « Ajouter un chemin » : depuis le PROMPT 45c (e), un bouton en tête de la liste ouvre ses champs à la place de la fiche
 * (avant : un formulaire replié en tête de la liste). */
async function ajouterChemin(page) {
  const b = page.locator('#mu-flux [data-ch-panneau="ajout"]');
  if (await b.count()) {
    if (await b.getAttribute('aria-pressed') !== 'true') { await b.click(); await page.waitForTimeout(150); }
    return;
  }
  const d = page.locator('#mu-flux details[data-ch-ajout]');
  if (await d.count() && !(await d.evaluate(e => e.open))) { await d.locator('> summary').click(); await page.waitForTimeout(150); }
}
/* « Points à regarder ici », sur la page « Chemins » : depuis le PROMPT 45c (e), une ligne, et ses points dans
 * « Contrôles ». `pointsAnciens` rend le texte des points de « Contrôles » (tous lus ; depuis le PROMPT 45c f, rien ne
 * s'y replie) ; `gesteAncien` y fait le geste d'un point (« Passer au handling par vol »…), qui se faisait dans la boîte. */
async function pointsAnciens(page) {
  await aller(page, 'mu-pas'); await page.waitForTimeout(250);
  await page.locator('#mu-pas details').evaluateAll(ds => ds.forEach(d => { d.open = true; }));
  const texte = await page.locator('#mu-pas .ct-cadre').innerText();
  // Évolution 43 (b) : le conseil d'un point, et le texte d'avant de chacun de ses objets, se lisent derrière son « ? »,
  // dans le panneau à côté : le texte rendu suit celui de la page, panneau par panneau (refermé au bout).
  const panneaux = await page.evaluate(() => {
    const u = window.Sim && Sim.unite, cles = [...document.querySelectorAll('#mu-pas [data-ct-aide]')].map(b => b.dataset.ctAide);
    if (!u || !u.ouvrirPanneau || !cles.length) return [];
    const out = cles.map(c => { u.ouvrirPanneau(c); const p = document.getElementById('ct-panneau'); return p ? p.innerText : ''; });
    u.fermerPanneau(false);
    return out;
  });
  return [texte, ...panneaux].join(' ').replace(/\s+/g, ' ');
}
/* Le panneau d'un point de « Contrôles » (évolution 43 b), ouvert par son « ? » puis refermé par Échap : son conseil, et
 * le texte d'avant de chacun de ses objets (titre et détail). `point` : le locator de la rangée du point. */
async function panneauControle(page, point) {
  await point.locator('[data-ct-aide]').click(); await page.waitForTimeout(100);
  const p = page.locator('#ct-panneau');
  const lu = { conseil: (await p.locator('.ct-conseil').innerText()).trim(),
    objets: await p.locator('.ct-objet-texte').evaluateAll(l => l.map(e => e.textContent.replace(/\s+/g, ' ').trim())) };
  await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  return lu;
}
/* Le geste d'un point : sur sa rangée ; sinon (un point groupé, évolution 43 b), dans la liste de son panneau. */
async function gesteAncien(page, action, valeur) {
  await pointsAnciens(page);
  const sel = `[data-ct-action="${action}"]${valeur ? `[data-ct-valeur="${valeur}"]` : ''}`;
  if (!(await page.locator('#mu-pas ' + sel).count())) {
    await page.evaluate(s => {
      const u = Sim.unite;
      for (const b of document.querySelectorAll('#mu-pas [data-ct-aide]')) { u.ouvrirPanneau(b.dataset.ctAide); if (document.querySelector('#ct-panneau ' + s)) return; }
    }, sel);
    await page.locator('#ct-panneau ' + sel).first().click();
  } else await page.locator('#mu-pas ' + sel).first().click();
  await page.waitForTimeout(400);
}
/* « Ajouter un service » : en version 1 (PROMPT 45c c), un bouton en tête de la liste ouvre ses champs à la place de la fiche
 * (avant : un formulaire replié en tête de la liste). En version 2, il est déjà là. */
async function ajouterService(page) {
  const b = page.locator('#mu-services [data-se-panneau="ajout"]');
  if (await b.count()) {
    if (await b.getAttribute('aria-pressed') !== 'true') { await b.click(); await page.waitForTimeout(150); }
    return;
  }
  const d = page.locator('#mu-services details.se-ajout');
  if (await d.count() && !(await d.evaluate(e => e.open))) { await d.locator('> summary').click(); await page.waitForTimeout(150); }
}
/* « Tous les temps par vol » : le récap des temps de « Commandes » (évolution 28 e). Version 1 : le lien « Tous les temps
 * par vol : Commandes → », en tête de « Services et équipes » (PROMPT 45c c ; avant : une entrée de sa liste), comme à la
 * main. */
async function tousLesTemps(page) {
  await aller(page, 'mu-services');
  const l = page.locator('.at-actions .se-vers-temps');
  if (await l.count()) await l.click();
  else await page.locator('#mu-services [data-se-panneau="temps"]').click();
  await page.waitForTimeout(400);
}
/* Le texte du « ? » de la page, ses blancs ramenés à un : il s'ouvre, se lit, se referme (s'il était fermé). Ce qu'une
 * fiche sort d'elle-même pour tenir le budget de la charte (PROMPT 45c) s'y lit. */
async function aidePage(page) {
  if (!(await page.locator('#page-aide-btn').count()) || !(await page.locator('#page-aide-btn').isVisible())) return '';
  const ouvert = await page.evaluate(() => { const a = document.getElementById('page-aide'); return !!a && !a.hidden; });
  if (!ouvert) { await page.locator('#page-aide-btn').click(); await page.waitForTimeout(200); }
  const t = (await page.locator('#page-aide').innerText()).replace(/\s+/g, ' ').trim();
  if (!ouvert) { await page.locator('#page-aide-btn').click(); await page.waitForTimeout(100); }
  return t;
}
/* Le texte d'une note de fiche : à sa place s'il y est ; sinon (PROMPT 45c : sortie de la fiche pour tenir le budget de la
 * charte), ce que dit le « ? » de la page. */
async function note(page, loc) {
  if (await loc.count()) return loc.first().innerText();
  return aidePage(page);
}
async function retour(page) {
  const b = page.locator('#mu-services [data-se-retour]');
  if (await b.count()) { await b.click(); await page.waitForTimeout(150); }
}
const accueil = async page => { await terminerPlan(page); await page.locator('#btn-accueil').click(); await page.waitForTimeout(150); };

/* Un chemin à elle pour une commande (Chemins › Chemin d’une commande) : si elle
 * suit un flux, le formulaire est replié sous « Ou bien : un chemin à elle… ». */
async function creerChemin(page, c) {
  // Version 1 (évolution 22 c) : « Chemin d'une commande » a rejoint « Chemins », et son geste « Créer son chemin » (un
  // chemin à part, avec une équipe par service) n'existe plus. Un test qui en a besoin pour se mettre en place le
  // demande au modèle, par la même fonction, avec les mêmes arguments.
  if (await page.evaluate(() => !document.getElementById('at-parcours') && !!window.OrlyCheminsPage)) {
    const fait = await page.evaluate(c => {
      const at = Sim.ateliers, PC = OrlyParcours;
      if (PC.cheminDe(at.state, c)) return false;
      const modele = PC.typeSuivi(at.state, c);
      at.changer(() => { PC.creerChemin(at.state, c, modele ? modele.id : '', false, null, { nomDe: s => Sim.unite.nom(s), classes: at.classes }); }, '');
      return true;
    }, c);
    await page.waitForTimeout(250);
    return fait;
  }
  const b = page.locator(`[data-pc-action=creer][data-classe="${c}"]`);
  if (!(await b.count())) return false;
  if (!(await b.isVisible())) await page.locator('.pc-creer-plus>summary').click();
  await b.click(); await page.waitForTimeout(250);
  return true;
}
/* « Étapes de chaque commande » : en version 1 (évolution 22 c), ce n'est plus une page ; le tableau se lit dans
 * « Détails › Commandes », sa vue « Étapes » (prompt 45b b). En version 2, c'est encore une page. */
async function etapesCommandes(page) {
  if (!(await v1(page))) { await aller(page, 'at-grille'); return; }
  await aller(page, 'at-repas');
  const b = page.locator('#at-repas-barre [data-at-action="repas-vue"][data-vue="etapes"]');
  if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click();
  await page.waitForTimeout(250);
}
/* Le chemin d'une commande, sur un service : en version 1 (évolution 22 c), dans « Chemins » (le chemin, et le tableau
 * de l'étape) ; en version 2, dans « Chemin d'une commande ». */
async function cheminDe(page, cmd, service) {
  await page.evaluate(([c, s]) => (window.OrlyCheminsPage ? Sim.unite.chemin(c, s) : Sim.ateliers.parcours.ouvrir(c, s)), [cmd, service || '']);
  await page.waitForTimeout(250);
}
/* La Synthèse (évolution 29 a) : les phrases de tête, les cartes, les comptes, la courbe et la politique d'effectif se
 * lisent dans « Tout le détail », un panneau à côté du tableau ; on l'ouvre s'il ne l'est pas. (La version 2 : rien.) */
async function toutLeDetail(page) {
  const b = page.locator('#bilan-journee [data-sy=detail]');
  if (!(await b.count()) || (await b.getAttribute('aria-pressed')) === 'true') return;
  await b.click(); await page.waitForTimeout(200);
}
/* Le panneau d'un service de la Synthèse (évolution 29 a) : on clique sa rangée. Son pic au travail, ses personnes sans
 * travail, l'attente de ses arrivages et « Voir dans le planning » s'y lisent. */
async function serviceSynthese(page, service, jour = 0) {
  const tr = page.locator(`#bilan-journee .sy-table tbody tr[data-service="${service}"][data-jour="${jour}"]`);
  if ((await tr.getAttribute('aria-current')) === 'true') return;
  await tr.locator('th').click(); await page.waitForTimeout(200);
}
/* Ce que le calcul lit des liens entre services, et leurs alertes : en version 1 (évolution 22 d), un repli sous le
 * diagramme de « Liens entre services » ; en version 2, la page « Contrôles détaillés ». */
async function lectureLiens(page) {
  if (!(await v1(page))) { await aller(page, 'u-lecture'); return; }
  await aller(page, 'u-liens');
  const d = page.locator('#fc-lecture-repli');
  if (await d.count() && !(await d.evaluate(e => e.open))) await d.locator('> summary').click();
  await page.waitForTimeout(200);
}
/* « Fichiers », vue « Classeurs Excel » (PROMPT 45c g : la page a deux vues ; on y arrive sur « Sauvegarde »). En
 * version 2, la page « Fichiers » seule. */
async function classeurs(page) {
  await aller(page, 'u-sauvegarde'); await page.waitForTimeout(150);
  const b = page.locator('#panel-donnees [data-fi-vue="classeurs"]');
  if (await b.count() && (await b.getAttribute('aria-pressed')) !== 'true') { await b.click(); await page.waitForTimeout(150); }
}
/* Un bouton d'import ou d'export : en version 1 (évolution 22 e), il est rangé dans le tableau de « Fichiers ». S'il
 * n'est pas à l'écran, on y va. (En version 2, il est en tête de sa page : rien à faire.) */
async function versFichiers(page, sel) {
  if (await page.locator(sel).first().isVisible().catch(() => false)) return;
  if (await page.evaluate(s => !!document.querySelector('#fi-classeurs ' + s), sel)) await classeurs(page);
}
/* Exporter la journée en JSON : en version 1 (évolution 22 e), sur sa ligne dans « Fichiers » ; en version 2, « Exporter
 * les résultats », en tête de la Synthèse. Celui qui appelle attend le téléchargement. */
async function exporterJournee(page) {
  if (await v1(page)) { await classeurs(page); await page.waitForTimeout(50); await page.locator('#fi-journee-json').click(); return; }
  await aller(page, 'j-chiffres'); await page.locator('#btn-export').click();
}
/* Exporter un classeur de résultats (Excel) : en version 1 (évolution 22 e), sur sa ligne dans « Fichiers » — puis on
 * revient à la page d'où l'on vient ; en version 2, le bouton de la page. Celui qui appelle attend le téléchargement. */
async function exporterDepuisFichiers(page, ici, avant) {
  if (!(await v1(page))) { await page.locator(avant).click(); return; }
  const page0 = await page.evaluate(() => document.body.dataset.sous);
  await classeurs(page); await page.waitForTimeout(50);
  await page.locator(ici).click();
  await aller(page, page0); await page.waitForTimeout(200);
}
/** Le classeur de la période. */
const exporterPeriode = page => exporterDepuisFichiers(page, '#fi-periode', '#journee-periode [data-pv=exporter]');
/** Le classeur de la journée (la charge des équipes, les vols, les réponses). */
const exporterCharge = page => exporterDepuisFichiers(page, '#fi-journee-classeur', '#at-charge [data-ch=exporter]');
/** Le tableau des minutes range les classes sous leur compagnie, repliées (02/10) : tout déplier. */
async function deplier(page) {
  const b = page.locator('#rg-recap [data-rg-action=recap-tout][data-ouvrir="1"]');
  if (await b.count()) { await b.click(); await page.waitForTimeout(100); }
}

/* Une question du site (notifications.js, 08/10) : avant un geste qui ne se
 * défait pas d'un clic (supprimer un service et ses équipes, restaurer une
 * sauvegarde…), une fenêtre demande. `oui` y répond par le geste, sinon par
 * « Ne rien changer ». Les gestes qui se défont ne demandent plus rien. */
async function repondre(page, oui = true) {
  const d = page.locator('dialog.question[open]');
  await d.waitFor({ state: 'visible', timeout: 3000 });
  await d.locator(oui ? '[value=oui]' : '[value=non]').click();
  await page.waitForTimeout(150);
}

/* Le site a fini de démarrer (après une ouverture ou un rechargement) : ses objets sont là, et la marque du démarrage
 * (sim.js, « ory-demarrage-en-cours ») est effacée. On attend cet état plutôt qu'un délai (correction 18 c) : sur une machine
 * chargée, le démarrage prend le temps qu'il lui faut. */
async function pret(page) {
  await page.waitForFunction(() => {
    try { return !!(window.Sim && Sim.editor && Sim.ateliers && Sim.onglets && window.OrlyOnglets) && document.readyState === 'complete' && localStorage.getItem('ory-demarrage-en-cours') === null; }
    catch (e) { return false; }
  }, null, { timeout: 120000 });
}
/**
 * « Réglages » (évolution 23 e) : la page montre une section à la fois. Montre celle qui porte l'élément `sel`, comme le
 * ferait un clic dans la liste ; ses « Réglages avancés » sont à sa suite, sans rien à déplier (PROMPT 45d). Sans ce
 * rangement (la version 2, la page d'avant), tout est déjà à l'écran : rien à faire.
 */
async function reglage(page, sel) {
  await page.evaluate(s => { const e = document.querySelector(s); if (e && window.Sim && Sim.reglagesPage) Sim.reglagesPage.montrer(e); }, sel);
  await page.waitForTimeout(80);
}
/** Recharger la page, puis attendre qu'elle ait redémarré. */
async function recharger(page) { await page.reload(); await pret(page); }
/**
 * Attendre qu'une donnée soit enregistrée dans ce navigateur : `lire(valeur)` (une fonction passée à la page) dit si la clé
 * `cle` du stockage porte ce qu'on attend. Avant un rechargement : ce qui n'est pas encore écrit ne sera pas relu.
 */
async function enregistre(page, cle, lire, arg) {
  await page.waitForFunction(([k, source, x]) => {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v != null && !!(new Function('v', 'x', 'return (' + source + ')(v, x);'))(v, x); } catch (e) { return false; }
  }, [cle, lire.toString(), arg === undefined ? null : arg], { timeout: 60000 });
}

module.exports = { v1, aller, montrer, toutLeDetail, serviceSynthese, vue, vueDuPlan, parNom, entree, equipe, reglagesEquipe, lavage, ajouterEquipe, service, effectif, choisirEffectif, effectifChoisi, retour, tousLesTemps, aidePage, note, section, ajouterService, sectionChemin, ajouterChemin, pointsAnciens, gesteAncien, panneauControle, etapesCommandes, cheminDe, lectureLiens, classeurs, versFichiers, exporterJournee, exporterPeriode, exporterCharge, accueil, terminerPlan, creerChemin, deplier, effectifSaisi, repondre, pret, recharger, reglage, enregistre, PREMIERE };
