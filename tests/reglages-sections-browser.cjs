/* Évolution 36 (PROMPT 45d) — les dix sections de « Réglages » tiennent le budget de la charte ; rien de ce qu'elles
 * disaient ne se perd.
 *
 * Sur l'unité fictive, un programme daté fictif de trois jours (tests/lire-charte.cjs), à 1 366 × 768, réglages éteints
 * puis allumés (heures supplémentaires, renforts, ordre des lots : décochés, puis cochés à la souris) :
 *   1. chaque chose relevée dans les sections avant l'évolution (PROMPT 45d a : `TABLEAU`) se retrouve : à l'écran, dans
 *      sa section, ou derrière le « ? » de la page, sous le nom de sa section ; une phrase coupée garde ses premiers (ou
 *      ses derniers) mots, et se lit en entier derrière le « ? » ;
 *   2. un seul « ? » à l'écran, celui de la page : aucune section ne déplie le sien ; ouvert, il porte d'abord l'aide de
 *      la section choisie, sous son nom, puis celle de la page ; il suit quand on change de section ;
 *   3. « Réglages avancés » ne se replie plus : un titre, un trait au-dessus, deux à quatre champs ;
 *   4. une section tient le budget en haut comme en bas de sa zone ; au plus une phrase de douze mots ou plus ;
 *   5. tout s'atteint à la souris dans chaque section, sans défilement que la souris ne peut pas faire : seule la fiche
 *      (ou la liste) défile, dans sa zone ; la fenêtre ne bouge pas ;
 *   6. chaque réglage s'écrit et se défait comme avant (règle 19) : un geste par section, chacun sur une page neuve ;
 *      ce qu'il écrit, sa notification, ce qui le défait (Ctrl+Z puis Ctrl+Maj+Z, « Annuler » du haut, « Annuler » de la
 *      notification) sont ceux de la base du prompt (40a9df6, `COMME_AVANT`) ;
 *   7. la lecture seule verrouille comme avant : basculée sur « Réglages », la page se ferme (son « ? » aussi) ; aucun
 *      lien ne la rouvre ; les données ne bougent pas ;
 *   8. le résultat d'une journée est celui de la base du prompt (40a9df6), à l'octet près.
 * Les « Réglages » de la grande unité fictive et le thème sombre : tests/dernieres-pages-charte-browser.cjs.
 * Unité, vols, compagnies et équipes fictifs. */
const assert = require('node:assert/strict'), path = require('node:path'), crypto = require('node:crypto');
const nav = require('./nav.cjs');
const L = require('./lire-charte.cjs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, 'playwright') : 'playwright');
const URL_V1 = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const attendre = (page, ms = 250) => page.waitForTimeout(ms);
const empreinte = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const nMots = t => (String(t).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.,:]*/gu) || []).length;

/** Le résultat d'une journée (Sim.ateliers.resultat) à la base du prompt, 40a9df6 : l'unité fictive. */
const BASE_40A9DF6 = '29e14b902b8a5aec33190c348de68a98753600b3700e370e16e5ccc3ccb8ca7d';
const SECTIONS = ['horaires', 'retours', 'materiel', 'rythme', 'pauses', 'heures-sup', 'renforts', 'ordre', 'spml', 'seuils'];
const NOMS = { horaires: 'Horaires des vols', retours: 'Retours des vols à la plonge', materiel: 'Matériel en boucle', rythme: 'Rythme de travail',
  pauses: 'Pauses et présence', 'heures-sup': 'Heures supplémentaires', renforts: 'Renforts', ordre: 'Ordre des lots',
  spml: 'Repas spéciaux par cabine', seuils: 'Seuils d’alerte' };

/**
 * 1. Ce que chaque section disait avant l'évolution (PROMPT 45d a), et où cela se lit après : `page`, à l'écran dans la
 * section ; `aide`, derrière le « ? » de la page (`sous` : le titre sous lequel il se lit). `etat` : seulement réglages
 * éteints, ou allumés. Les mots des phrases sont ceux d'avant, coupés ou déplacés, jamais récrits.
 */
