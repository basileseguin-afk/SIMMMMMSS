/* ==========================================================================
 *  LES HORAIRES DES VOLS SE GARDENT (version 1, évolution 38 — PROMPT 45f)
 *
 *  « Réglages › Horaires des vols » règle deux valeurs : le décalage de tous
 *  les vols (« Décaler tous les vols ») et le délai de chargement (« Repas
 *  prêts combien de minutes avant le départ ? »). Jusqu'ici, elles ne valaient
 *  que le temps de la page : un rechargement ou une restauration les remettait
 *  à leur défaut, sans rien dire.
 *
 *  Elles se gardent dans une entrée à elles, « ory-horaires-vols-v1 », dans son
 *  enveloppe (schéma, version), comme les seuils d'alerte et les couleurs des
 *  compagnies :
 *
 *      { "schema": "ory-horaires-vols", "version": 1, "decalage": 10, "delaiChargement": 50 }
 *
 *  - L'entrée n'existe que si les horaires ne sont pas à leurs défauts (aucun
 *    décalage, repas prêts 45 min avant le départ) : un navigateur qui n'y a
 *    jamais touché, et son fichier de sauvegarde, restent ceux d'avant, à
 *    l'octet près. Revenir aux défauts la retire.
 *  - Elle est validée avant d'être lue : un décalage de −60 à +60 min, par pas
 *    de 5 (le pas du curseur) ; un délai de 10 à 720 min, entier (le champ ; 120 au plus avant l'évolution 52).
 *    Une entrée invalide refuse la sauvegarde entière à la restauration ;
 *    abîmée dans le navigateur, elle se lit comme les défauts, et l'erreur se
 *    dit (`lire`).
 *  - Ses noms sont ceux du calcul (`decalage`, `delaiChargement` : les options
 *    de moteur/periode.js) ; la page les tient dans `CFG.shift` et
 *    `CFG.loadDelay` (sim.js).
 *
 *  Le point de « Contrôles » (`point`) : un décalage qui n'est pas nul se voit
 *  sans ouvrir « Réglages » (charte, règle 23 : un décalage restauré avec un
 *  fichier ne passe pas inaperçu). Une information : il ne compte pas parmi les
 *  points à corriger.
 *
 *  Tout est pur, et se teste en Node (tests/horaires-vols.test.cjs).
 * ==========================================================================*/
