// Bibliothèque de gammes (cahier des charges, section 4.4).
// Chaque gamme = intervalles en demi-tons au-dessus de la fondamentale, un par trou, du trou le plus bas au plus haut.
// Chaque trou est ouvert à son tour, du bas vers le haut. Tempérament égal pour le MVP.
// Pour ajouter une gamme : copier une ligne, changer le nom, le libellé et les intervalles.
// Les quarts de ton sont possibles (ex. 1.5 = 150 cents).

export const gammes = {
  majeure: { libelle: 'Majeure (ionien)', intervalles: [2, 4, 5, 7, 9, 11] },
  mineureNaturelle: { libelle: 'Mineure naturelle (éolien)', intervalles: [2, 3, 5, 7, 8, 10] },
  dorien: { libelle: 'Dorien', intervalles: [2, 3, 5, 7, 9, 10] },
  mixolydien: { libelle: 'Mixolydien', intervalles: [2, 4, 5, 7, 9, 10] },
  mineureHarmonique: { libelle: 'Mineure harmonique', intervalles: [2, 3, 5, 7, 8, 11] },
  pentatoniqueMajeure: { libelle: 'Pentatonique majeure', intervalles: [2, 4, 7, 9, 12] },
  pentatoniqueMineure: { libelle: 'Pentatonique mineure (NAF)', intervalles: [3, 5, 7, 10, 12] },
  hijaz: { libelle: 'Hijaz (phrygien dominant)', intervalles: [1, 4, 5, 7, 8, 10] },
  kurd: { libelle: 'Kurd (phrygien)', intervalles: [1, 3, 5, 7, 8, 10] },
  akebono: { libelle: 'Akebono', intervalles: [2, 3, 7, 9, 12] },
  hirajoshi: { libelle: 'Hirajoshi', intervalles: [2, 3, 7, 8, 12] },
};

// Noms des notes (pour l'affichage) ; l'indice 0 est La.
export const nomsNotes = ['La', 'La#', 'Si', 'Do', 'Do#', 'Ré', 'Ré#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#'];
