/* Un export « Flights » fictif, de taille réaliste (évolution 30 a) : un même vol y revient sur vingt à trente lignes, une
 * par prestation, avec des colonnes que l'import ne lit pas (article, prix, montant, remarque). Vingt mille lignes par
 * mois, comme un export de l'ERP. Tout est inventé : compagnies, vols, livraisons, quantités, prix. Le même appel rend
 * toujours les mêmes lignes (un tirage à graine fixe). */
const TETE = ['Date', 'Delivery No', 'Flight No', 'ICAO', 'ETD', 'Statut', 'Guest type', 'Guest qty', 'Article', 'Unit price', 'Amount', 'Remark'];
/** Les compagnies fictives : leur code, le préfixe de leurs vols. */
const COMPAGNIES = [['NRD', 'NR'], ['SDX', 'SU'], ['ESQ', 'ES'], ['OUX', 'OU']];
const TYPES = [['ECONOMY', 60, 180, 1], ['CREW', 4, 8, 1], ['BUSINESS', 4, 24, 0.5], ['PREMIUM', 8, 30, 0.35], ['ECO SPML', 1, 6, 0.3]];
/**
 * Ce qui ne doit jamais ressortir d'un enregistrement : les noms des colonnes non lues, et la marque de leurs valeurs. Un
 * prix finit par « .77 », un montant par « .33 », et le nombre s'arrête là (évolution 48 a) : la marque ne prend pas
 * « .77 » suivi d'un chiffre, comme les millisecondes d'un instant (« …:23.774Z », l'heure de l'import), qui la
 * faisaient trouver sans raison 2 fois sur 100.
 */
const INTERDITS = /unit price|amount|remark|article|remarque|\d\.77(?!\d)|\d\.33(?!\d)/i;

/** Un tirage reproductible (mulberry32). */
function tirage(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const deux = n => String(n).padStart(2, '0');
const jourApres = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const dateFr = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);

/**
 * Les lignes d'un export fictif, en-têtes en première ligne.
 * @param {{mois?:number, parMois?:number, debut?:string, graine?:number}} [o]  le nombre de mois (trente jours chacun), de
 *   lignes par mois, le premier jour (AAAA-MM-JJ)
 */
function lignes({ mois = 1, parMois = 20000, debut = '2031-03-01', graine = 7 } = {}) {
  const h = tirage(graine), entre = (a, b) => a + Math.floor(h() * (b - a + 1)), out = [TETE];
  const jours = mois * 30;
  let livraison = 0;
  for (let j = 0; j < jours; j++) {
    // Chaque mois a exactement ses lignes : le jour prend sa part, à l'unité près.
    const date = dateFr(jourApres(debut, j)), numero = new Map(), parJour = Math.floor((j % 30 + 1) * parMois / 30) - Math.floor((j % 30) * parMois / 30);
    for (let dansLeJour = 0; dansLeJour < parJour;) {
      const [icao, prefixe] = COMPAGNIES[entre(0, COMPAGNIES.length - 1)];
      const n = (numero.get(icao) || 100) + 1; numero.set(icao, n);
      // Une livraison sur quarante reprend le numéro de vol d'avant : le même vol, deux fois le même jour.
      const vol = prefixe + ' ' + (livraison % 40 === 39 ? n - 1 : n), minutes = 300 + 5 * entre(0, 216);
      const statut = livraison % 25 === 24 ? 'Cancelled' : 'Delivered', no = 'L' + String(++livraison).padStart(7, '0');
      const types = TYPES.filter(t => h() < t[3]).map(([type, a, b]) => [type, entre(a, b)]);
      const prestations = Math.min(entre(20, 30), parJour - dansLeJour);
      for (let k = 0; k < prestations; k++) {
        const [type, qte] = types[k % types.length];
        out.push([date, no, vol, icao, deux(Math.floor(minutes / 60)) + ':' + deux(minutes % 60), statut, type, qte,
          'Article fictif ' + (k + 1), entre(1, 90) + '.77', entre(100, 9000) + '.33', 'remarque fictive ' + entre(1, 500)]);
      }
      dansLeJour += prestations;
    }
  }
  return out;
}

/** Les mêmes lignes, en CSV : la page lit aussi l'export de l'ERP en CSV, aux mêmes colonnes. */
const csv = l => l.map(r => r.join(',')).join('\n') + '\n';

module.exports = { TETE, COMPAGNIES, INTERDITS, lignes, csv };
