// Proposition automatique des diamètres, pour éviter les erreurs de saisie :
// - la perce du tube, d'après le type de flûte et la note voulue ;
// - le diamètre de chaque trou, choisi parmi « Mes forets » pour que tous les trous se placent et sonnent bien.
// Tout reste modifiable ensuite : ce n'est qu'une proposition.

import { constantes } from '../config/constantes.js';
import { typesFlutes, taillesMain } from '../config/types-flutes.js';
import { forets as foretsParDefaut } from '../config/forets.js';
import { calculerFlute } from './calcul.js';
import { frequenceNote } from './formules.js';

/**
 * Perce proposée (mm) pour un type de flûte et une fondamentale.
 * On part de la flûte de référence du type (config/types-flutes.js) et on l'agrandit pour une note plus grave,
 * on la rétrécit pour une note plus aiguë : perce = perce_réf × (f_réf / f) ^ exposantPerce, arrondie au pas.
 * fondamentale : en demi-tons depuis le La du diapason (comme pour calculerFlute).
 */
export function proposerPerce(nomType, fondamentale, diapason = 440, k = constantes) {
  const type = typesFlutes[nomType];
  if (!type) throw new Error(`Type de flûte inconnu : ${nomType}`);
  const f = frequenceNote(fondamentale, diapason);
  const { diametre, frequence } = type.perceReference;
  const brute = diametre * (frequence / f) ** k.exposantPerce;
  return Math.round(brute / k.pasPerce) * k.pasPerce;
}

/**
 * Diamètres de trous proposés pour les paramètres donnés (mêmes paramètres que calculerFlute ;
 * les diamètres déjà saisis servent seulement de point de départ).
 * Chaque trou prend un foret de la liste, entre les limites du rapport trou/perce du type et la taille d'un doigt.
 * On essaie, trou après trou, tous les forets possibles et on garde celui qui donne le moins de défauts
 * (trou impossible, coupure, écart des doigts), en préférant le rapport trou/perce conseillé du type.
 * Renvoie { diametres, resultat } : resultat est le calcul complet avec ces diamètres.
 */
export function proposerDiametres(parametres, k = constantes, forets = foretsParDefaut) {
  const type = typesFlutes[parametres.type];
  if (!type) throw new Error(`Type de flûte inconnu : ${parametres.type}`);
  const liste = [...new Set(forets)].filter((d) => d > 0).sort((a, b) => a - b);
  if (!liste.length) throw new Error('La liste des forets est vide (config/forets.js).');

  const calculer = (diametres) => calculerFlute({ ...parametres, diametresTrous: diametres }, k);

  // Deux points de départ : le rapport trou/perce conseillé du type, et les diamètres saisis arrondis au foret.
  // On affine chacun, puis on garde le meilleur.
  const depart = calculer(parametres.diametresTrous);
  const departs = [
    depart.trous.map((t) => foretLePlusProche(liste, type.rapportTrouPerce.conseille * t.perceLocale)),
    parametres.diametresTrous.map((d) => foretLePlusProche(liste, d)),
  ];
  let meilleur = null;
  for (const d of departs) {
    const essai = affiner(d, calculer, liste, type, parametres.main, k);
    if (!meilleur || essai.score < meilleur.score) meilleur = essai;
  }
  const { diametres, resultat } = meilleur;
  return { diametres, resultat };
}

// Essaie, trou après trou, tous les forets permis et garde chaque changement qui baisse la note de défauts.
function affiner(depart, calculer, liste, type, main, k) {
  let diametres = depart;
  let resultat = calculer(diametres);
  let meilleurScore = score(resultat, type, main, k);
  for (let passe = 0; passe < k.passesProposition; passe++) {
    let change = false;
    for (let i = 0; i < diametres.length; i++) {
      for (const d of foretsPermis(liste, resultat.trous[i].perceLocale, type, k)) {
        if (d === diametres[i]) continue;
        const essai = diametres.map((x, j) => (j === i ? d : x));
        const r = calculer(essai);
        const s = score(r, type, main, k);
        if (s < meilleurScore - 1e-9) {
          diametres = essai; resultat = r; meilleurScore = s; change = true;
        }
      }
    }
    if (!change) break;
  }
  return { diametres, resultat, score: meilleurScore };
}

// Forets utilisables pour un trou : dans les limites du rapport trou/perce du type, et pas plus gros qu'un doigt.
function foretsPermis(liste, perceLocale, type, k) {
  const min = type.rapportTrouPerce.min * perceLocale;
  const max = Math.min(type.rapportTrouPerce.max * perceLocale, k.diametreMaxDoigt);
  const permis = liste.filter((d) => d >= min && d <= max);
  // Si aucun foret ne rentre dans les limites, on garde le plus proche pour pouvoir proposer quelque chose.
  return permis.length ? permis : [foretLePlusProche(liste, Math.min(max, Math.max(min, (min + max) / 2)))];
}

function foretLePlusProche(liste, valeur) {
  return liste.reduce((meilleur, d) => (Math.abs(d - valeur) < Math.abs(meilleur - valeur) ? d : meilleur));
}

// Note de défauts d'un calcul : 0 = parfait. Les poids sont dans config/constantes.js.
function score(r, type, main, k) {
  const ecartMain = typeof main === 'number' ? main : taillesMain[main ?? 'moyenne'];
  let s = 0;
  for (const t of r.trous) {
    if (t.impossible || t.diametreMinimal !== undefined) s += k.poidsTrouImpossible;
    if (type.controleCoupure) {
      s += k.poidsCoupure * Math.max(0, t.rapportCoupure - k.seuilCoupureOrange);
      s += k.poidsCoupureRouge * Math.max(0, t.rapportCoupure - 1);
    }
    if (t.ecartTrouDessus !== null) {
      s += k.poidsMain * Math.max(0, t.ecartTrouDessus - k.seuilMainOrange * ecartMain);
      s += k.poidsMainRouge * Math.max(0, t.ecartTrouDessus - ecartMain);
    }
    s += k.poidsRapportConseille * Math.abs(t.diametre / t.perceLocale - type.rapportTrouPerce.conseille);
  }
  return s;
}
