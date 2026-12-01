// Gammes : intervalles en demi-tons au-dessus de la fondamentale, un par trou, du trou le plus bas au plus haut.
// Tempérament égal pour le MVP.

export const gammes = {
  // 6 trous : 2, 3, 4, 5, 6, 7e degrés (ex. whistle en Ré : Mi, Fa#, Sol, La, Si, Do#)
  majeure: [2, 4, 5, 7, 9, 11],
  // NAF 5 trous : ♭3, 4, 5, ♭7, 8
  pentatoniqueMineure: [3, 5, 7, 10, 12],
};

// Noms des notes (pour l'affichage) ; l'indice 0 est La.
export const nomsNotes = ['La', 'La#', 'Si', 'Do', 'Do#', 'Ré', 'Ré#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#'];