const TABLEAU = [
  // Horaires des vols : ses deux champs ; ni « ? » ni réglage avancé.
  { s: 'horaires', page: 'Décaler tous les vols' }, { s: 'horaires', page: 'Repas prêts combien de minutes avant le départ ?' },
  // Retours des vols à la plonge : d'où ils viennent, la phrase de ce choix, la comparaison ; ses réglages rares.
  { s: 'retours', page: 'D’où viennent les retours ?' },
  { s: 'retours', page: 'Le programme se répète d’un jour à l’autre : le matériel des vols partis la veille revient aujourd’hui à l’heure de leur départ (+ 24 h), plus le délai après atterrissage. Autant de retours que de départs.' },
  { s: 'retours', page: 'Comparer J+1 et planche retour' },
  { s: 'retours', page: 'Délai après atterrissage (min)', avance: true }, { s: 'retours', page: 'Sale de la veille (u)', avance: true },
  // Matériel en boucle : ses deux « ? » ; le lien vers « Détails ».
  { s: 'materiel', aide: 'Un départ l’emporte, un retour le ramène sale, la plonge le rend propre, un départ le remporte.', sous: 'Comment la boucle du matériel fonctionne' },
  { s: 'materiel', aide: 'Un trolley part avec l’avion : sa quantité ne bouge pas parce que la cabine est à moitié vide. Un vol retour ramène la même quantité, classe par classe.', sous: 'Pourquoi par vol ?' },
  { s: 'materiel', page: 'Ce qu’un vol emporte, classe par classe présente à bord.' },
  { s: 'materiel', page: 'Ce que la journée en fait (revenu des vols, lavé, reste propre) se lit dans Détails › Stocks et retours →' },
  // Rythme de travail : son « ? ».
  { s: 'rythme', page: 'Rythme (1 = les temps par vol de chaque service)' },
  { s: 'rythme', aide: 'Un seul chiffre pour tous les services. À 1, les équipes tiennent exactement leurs temps par vol ; à 0,8, tout prend un quart de temps en plus. S’il doit varier d’un service à l’autre, ce sont les heures du service qu’il faut changer.', sous: 'À quoi sert le rythme ?' },
  // Pauses et présence : son « ? » ; la phrase sous la présence, coupée.
  { s: 'pauses', aide: 'Une pause vient après un temps de travail, pas à une heure fixe : une équipe qui attend le service d’avant ne travaille pas, donc ne prend pas encore sa pause. La présence réglée ici vaut pour toute équipe qui n’a pas fixé la sienne.', sous: 'Comment sont comptées les pauses ?' },
  { s: 'pauses', page: 'Soit 6,5 h de travail effectif…', aide: 'Soit 6,5 h de travail effectif — 450 min moins 60 min de pause.' },
  { s: 'pauses', page: 'Temps de présence d’une équipe (min)' },
  // Heures supplémentaires : son « ? » ; ses phrases d'état, coupées ; le renvoi à la Synthèse.
  { s: 'heures-sup', aide: 'Une équipe dont le travail n’est pas fini à la fin de sa présence reste, au plus le plafond par personne, au lieu de laisser ses commandes hors poste.', sous: 'Comment les heures supplémentaires sont comptées' },
  { s: 'heures-sup', etat: 'eteints', page: 'Désactivées : une équipe part à la fin de sa présence…', aide: 'Désactivées : une équipe part à la fin de sa présence, et ce qu’elle n’a pas fini reste hors poste.' },
  { s: 'heures-sup', etat: 'allumes', page: /… une personne travaille au plus [\d,]+ h\./, aide: /Avec la présence par défaut \([\d,]+ h, pauses comprises\), une personne travaille au plus [\d,]+ h\./ },
  { s: 'heures-sup', etat: 'allumes', page: 'Ce que chaque service fait en plus se lit dans la Synthèse.' },
  { s: 'heures-sup', etat: 'allumes', page: 'Plafond par personne et par jour' },
  // Renforts : son « ? » ; ses phrases ; « Qui peut aider qui », une ligne par service, sans rien à déplier ; ses réglages rares.
  { s: 'renforts', aide: 'Une équipe qui a fini tous ses lots avant la fin de sa présence ne reste pas inactive', sous: 'Comment les renforts sont comptés' },
  { s: 'renforts', etat: 'eteints', page: 'Désactivés : une équipe qui a fini reste à son poste…', aide: 'Désactivés : une équipe qui a fini reste à son poste jusqu’à la fin de sa présence.' },
  { s: 'renforts', etat: 'allumes', page: 'Qui peut aider qui' },
  { s: 'renforts', etat: 'allumes', page: 'Un service aide toujours le sien et ses annexes, pour leurs équipes à la main (cochés et grisés).' },
  { s: 'renforts', etat: 'allumes', page: 'Cochez pour ajouter un autre service…', aide: 'Cochez pour ajouter un autre service, un robot — le sien compris —, ou le handling (permis de conduire) ; une plonge ne va vers une zone alimentaire que cochée ici.' },
  { s: 'renforts', page: 'Efficacité d’un renfort du même service', avance: true }, { s: 'renforts', page: 'Efficacité d’un renfort d’un autre service', avance: true },
  { s: 'renforts', page: 'Délai d’arrivée d’un renfort', avance: true }, { s: 'renforts', page: 'Un renfort peut rester en heures supplémentaires', avance: true },
  // Ordre des lots : son « ? » ; sa phrase d'état.
  { s: 'ordre', aide: 'Une équipe fait ses lots dans l’ordre de sa liste. Si le lot suivant attend son amont (ou une mise à disposition), les suivants attendent aussi, même prêts.', sous: 'Comment l’ordre souple choisit le lot suivant' },
  { s: 'ordre', etat: 'eteints', page: 'Désactivé : chaque équipe fait ses lots dans l’ordre de sa liste…', aide: 'Désactivé : chaque équipe fait ses lots dans l’ordre de sa liste, sauf celles réglées autrement dans leur fiche.' },
  { s: 'ordre', etat: 'allumes', page: 'Toutes les équipes, sauf celles réglées autrement dans leur fiche.' },
  // Repas spéciaux par cabine : son « ? » ; sa phrase d'état, coupée.
  { s: 'spml', aide: 'Le travail des repas spéciaux se compte par vol, comme le reste', sous: 'Comment les repas spéciaux se comptent par cabine' },
  { s: 'spml', page: '… tous les vols comptent pour tous les services.', aide: 'Le programme de vols ne détaille pas les repas spéciaux par cabine : tous les vols comptent pour tous les services.' },
  // Seuils d'alerte : son « ? » ; sous chaque champ, son défaut ; ce qui l'explique, sous son nom ; ses deux seuils rares.
  { s: 'seuils', aide: 'Les résultats répondent à cinq questions : combien de personnes il faut, où ça coince, à quelle heure chaque service finit, ce qui part en retard, ce que change un essai.', sous: 'À quoi servent les seuils d’alerte' },
  { s: 'seuils', page: 'Défaut : 3 personnes.', aide: 'Un service est signalé s’il lui manque au moins ce nombre de personnes (un surplus n’est pas une alerte).', sous: 'Écart de personnes à signaler' },
  { s: 'seuils', page: 'Défaut : 360 min.', aide: 'Un arrivage (les lots livrés ensemble) qui attend plus longtemps avant son premier lot se signale ; la plonge est alors en « Bouchon ».', sous: 'Attente d’un arrivage' },
  { s: 'seuils', page: 'Défaut : 1 min.', aide: 'Un vol ou une commande en retard d’au moins autant est une exception.', sous: 'Retard' },
  { s: 'seuils', page: 'Défaut : 95 %.', aide: 'Au-delà, l’occupation se signale, et l’attente d’un arrivage est due au manque de personnel.', sous: 'Occupation' },
  { s: 'seuils', page: 'Vide : aucune alerte de stock. Défaut : vide.' },
  { s: 'seuils', page: 'Occupation', avance: true }, { s: 'seuils', page: 'Durée maximale d’un stock', avance: true }
];
/** Les phrases de la page, valables dans chaque section : la phrase courte à l'écran ; celles d'avant derrière le « ? ». */
const PAGE = { phrase: 'Une section à la fois : choisissez-la à gauche.',
  aide: ['Les réglages de la simulation, une section à la fois : choisissez-la à gauche.',
    'Ce qui est propre à une équipe (ses tunnels, ses chauffeurs, ses horaires) se règle dans la fiche de son service, L’unité › Services et équipes. Les vols et la planche retour sont dans Vols.'] };

