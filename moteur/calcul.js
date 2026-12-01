// Calcul complet d'une flûte : positions des trous, longueur du tube, contrôles de jouabilité.
// Reproduit reference/engine.py (version corrigée de Flutomat : le trou qui sonne n'est jamais compté comme fermé).

import { constantes } from '../config/constantes.js';
import { typesFlutes, taillesMain } from '../config/types-flutes.js';
import { gammes } from '../config/gammes.js';
import {
  vitesseDuSon, frequenceNote, longueurAcoustique, correctionBout, diametreEquivalentFenetre,
  correctionEmbouchure, hauteurCheminee, correctionTrouFerme, resoudrePosition, frequenceCoupure, perceA,
} from './formules.js';

const ORDRE_STATUT = { vert: 0, orange: 1, rouge: 2 };
// Nombre au format français : 27.84 → « 27,8 ».
const fr = (x, decimales = 1) => x.toFixed(decimales).replace('.', ',');
const pire = (a, b) => (ORDRE_STATUT[b] > ORDRE_STATUT[a] ? b : a);

/**
 * Calcule une flûte.
 * parametres = {
 *   type: 'whistle' | 'naf' | 'irlandaise' | 'baroque' | 'fifre' | 'bambou',
 *   diapason: 440, temperature: 20 (°C),
 *   fondamentale: note de la flûte tous trous bouchés, en demi-tons depuis le La du diapason (Ré5 = 5, Ré4 = -7),
 *   gamme: (facultatif) nom d'une gamme de config/gammes.js ; sinon la gamme par défaut du type,
 *   notesTrous: (facultatif, prioritaire sur gamme) note de chaque trou, du bas vers le haut, en demi-tons depuis le La
 *               (gamme libre ; des valeurs décimales donnent des quarts de ton),
 *   diametresTrous: [mm, du trou le plus bas au plus haut],
 *   perce: diamètre en mm, ou liste de points [[position depuis l'embouchure, diamètre], ...],
 *   paroi: épaisseur en mm,
 *   embouchure: { diametre } ou { longueur, largeur } (fenêtre),
 *   main: 'petite' | 'moyenne' | 'grande' ou un écart max en mm (défaut : 'moyenne'),
 * }
 */
export function calculerFlute(parametres, k = constantes) {
  const type = typesFlutes[parametres.type];
  if (!type) throw new Error(`Type de flûte inconnu : ${parametres.type}`);

  const diapason = parametres.diapason ?? 440;
  const temperature = parametres.temperature ?? 20;
  const { perce, paroi } = parametres;
  const diametres = parametres.diametresTrous;
  const nbTrous = diametres.length;
  const notes = parametres.notesTrous ?? notesDeLaGamme(parametres.gamme ?? type.gammeParDefaut, parametres.fondamentale, nbTrous);
  if (notes.length !== nbTrous) throw new Error('Il faut une note par trou.');

  const c = vitesseDuSon(temperature, k);
  const f0 = frequenceNote(parametres.fondamentale, diapason);
  const frequences = notes.map((n) => frequenceNote(n, diapason));

  const emb = parametres.embouchure;
  const de = emb.diametre ?? diametreEquivalentFenetre(emb.longueur, emb.largeur);
  const cEmb = correctionEmbouchure(perceA(perce, 0), de, paroi, k);
  const te = diametres.map((d) => hauteurCheminee(paroi, d, k));
  const cBout = correctionBout(perceA(perce, Infinity), k);
  const L0 = longueurAcoustique(c, f0);

  // Calcul itératif : la perce lue à chaque trou dépend de sa position (utile pour le bambou).
  let positions = null;
  let resultat;
  for (let passe = 0; passe < k.iterationsMax; passe++) {
    resultat = placerTrous({ positions, perce, paroi, diametres, frequences, te, c, L0, cEmb, k });
    const nouvelles = resultat.positions;
    const stable = positions && Math.max(...nouvelles.map((x, i) => Math.abs(x - positions[i]))) < k.toleranceIteration;
    positions = nouvelles;
    if (stable) break;
  }

  const { perces, bout } = resultat;
  const longueurTube = bout - cBout;
  const ecartMain = typeof parametres.main === 'number' ? parametres.main : taillesMain[parametres.main ?? 'moyenne'];

  const trous = positions.map((x, i) => {
    const d = diametres[i];
    const b = perces[i];
    const dessous = i === 0 ? bout : positions[i - 1];
    const fc = frequenceCoupure(c, d, b, dessous - x, te[i]);
    const ecartDessus = i + 1 < nbTrous ? x - positions[i + 1] : null;
    const trou = {
      numero: i + 1,
      demiTons: notes[i],
      frequence: frequences[i],
      diametre: d,
      perceLocale: b,
      positionEmbouchure: x,
      positionBas: longueurTube - x,
      ecartTrouDessus: ecartDessus,
      frequenceCoupure: fc,
      rapportCoupure: (2 * frequences[i]) / fc,
      statut: 'vert',
      messages: [],
    };
    const alerte = (statut, message) => { trou.statut = pire(trou.statut, statut); trou.messages.push(message); };

    if (resultat.diametresMinimaux[i] !== null) {
      trou.diametreMinimal = resultat.diametresMinimaux[i];
      alerte('rouge', `Trou trop petit : il remonte trop haut et empêche le trou ${i + 2} de sonner. Il faut au moins ${fr(Math.ceil(trou.diametreMinimal * 10) / 10, 1)} mm.`);
    }
    if (resultat.impossibles[i]) {
      trou.impossible = true;
      alerte('rouge', i === 0
        ? 'Impossible de placer ce trou : vérifier la note et la fondamentale.'
        : `Impossible de placer ce trou avec le trou ${i} actuel : position seulement indicative.`);
    }
    const rapport = d / b;
    if (rapport < type.rapportTrouPerce.min || rapport > type.rapportTrouPerce.max) {
      alerte('orange', `Rapport trou/perce de ${fr(rapport, 2)}, hors des limites conseillées (${fr(type.rapportTrouPerce.min, 2)} à ${fr(type.rapportTrouPerce.max, 2)}).`);
    }
    if (type.controleCoupure) {
      if (trou.rapportCoupure > 1) alerte('rouge', 'Note du 2e registre au-dessus de la fréquence de coupure.');
      else if (trou.rapportCoupure > k.seuilCoupureOrange) alerte('orange', 'Note du 2e registre proche de la fréquence de coupure.');
    }
    if (ecartDessus !== null) {
      if (ecartDessus > ecartMain) alerte('rouge', `Écart de ${fr(ecartDessus, 1)} mm avec le trou du dessus, plus que la main (${ecartMain} mm).`);
      else if (ecartDessus > k.seuilMainOrange * ecartMain) alerte('orange', `Écart de ${fr(ecartDessus, 1)} mm avec le trou du dessus, proche de la limite de la main.`);
    }
    return trou;
  });

  return {
    vitesseSon: c / 1000,
    frequenceFondamentale: f0,
    correctionEmbouchure: cEmb,
    correctionBout: cBout,
    longueurTube,
    statut: trous.reduce((s, t) => pire(s, t.statut), 'vert'),
    trous,
  };
}