(function (root) {
  'use strict';

  const CLE = 'ory-horaires-vols-v1', SCHEMA = 'ory-horaires-vols', VERSION = 1;
  /** Le nom de l'entrée, tel que la restauration le dit. */
  const NOM = 'horaires des vols';
  const DEFAUTS = Object.freeze({ decalage: 0, delaiChargement: 45 });
  /** Les bornes des deux champs de la page (index.html) : le curseur et le champ du délai. */
  const DECALAGE = Object.freeze({ min: -60, max: 60, pas: 5 });
  // Le délai va jusqu'à 12 heures (évolution 52 a) : une unité qui veut ses repas prêts plusieurs heures avant le départ.
  const DELAI = Object.freeze({ min: 10, max: 720 });

  const refus = m => new Error(NOM + ' : ' + m);

  /**
   * Des horaires valides, ou une erreur qui dit quoi corriger.
   * @param {{decalage:number, delaiChargement:number}} h
   * @returns {{decalage:number, delaiChargement:number}}
   */
  function valider(h) {
    if (!h || typeof h !== 'object' || Array.isArray(h)) throw refus('les horaires manquent.');
    const { decalage, delaiChargement } = h;
    if (!Number.isInteger(decalage) || decalage < DECALAGE.min || decalage > DECALAGE.max || decalage % DECALAGE.pas !== 0)
      throw refus('le décalage doit aller de ' + direDecalage(DECALAGE.min) + ' à ' + direDecalage(DECALAGE.max) + ', par pas de ' + DECALAGE.pas + ' min.');
    if (!Number.isInteger(delaiChargement) || delaiChargement < DELAI.min || delaiChargement > DELAI.max)
      throw refus('les repas doivent être prêts de ' + DELAI.min + ' à ' + DELAI.max + ' minutes avant le départ, en minutes entières.');
    return { decalage, delaiChargement };
  }

  /** Les horaires sont-ils à leurs défauts ? */
  const estDefaut = h => !!h && h.decalage === DEFAUTS.decalage && h.delaiChargement === DEFAUTS.delaiChargement;

  /** L'entrée gardée : les horaires validés, dans leur enveloppe. */
  function enveloppe(h) {
    const v = valider(h);
    return { schema: SCHEMA, version: VERSION, decalage: v.decalage, delaiChargement: v.delaiChargement };
  }

  /** Les horaires d'une entrée (celle du navigateur, ou celle d'un fichier de sauvegarde) ; une entrée invalide lève une erreur. */
  function lireEnveloppe(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x) || x.schema !== SCHEMA) throw refus('ce n’est pas un réglage « ' + SCHEMA + ' ».');
    if (x.version !== VERSION) throw refus('version ' + x.version + ' inconnue (' + VERSION + ' attendue).');
    for (const k of Object.keys(x)) if (!['schema', 'version', 'decalage', 'delaiChargement'].includes(k)) throw refus('champ inconnu « ' + k + ' ».');
    return valider({ decalage: x.decalage, delaiChargement: x.delaiChargement });
  }

  /**
   * Les horaires gardés dans ce navigateur : { horaires, erreur, abimee }. Sans entrée : les défauts. Une entrée
   * illisible ou invalide : les défauts aussi, `erreur` dit pourquoi, `abimee` est vrai.
   */
  function lire(stockage) {
    let brut = null;
    try { brut = stockage ? stockage.getItem(CLE) : null; } catch (e) { brut = null; }
    if (brut === null || brut === undefined) return { horaires: { ...DEFAUTS }, erreur: null, abimee: false };
    try { return { horaires: lireEnveloppe(JSON.parse(brut)), erreur: null, abimee: false }; }
    catch (err) { return { horaires: { ...DEFAUTS }, erreur: err.message, abimee: true }; }
  }

  /**
   * Garde les horaires : aux défauts, l'entrée est retirée ; sinon, elle est écrite. Des horaires invalides lèvent une
   * erreur, et rien n'est écrit. Rend l'entrée écrite, ou null.
   */
  function ecrire(stockage, h) {
    const env = enveloppe(h);
    if (estDefaut(env)) { stockage.removeItem(CLE); return null; }
    stockage.setItem(CLE, JSON.stringify(env));
    return env;
  }

  /** « +10 min », « −5 min », « 0 min » : un décalage, signé (le signe moins typographique). */
  const direDecalage = d => (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d) + ' min';

  /**
   * Le point de « Contrôles » d'un décalage qui n'est pas nul : une information, « Les vols sont décalés de +N min. »,
   * avec un bouton vers « Réglages › Horaires des vols ». Sans décalage : rien.
   * @returns {{niveau:string, cle:string, titre:string, page:string, lieu:string, bouton:string}|null}
   */
  function point(h) {
    const d = h && Number.isInteger(h.decalage) ? h.decalage : 0;
    if (!d) return null;
    return { niveau: 'information', cle: 'decalage', titre: 'Les vols sont décalés de ' + direDecalage(d) + '.',
      page: 'rg-simulation', lieu: 'horaires', bouton: 'Voir dans Réglages › Horaires des vols' };
  }

  /**
   * Évolution 43 (b) : le point de « Contrôles » de « Repas prêts combien de minutes avant le départ ? » qui ne vaut pas
   * 45 min (`DEFAUTS`) : une information, avec les mots du champ, et un bouton vers « Réglages › Horaires des vols », sur
   * ce champ (`champ`). À 45 min : rien.
   * @returns {{niveau:string, cle:string, titre:string, page:string, lieu:string, champ:string, bouton:string}|null}
   */
  function pointDelai(h) {
    const d = h && Number.isInteger(h.delaiChargement) ? h.delaiChargement : DEFAUTS.delaiChargement;
    if (d === DEFAUTS.delaiChargement) return null;
    return { niveau: 'information', cle: 'delai', titre: 'Repas prêts ' + d + ' min avant le départ, au lieu de ' + DEFAUTS.delaiChargement + '.',
      page: 'rg-simulation', lieu: 'horaires', champ: 'delai', bouton: 'Voir dans Réglages › Horaires des vols' };
  }

  const api = { CLE, SCHEMA, VERSION, NOM, DEFAUTS, DECALAGE, DELAI, valider, estDefaut, enveloppe, lireEnveloppe, lire, ecrire, direDecalage, point, pointDelai };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OrlyHorairesVols = api;
})(typeof window !== 'undefined' ? window : globalThis);