/**
 * 6. Un geste par section, et ce qu'il faisait à la base du prompt (40a9df6), relevé geste par geste sur une page neuve :
 * `ecrit`, il change les données ; `notif`, une notification avec « Annuler » ; `ctrlZ`, Ctrl+Z le défait (puis
 * `ctrlMajZ`, Ctrl+Maj+Z le refait) ; `haut`, « Annuler » du haut le défait (`false` : le bouton est éteint) ; `viaNotif`,
 * « Annuler » de sa notification le défait. Ceux qui ne se défont que par leur notification, ou pas du tout, le faisaient
 * déjà à la base (RAPPORT 45d, section 11) : ce test dit seulement qu'ils n'ont pas changé.
 */
const COMME_AVANT = [
  { s: 'horaires', sel: '#loadDelay', v: '50', attendu: { ecrit: true, notif: false, ctrlZ: false, haut: false } },
  { s: 'retours', sel: '[data-at-champ="mat-retours"]', choisir: 'planche', attendu: { ecrit: true, notif: true, ctrlZ: false, haut: false, viaNotif: true } },
  { s: 'retours', sel: '[data-at-champ="mat-delai"]', v: '40', attendu: { ecrit: true, notif: false, ctrlZ: false, haut: false } },
  { s: 'retours', sel: '[data-at-champ="mat-sale"]', v: '7', attendu: { ecrit: true, notif: false, ctrlZ: false, haut: false } },
  { s: 'materiel', sel: '[data-at-champ="mat-stock"]', v: '12', attendu: { ecrit: true, notif: false, ctrlZ: false, haut: false } },
  { s: 'rythme', sel: '#rg-rendement', touche: 'ArrowLeft', attendu: { ecrit: true, notif: false, ctrlZ: true, ctrlMajZ: true, haut: true } },
  { s: 'pauses', sel: '#rg-presence', v: '480', attendu: { ecrit: true, notif: false, ctrlZ: true, ctrlMajZ: true, haut: true } },
  { s: 'heures-sup', sel: '[data-hs-actif]', attendu: { ecrit: true, notif: true, ctrlZ: true, ctrlMajZ: true, haut: true, viaNotif: true } },
  { s: 'renforts', sel: '[data-rf-actif]', attendu: { ecrit: true, notif: true, ctrlZ: true, ctrlMajZ: true, haut: true, viaNotif: true } },
  { s: 'renforts', sel: '[data-rf="efficacite"]', v: '0.7', allumer: true, attendu: { ecrit: true, notif: true, ctrlZ: true, ctrlMajZ: true, haut: true, viaNotif: true } },
  { s: 'renforts', sel: '[data-rf-cible]:not([disabled])', allumer: true, attendu: { ecrit: true, notif: true, ctrlZ: false, haut: false, viaNotif: true } },
  { s: 'ordre', sel: '[data-os-actif]', attendu: { ecrit: true, notif: true, ctrlZ: true, ctrlMajZ: true, haut: true, viaNotif: true } },
  { s: 'spml', sel: '[data-spml-cabine]', attendu: { ecrit: true, notif: true, ctrlZ: false, haut: false, viaNotif: true } },
  { s: 'seuils', sel: '[data-seuil="retard"]', v: '5', attendu: { ecrit: true, notif: false, ctrlZ: false, haut: false } },
  { s: 'seuils', sel: '[data-seuil="occupation"]', v: '90', attendu: { ecrit: true, notif: false, ctrlZ: false, haut: false } }
];