// Notes des trous d'après une gamme de la bibliothèque.
export function notesDeLaGamme(nomGamme, fondamentale, nbTrous) {
  const gamme = gammes[nomGamme];
  if (!gamme) throw new Error(`Gamme inconnue : ${nomGamme}`);
  if (gamme.intervalles.length < nbTrous) {
    throw new Error(`La gamme « ${gamme.libelle} » n'a que ${gamme.intervalles.length} notes pour ${nbTrous} trous.`);
  }
  return gamme.intervalles.slice(0, nbTrous).map((i) => fondamentale + i);
}

// Un passage de placement des trous, du bas vers le haut.
// Si un trou ne peut pas être placé, c'est que le trou juste en dessous est trop petit : il est remonté
// au-dessus de l'endroit où la note suivante doit sonner. On calcule alors le diamètre minimal de ce trou du dessous.
function placerTrous({ positions, perce, paroi, diametres, frequences, te, c, L0, cEmb, k }) {
  const n = diametres.length;
  const perces = diametres.map((_, i) => perceA(perce, positions ? positions[i] : k.positionDepartPerce));
  const cFermes = diametres.map((d, i) => correctionTrouFerme(paroi, d, perces[i], k));
  const somme = (debut) => cFermes.slice(debut).reduce((a, b) => a + b, 0);
  const K = (i, d) => hauteurCheminee(paroi, d, k) * (perces[i] / d) ** 2;

  // Bout effectif (tous trous fermés), mesuré depuis l'embouchure.
  const bout = L0 - cEmb - somme(0);
  const nouvelles = [];
  const longueurs = [];
  const diametresMinimaux = Array(n).fill(null);
  const impossibles = Array(n).fill(false);
  let P = bout;
  for (let i = 0; i < n; i++) {
    // Seuls les trous au-dessus du trou qui sonne sont fermés (défaut de Flutomat corrigé).
    const L = longueurAcoustique(c, frequences[i]) - cEmb - somme(i + 1);
    let x = resoudrePosition(L, P, te[i] * (perces[i] / diametres[i]) ** 2);
    if (x === null) {
      impossibles[i] = true;
      if (i > 0) {
        const Pdessous = i === 1 ? bout : nouvelles[i - 2];
        // Le trou i devient plaçable si le trou du dessous est à au moins L − K/(3 + 2√2) de l'embouchure
        // (condition pour que l'équation du second degré ait une solution).
        const positionMini = L - K(i, diametres[i]) / (3 + 2 * Math.SQRT2);
        diametresMinimaux[i - 1] = diametreMinimal(longueurs[i - 1], Pdessous, (d) => K(i - 1, d), diametres[i - 1], perces[i - 1], positionMini);
      }
      // Position indicative : comme si le trou du dessous était juste à la bonne place.
      x = resoudrePosition(L, Math.max(P, L), te[i] * (perces[i] / diametres[i]) ** 2) ?? P;
    }
    nouvelles.push(x);
    longueurs.push(L);
    P = x;
  }
  return { positions: nouvelles, perces, bout, diametresMinimaux, impossibles };
}

// Plus petit diamètre (au 0,01 mm près) qui place le trou au moins à « positionMini » de l'embouchure.
// Un trou plus gros descend vers le bas de la flûte. Renvoie null si même un trou deux fois plus large que la perce ne suffit pas.
function diametreMinimal(L, P, Kde, dDepart, perceLocale, positionMini) {
  const assezBas = (d) => {
    const x = resoudrePosition(L, P, Kde(d));
    return x !== null && x >= positionMini;
  };
  let bas = dDepart;
  let haut = perceLocale * 2;
  if (!assezBas(haut)) return null;
  while (haut - bas > 0.01) {
    const milieu = (bas + haut) / 2;
    if (assezBas(milieu)) haut = milieu; else bas = milieu;
  }
  return haut;
}
