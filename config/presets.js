// Presets de départ (repris des cas de test de la section 7 du cahier des charges).
// Pour ajouter un preset : copier un bloc, changer le nom et les valeurs.
// tonique : Do, Do#, Ré, Ré#, Mi, Fa, Fa#, Sol, Sol#, La, La#, Si ; octave : 3 à 6 (La4 = 440 Hz).
// perce : un diamètre en mm, ou des points « position:diamètre » séparés par des virgules (bambou).
// embouchure : diametre (trou latéral) ou longueur × largeur (fenêtre).

export const presets = [
  {
    nom: 'Tin whistle en Ré (PVC)',
    type: 'whistle', tonique: 'Ré', octave: 5, diapason: 440, temperature: 20,
    gamme: 'majeure', nbTrous: 6, diametres: [7, 7.5, 6.5, 7, 7, 6],
    perce: '15', paroi: 1.5, embouchure: { longueur: 5, largeur: 10 }, main: 'moyenne',
  },
  {
    nom: 'NAF en La mineur',
    type: 'naf', tonique: 'La', octave: 4, diapason: 440, temperature: 20,
    gamme: 'pentatoniqueMineure', nbTrous: 5, diametres: [9, 9, 9, 9, 9],
    perce: '22', paroi: 3, embouchure: { longueur: 6, largeur: 8 }, main: 'moyenne',
  },
  {
    nom: 'Flûte irlandaise en Ré',
    type: 'irlandaise', tonique: 'Ré', octave: 4, diapason: 440, temperature: 20,
    gamme: 'majeure', nbTrous: 6, diametres: [8, 9, 7.5, 8, 9, 7],
    perce: '19', paroi: 4, embouchure: { diametre: 10 }, main: 'grande',
  },
  {
    nom: 'Flûte baroque en Ré (415)',
    type: 'baroque', tonique: 'Ré', octave: 4, diapason: 415, temperature: 20,
    gamme: 'majeure', nbTrous: 6, diametres: [6, 7, 6, 6.5, 7, 6],
    perce: '19', paroi: 5, embouchure: { diametre: 9 }, main: 'grande',
  },
  {
    nom: 'Fifre en Si♭',
    type: 'fifre', tonique: 'La#', octave: 4, diapason: 440, temperature: 20,
    gamme: 'majeure', nbTrous: 6, diametres: [6, 6.5, 6, 6, 6.5, 6],
    perce: '12', paroi: 2.5, embouchure: { diametre: 7.5 }, main: 'moyenne',
  },
  {
    nom: 'Flûte bambou en Sol (perce mesurée)',
    type: 'bambou', tonique: 'Sol', octave: 4, diapason: 440, temperature: 20,
    gamme: 'majeure', nbTrous: 6, diametres: [9, 9, 9, 9, 9, 9],
    perce: '0:21, 150:20, 300:19, 450:18', paroi: 3, embouchure: { diametre: 10 }, main: 'grande',
  },
];