async function ouvrir(browser) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('dialog', d => d.accept());
  const site = await L.charger(page, nav, URL_V1, 'fictive', 'j-chiffres');
  await page.waitForFunction(() => Sim.ateliers.resultat && Sim.ateliers.resultat.ok);
  return { page, erreurs, site };
}
/** Le texte `x` (une chaîne, ou une expression pour un nombre qui dépend des réglages) dans `texte` : ce qui s'y lit, ou rien. */
const trouver = (texte, x) => (x instanceof RegExp ? ((texte.match(x) || [])[0] || null) : (texte.includes(x) ? x : null));
const sansNotifs = page => page.evaluate(() => document.querySelectorAll('#notifs .notif-fermer').forEach(b => b.click()));
const choisir = async (page, id) => { await page.locator(`#view-reglages [data-rs-choisir="${id}"]`).click(); await attendre(page, 200); };
const aideOuverte = page => page.locator('#page-aide').isVisible();
const texteAide = async page => L.net(await page.locator('#page-aide').innerText());
/** Ce que la section montre : le texte de la fiche, sans ce qui est caché (les autres sections, ce que lit le « ? ») ; les
 * blancs, insécables compris, ramenés à un. */
const texteSection = page => page.locator('#rg-modele').innerText().then(L.net);
const donnees = page => page.evaluate(() => JSON.stringify([document.getElementById('loadDelay').value, document.getElementById('shift').value,
  Sim.reglages.etat, Sim.ateliers.state, Sim.reponses ? Sim.reponses().seuils : null]));

