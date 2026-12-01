// Les formules de la section 3 du cahier des charges, une fonction par formule.
// Unités : longueurs en mm, fréquences en Hz, vitesse du son en mm/s (sauf mention contraire).
// Aucune constante écrite en dur ici : elles viennent toutes de config/constantes.js.

import { constantes } from '../config/constantes.js';

// Formule 1 : vitesse du son en mm/s selon la température en °C.
export function vitesseDuSon(temperature, k = constantes) {
  return (k.vitesseSon0 + k.vitesseSonParDegre * temperature) * 1000;
}

// Formule 1 : fréquence d'une note à « demiTons » demi-tons du La de référence (tempérament égal).
export function frequenceNote(demiTons, diapason = 440) {
  return diapason * 2 ** (demiTons / 12);
}

// Formule 2 : longueur acoustique idéale (demi-longueur d'onde).
export function longueurAcoustique(c, frequence) {
  return c / (2 * frequence);
}

// Formule 3 : correction de bout ouvert (b = diamètre de perce au bout).
export function correctionBout(b, k = constantes) {
  return k.correctionBout * (b / 2);
}

// Formule 4 : diamètre équivalent (même surface) d'une fenêtre longueur × largeur.
export function diametreEquivalentFenetre(longueur, largeur) {
  return 2 * Math.sqrt((longueur * largeur) / Math.PI);
}

// Formule 4 : correction d'embouchure de Kosel (b = perce, de = diamètre d'embouchure, t = paroi).
export function correctionEmbouchure(b, de, t, k = constantes) {
  return (b / de) ** 2 * k.coefEmbouchure * ((t * de) / (b + 2 * t));
}

// Formule 5 : hauteur effective de cheminée d'un trou de diamètre d.
export function hauteurCheminee(t, d, k = constantes) {
  return t + k.coefCheminee * d;
}

// Formule 6 : correction d'un trou fermé de diamètre d.
export function correctionTrouFerme(t, d, b, k = constantes) {
  return k.coefTrouFerme * t * (d / b) ** 2;
}

// Formule 7 : coefficients de l'équation du second degré de Flutomat pour la position X du trou.
// L = longueur à placer, P = position du trou ouvert juste en dessous (ou du bout effectif), K = t_e × (b/d)².
export function coefficientsPosition(L, P, K) {
  return { a: 2, b: K - P - 3 * L, c: P * (L - K) + L * L };
}

// Formule 7 : position du trou (plus petite racine), ou null si l'équation n'a pas de solution (trou trop petit).
export function resoudrePosition(L, P, K) {
  const { a, b, c } = coefficientsPosition(L, P, K);
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return null;
  return (-b - Math.sqrt(discriminant)) / (2 * a);
}

// Formule 9 : fréquence de coupure (s = distance complète au trou ouvert en dessous).
export function frequenceCoupure(c, d, b, s, te) {
  return (c / (2 * Math.PI)) * (d / b) / Math.sqrt(s * te);
}

// Formule 10 : écart en cents entre une fréquence obtenue et la fréquence visée.
export function ecartCents(frequenceObtenue, frequenceCible) {
  return 1200 * Math.log2(frequenceObtenue / frequenceCible);
}

// Perce : un nombre (cylindre) ou une liste de points [position en mm, diamètre en mm].
// Renvoie le diamètre à la position x, par interpolation linéaire (valeur du bord en dehors des points mesurés).
export function perceA(perce, x) {
  if (typeof perce === 'number') return perce;
  const points = [...perce].sort((p, q) => p[0] - q[0]);
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x0, b0] = points[i - 1];
    const [x1, b1] = points[i];
    if (x <= x1) return b0 + ((b1 - b0) * (x - x0)) / (x1 - x0);
  }
  return points[points.length - 1][1];
}
