// Logique de l'écran « Feuille de calcul », sans lien avec la page : testable avec node --test.
// Traduit ce que l'utilisateur saisit en paramètres du moteur, et les résultats en textes affichables.

import { gammes } from '../config/gammes.js';
import { proposerPerce, proposerDiametres } from '../moteur/index.js';

// Noms des notes à partir de Do (pour les menus).
export const toniques = ['Do', 'Do#', 'Ré', 'Ré#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

// Note (nom + octave) → demi-tons depuis le La4 du diapason. La4 = 0, Ré5 = 5, Ré4 = −7.
export function demiTonsDepuisLa(tonique, octave) {
  const i = toniques.indexOf(tonique);
  if (i < 0) throw new Error(`Note inconnue : ${tonique}`);
  return (octave - 4) * 12 + (i - 9);
}

// Demi-tons depuis le La4 → « Ré5 », « Fa#4 »… (arrondi au demi-ton, avec l'écart en cents s'il y en a un).
export function nomDeNote(demiTons) {
  const entier = Math.round(demiTons);
  const depuisDo = entier + 9 + 4 * 12;
  const octave = Math.floor(depuisDo / 12);
  const nom = toniques[((depuisDo % 12) + 12) % 12] + octave;
  const cents = Math.round((demiTons - entier) * 100);
  return cents ? `${nom} ${cents > 0 ? '+' : ''}${cents} c` : nom;
}

// « 0:21, 150:20 » → [[0, 21], [150, 20]] ; « 15 » → 15.
export function lirePerce(texte) {
  const t = String(texte).trim().replace(/,(?=\d)/g, '.');
  if (!t.includes(':')) {
    const b = Number(t);
    if (!(b > 0)) throw new Error('Perce : indiquer un diamètre en mm, ou des points « position:diamètre ».');
    return b;
  }
  const points = t.split(/[;\s]+|,\s+/).filter(Boolean).map((p) => p.split(':').map(Number));
  if (points.length < 2 || points.some((p) => p.length !== 2 || p.some((v) => !Number.isFinite(v)) || p[1] <= 0)) {
    throw new Error('Perce mesurée : au moins 2 points « position:diamètre », ex. 0:21, 150:20.');
  }
  return points;
}

// « 2 4 5 7 » ou « 2, 4, 5,5 » → [2, 4, 5, 7] (demi-tons ; décimales acceptées pour les quarts de ton).
export function lireIntervalles(texte) {
  const valeurs = String(texte).trim().split(/[\s;]+|,\s+/).filter(Boolean).map((v) => Number(v.replace(',', '.')));
  if (valeurs.length < 1 || valeurs.some((v) => !Number.isFinite(v) || v <= 0)) {
    throw new Error('Gamme libre : des demi-tons positifs séparés par des espaces, ex. 2 4 5 7 9 11.');
  }
  return valeurs;
}

// Intervalles de la gamme choisie (bibliothèque ou libre), coupés au nombre de trous.
export function intervallesChoisis(saisie) {
  if (saisie.gamme === 'libre') return lireIntervalles(saisie.gammeLibre);
  const g = gammes[saisie.gamme];
  if (!g) throw new Error(`Gamme inconnue : ${saisie.gamme}`);
  if (g.intervalles.length < saisie.nbTrous) {
    throw new Error(`La gamme « ${g.libelle} » n'a que ${g.intervalles.length} notes : choisir ${g.intervalles.length} trous au plus.`);
  }
  return g.intervalles.slice(0, saisie.nbTrous);
}

// Saisie de l'écran → paramètres de calculerFlute.
export function parametresDeLaSaisie(saisie) {
  const fondamentale = demiTonsDepuisLa(saisie.tonique, Number(saisie.octave));
  const intervalles = intervallesChoisis(saisie);
  const diametres = saisie.diametres.slice(0, intervalles.length).map(Number);
  if (diametres.length !== intervalles.length || diametres.some((d) => !(d > 0))) {
    throw new Error('Indiquer un diamètre (en mm) pour chaque trou.');
  }
  return {
    type: saisie.type,
    diapason: Number(saisie.diapason),
    temperature: Number(saisie.temperature),
    fondamentale,
    notesTrous: intervalles.map((i) => fondamentale + i),
    diametresTrous: diametres,
    perce: lirePerce(saisie.perce),
    paroi: Number(saisie.paroi),
    embouchure: saisie.embouchure.diametre !== undefined
      ? { diametre: Number(saisie.embouchure.diametre) }
      : { longueur: Number(saisie.embouchure.longueur), largeur: Number(saisie.embouchure.largeur) },
    main: saisie.main,
  };
}

// Ajuste la liste des diamètres au nombre de trous (on recopie le dernier diamètre pour les trous ajoutés).
export function ajusterDiametres(diametres, nb) {
  const d = diametres.slice(0, nb);
  while (d.length < nb) d.push(d.length ? d[d.length - 1] : 7);
  return d;
}

// Nombre au format français, une décimale : 212.63 → « 212,6 ».
export const mm = (x) => (x === null || x === undefined ? '—' : x.toFixed(1).replace('.', ','));

// Perce conseillée pour la saisie en cours (type, tonalité, octave, diapason), en mm.
export function perceConseillee(saisie) {
  return proposerPerce(saisie.type, demiTonsDepuisLa(saisie.tonique, Number(saisie.octave)), Number(saisie.diapason));
}

// Bouton « Proposer les diamètres » : propose la perce (si le tube est donné par un seul diamètre),
// puis les diamètres des trous pour ce tube. Renvoie la nouvelle saisie et un message à afficher.
// Une perce mesurée en plusieurs points (bambou) est gardée telle quelle : ce sont des mesures réelles.
export function appliquerProposition(saisie) {
  const nouvelle = structuredClone(saisie);
  const perceMesuree = String(saisie.perce).includes(':');
  const morceaux = [];
  if (!perceMesuree) {
    const b = perceConseillee(saisie);
    nouvelle.perce = String(b).replace('.', ',');
    morceaux.push(`Perce ${mm(b)} mm.`);
  } else {
    morceaux.push('Perce mesurée gardée.');
  }
  const { diametres, resultat } = proposerDiametres(parametresDeLaSaisie(nouvelle));
  nouvelle.diametres = diametres;
  morceaux.push(`Trous (du bas vers le haut) : ${diametres.map(mm).join(' / ')} mm.`);
  const restants = resultat.trous.filter((t) => t.statut !== 'vert').length;
  morceaux.push(restants
    ? `${restants} trou(s) encore à surveiller : voir les messages sous le tableau (souvent l'écart des doigts, que le diamètre seul ne règle pas).`
    : 'Tous les trous sont au vert.');
  return { saisie: nouvelle, message: morceaux.join(' ') };
}