/** Éteints ou allumés : les trois réglages cochés ou décochés à la souris, dans leur section. */
async function regler(page, allumes) {
  for (const [s, sel] of [['heures-sup', '[data-hs-actif]'], ['renforts', '[data-rf-actif]'], ['ordre', '[data-os-actif]']]) {
    await choisir(page, s);
    const c = page.locator('#rg-modele ' + sel);
    if ((await c.isChecked()) !== allumes) { await c.click(); await attendre(page, 350); }
    assert.equal(await c.isChecked(), allumes, s + ' : ' + (allumes ? 'coché' : 'décoché'));
  }
  await sansNotifs(page);
}

/**
 * 5. Tout ce qui se clique ou se remplit dans la section s'atteint à la souris : amené à l'écran, il a une taille et le
 * point en son milieu est à lui ; seules ont défilé des zones que la souris fait défiler (`overflow` auto ou scroll), et
 * jamais la fenêtre. Chaque zone revient ensuite où elle était.
 */
async function atteignable(page, ou) {
  const r = await page.evaluate(() => {
    const z = document.getElementById('view-reglages'), rate = [];
    const gestes = [...z.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, summary')]
      .filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden], [inert]'));
    const ancetres = e => { const l = []; for (let p = e.parentElement; p; p = p.parentElement) l.push(p); return l; };
    for (const e of gestes) {
      const nom = (e.textContent || e.getAttribute('aria-label') || e.name || e.outerHTML.slice(0, 60)).trim().slice(0, 60);
      const zones = ancetres(e).map(p => [p, p.scrollTop, p.scrollLeft]);
      e.scrollIntoView({ block: 'center', inline: 'center' });
      for (const [p, t, l] of zones) {
        const st = getComputedStyle(p), bouge = [p.scrollTop !== t ? st.overflowY : null, p.scrollLeft !== l ? st.overflowX : null].filter(Boolean);
        if (p === document.documentElement || p === document.body) { if (bouge.length) rate.push('la fenêtre défile pour : ' + nom); }
        else if (bouge.some(o => o !== 'auto' && o !== 'scroll')) rate.push('défilement que la souris ne fait pas (' + p.id + '.' + String(p.className).slice(0, 30) + ') pour : ' + nom);
      }
      const b = e.getBoundingClientRect();
      if (b.height < 1 || b.width < 1) rate.push('0 px : ' + nom);
      else {
        const h = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)));
        const a = h && (e.contains(h) || h.contains(e) || (e.closest('label') && e.closest('label') === h.closest('label')) || (e.labels && [...e.labels].some(x => x.contains(h))));
        if (!a) rate.push('couvert : ' + nom + ' par ' + (h ? h.tagName + '.' + String(h.className).slice(0, 40) : 'rien'));
      }
      for (const [p, t, l] of zones) { p.scrollTop = t; p.scrollLeft = l; }
    }
    return { n: gestes.length, rate };
  });
  assert.deepEqual(r.rate, [], ou + ' : tout s’atteint à la souris (' + r.n + ' gestes)');
  return r.n;
}

/** 2, 3, 4, 5. Une section : budget en haut et en bas de sa zone, un seul « ? », « Réglages avancés » à plat, la souris. */
async function uneSection(page, s, ou) {
  await choisir(page, s); await sansNotifs(page);
  const zone = page.locator('#rg-modele');
  for (const bout of ['haut', 'bas']) {
    await zone.evaluate((f, b) => { f.scrollTop = b === 'haut' ? 0 : f.scrollHeight; }, bout); await attendre(page, 120);
    const m = await L.mesurer(page, 'rg-simulation');
    assert.deepEqual(m.ecart, {}, ou + ' › ' + s + ', ' + bout + ' de sa zone : ' + L.dire('rg-simulation', m));
    assert.ok(m.detail.longues.length <= 1, ou + ' › ' + s + ' : une phrase d’explication au plus : ' + JSON.stringify(m.detail.longues));
  }
  await zone.evaluate(f => { f.scrollTop = 0; });
  const d = await page.evaluate(() => {
    const v = document.getElementById('view-reglages'), f = document.getElementById('rg-modele'), vu = e => e.getClientRects().length > 0 && e.checkVisibility();
    return { replis: [...v.querySelectorAll('details, summary, [aria-expanded]')].filter(vu).length,
      aides: [...document.querySelectorAll('#page-aide-btn')].filter(vu).length,
      fenetre: document.scrollingElement.scrollHeight - innerHeight, fiche: [getComputedStyle(f).overflowY, f.scrollHeight > f.clientHeight + 1],
      avances: [...f.querySelectorAll('.rs-avance')].filter(vu).map(a => [a.tagName, L_net(a.querySelector('h4') && a.querySelector('h4').textContent),
        getComputedStyle(a).borderTopStyle, a.querySelectorAll('input, select').length]) };
    function L_net(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  });
  assert.equal(d.replis, 0, ou + ' › ' + s + ' : rien ne se déplie dans la page');
  assert.equal(d.aides, 1, ou + ' › ' + s + ' : un seul « ? », celui de la page');
  assert.ok(d.fenetre <= 1, ou + ' › ' + s + ' : la fenêtre ne défile pas');
  assert.equal(d.fiche[0], 'auto', ou + ' › ' + s + ' : la section défile dans sa zone, si elle dépasse');
  for (const a of d.avances) {
    assert.deepEqual(a.slice(0, 3), ['SECTION', 'Réglages avancés', 'solid'], ou + ' › ' + s + ' : « Réglages avancés », un titre et un trait');
    assert.ok(a[3] >= 2 && a[3] <= 4, ou + ' › ' + s + ' : deux à quatre réglages avancés (' + a[3] + ')');
  }
  await atteignable(page, ou + ' › ' + s);
}

/** 1, 2. Ce que relevait (a) : à l'écran, ou derrière le « ? », sous le nom de la section ; l'aide suit la section. */
async function tableau(page, etat) {
  const vus = [];
  for (const s of SECTIONS) {
    await choisir(page, s);
    const ecran = await texteSection(page);
    await page.locator('#page-aide-btn').click(); await attendre(page, 200);
    assert.equal(await aideOuverte(page), true, s + ' : le « ? » s’ouvre');
    const aide = await texteAide(page);
    const tete = await page.locator('#page-aide [data-aide-de="reglages"] > h3').allTextContents();
    // L'aide de la section d'abord, sous son nom ; celle de la page ensuite. Une section sans aide n'a que celle de la page.
    if (tete.length) assert.deepEqual(tete.map(L.net), [NOMS[s]], s + ' : l’aide de la section, sous son nom');
    const iSection = aide.indexOf(NOMS[s] + ' '), iPage = aide.indexOf('La page ');
    assert.ok(iPage > 0, s + ' : l’aide de la page suit');
    if (tete.length) assert.ok(iSection >= 0 && iSection < iPage, s + ' : la section avant la page');
    for (const x of PAGE.aide) assert.ok(aide.slice(iPage).includes(x), s + ' : derrière le « ? » de la page : ' + x);
    for (const t of TABLEAU.filter(t => t.s === s && (!t.etat || t.etat === etat))) {
      const page = t.page && trouver(ecran, t.page);
      if (t.page) assert.ok(page, s + ' (' + etat + ') : à l’écran : « ' + t.page + ' » — ' + ecran.slice(0, 600));
      if (t.aide) {
        const zoneSection = tete.length ? aide.slice(iSection, iPage) : '', entiere = trouver(zoneSection, t.aide);
        assert.ok(entiere, s + ' (' + etat + ') : derrière le « ? », sous le nom de la section : « ' + t.aide + ' »');
        if (t.sous) assert.ok(zoneSection.indexOf(t.sous) >= 0 && zoneSection.indexOf(t.sous) < zoneSection.indexOf(entiere), s + ' : sous « ' + t.sous + ' »');
        if (t.page) assert.ok(nMots(page) < 12 && nMots(entiere) >= 12, s + ' : le bout gardé tient en moins de douze mots, la phrase entière derrière le « ? »');
      }
      vus.push(t);
    }
    // Une autre section, le « ? » ouvert : il la suit ; puis il se ferme.
    const autre = SECTIONS[(SECTIONS.indexOf(s) + 1) % SECTIONS.length];
    await choisir(page, autre);
    assert.equal(await aideOuverte(page), true, s + ' → ' + autre + ' : le « ? » reste ouvert');
    const t2 = await page.locator('#page-aide [data-aide-de="reglages"] > h3').allTextContents();
    assert.ok(!t2.length || L.net(t2[0]) === NOMS[autre], s + ' → ' + autre + ' : le « ? » suit la section (' + t2.join(' / ') + ')');
    await page.locator('#page-aide-btn').click(); await attendre(page, 150);
    assert.equal(await aideOuverte(page), false);
  }
  return vus.length;
}

/** 1. Le sale de la veille, venu de la journée d'avant (une liste de vols) : sa phrase coupée, entière derrière le « ? ». */
async function saleDeLaVeille(page) {
  const avant = await page.evaluate(() => JSON.stringify(Sim.ateliers.state.materiel.saleInitial ?? null));
  await page.evaluate(() => Sim.ateliers.changer(() => { Sim.ateliers.state.materiel.saleInitial = [{ vol: 'NO1', cie: 'NORD', unites: 40 }, { vol: 'SU1', cie: 'SUD', unites: 25 }]; }, ''));
  await attendre(page, 400); await choisir(page, 'retours');
  const ecran = await texteSection(page);
  assert.ok(ecran.includes('2 vols de la journée d’avant…'), 'le sale de la veille : sa phrase coupée — ' + ecran);
  assert.ok(ecran.includes('Une saisie les remplace par un nombre.'), 'la suite reste');
  await page.locator('#page-aide-btn').click(); await attendre(page, 200);
  assert.ok((await texteAide(page)).includes('2 vols de la journée d’avant (65 u), chacun lavé à la durée de sa compagnie.'), 'entière derrière le « ? »');
  await page.locator('#page-aide-btn').click(); await attendre(page, 100);
  const m = await L.mesurer(page, 'rg-simulation');
  assert.deepEqual(m.ecart, {}, 'le sale de la veille : ' + L.dire('rg-simulation', m));
  await page.evaluate(a => Sim.ateliers.changer(() => { const m = Sim.ateliers.state.materiel, v = JSON.parse(a); if (v === null) delete m.saleInitial; else m.saleInitial = v; }, ''), avant);
  await attendre(page, 300);
}

/** 6. Un geste, sur une page neuve : ce qu'il écrit, et ce qui le défait. */
async function geste(browser, g) {
  const essai = async () => {
    const o = await ouvrir(browser), { page } = o;
    await nav.aller(page, 'rg-simulation'); await attendre(page, 400);
    if (g.allumer) { await page.evaluate(() => Sim.reglages.changer(() => { Sim.reglages.etat.renforts = { ...(Sim.reglages.etat.renforts || {}), actif: true }; }, '')); await attendre(page, 400); }
    await sansNotifs(page);
    o.faire = async () => {
      await choisir(page, g.s);
      const el = page.locator('#rg-modele ' + g.sel).first(); await el.scrollIntoViewIfNeeded();
      if (g.v !== undefined) { await el.click(); await el.fill(g.v); await el.press('Tab'); }
      else if (g.choisir) await el.selectOption(g.choisir);
      else if (g.touche) { await el.focus(); await el.press(g.touche); }
      else await el.click();
      await attendre(page, 450); await page.evaluate(() => document.activeElement && document.activeElement.blur());
    };
    return o;
  };
  const r = {};
  {
    const o = await essai(), { page } = o;
    const a = await donnees(page); await o.faire(); const e = await donnees(page);
    r.ecrit = e !== a; r.notif = await page.locator('#notifs .notif .notif-annuler').count() > 0;
    await page.keyboard.press('Control+z'); await attendre(page, 450); r.ctrlZ = (await donnees(page)) === a;
    if (r.ctrlZ) { await page.keyboard.press('Control+Shift+z'); await attendre(page, 450); r.ctrlMajZ = (await donnees(page)) === e; }
    const haut = page.locator('#btn-annuler');
    if (await haut.isEnabled() && (await donnees(page)) !== a) { await haut.click(); await attendre(page, 450); r.haut = (await donnees(page)) === a; } else r.haut = (await donnees(page)) === a && r.ctrlZ;
    assert.deepEqual(o.erreurs, [], g.sel + ' : aucune erreur de page');
    await o.site.effacer(); await page.close();
  }
  if (r.notif) {
    const o = await essai(), { page } = o;
    const a = await donnees(page); await o.faire();
    await page.locator('#notifs .notif .notif-annuler').last().click(); await attendre(page, 450);
    r.viaNotif = (await donnees(page)) === a;
    await o.site.effacer(); await page.close();
  }
  assert.deepEqual(r, g.attendu, g.s + ' › ' + g.sel + ' : il s’écrit et se défait comme à la base (40a9df6)');
}

/** 7. La lecture seule : basculée sur « Réglages », la page se ferme, son « ? » aussi ; rien ne la rouvre. */
async function lectureSeule(page) {
  await nav.aller(page, 'rg-simulation'); await attendre(page, 300); await choisir(page, 'seuils');
  await page.locator('#page-aide-btn').click(); await attendre(page, 200);
  const d0 = await donnees(page);
  await page.locator('#btn-lecture-seule').click(); await attendre(page, 400);
  assert.equal(await page.evaluate(() => document.body.dataset.sous), 'j-chiffres', 'la page « Réglages » se ferme');
  assert.equal(await aideOuverte(page), false, 'son « ? » aussi');
  await page.evaluate(() => { const b = document.createElement('button'); b.id = 'ls-lien'; b.dataset.page = 'rg-simulation'; b.textContent = 'un lien'; document.getElementById('view-title').after(b); });
  await page.locator('#ls-lien').click(); await attendre(page, 200);
  assert.equal(await page.evaluate(() => document.body.dataset.sous), 'j-chiffres', 'un lien ne la rouvre pas');
  assert.equal(L.net(await page.evaluate(() => [...document.querySelectorAll('#notifs .notif .notif-texte')].map(n => n.textContent).pop())),
    'Paramétrage verrouillé : « Réglages de la simulation » ne s’ouvre pas en lecture seule.', 'la page le dit');
  await page.evaluate(() => document.getElementById('ls-lien').remove());
  assert.equal(await page.locator('#menu [data-entree="rg-simulation"]').count(), 0, 'le menu ne la propose plus');
  assert.equal(await donnees(page), d0, 'aucune donnée ne bouge');
  await page.locator('#btn-lecture-seule').click(); await attendre(page, 300);
  await sansNotifs(page);
}

async function principal() {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--no-zygote', '--single-process'] } : {}) });
  try {
    const { page, erreurs, site } = await ouvrir(browser);
    // 8. Le résultat d'une journée.
    assert.equal(empreinte(JSON.parse(await page.evaluate(() => JSON.stringify(Sim.ateliers.resultat)))), BASE_40A9DF6, 'le résultat de la journée est celui de 40a9df6');
    await nav.aller(page, 'rg-simulation'); await attendre(page, 300); await sansNotifs(page);
    assert.deepEqual(await page.locator('#view-reglages [data-rs-choisir]').evaluateAll(bs => bs.map(b => b.dataset.rsChoisir)), SECTIONS, 'les dix sections');
    assert.equal(L.net(await page.locator('#view-intro').innerText()), PAGE.phrase, 'la phrase de la page');
    assert.ok(nMots(PAGE.phrase) < 12);
    let vus = 0;
    for (const [etat, allumes] of [['eteints', false], ['allumes', true]]) {
      await regler(page, allumes);
      for (const s of SECTIONS) await uneSection(page, s, etat);
      vus += await tableau(page, etat);
    }
    assert.ok(vus >= TABLEAU.length, vus + ' choses retrouvées');
    await regler(page, false);
    await saleDeLaVeille(page);
    await lectureSeule(page);
    assert.deepEqual(erreurs, [], 'aucune erreur de page');
    await site.effacer(); await page.close();
    for (const g of COMME_AVANT) await geste(browser, g);
    console.log('reglages-sections-browser : ok (' + vus + ' choses du relevé retrouvées, ' + COMME_AVANT.length + ' gestes comme avant)');
  } finally { await browser.close(); }
}
principal().catch(e => { console.error(e); process.exit(1); });
