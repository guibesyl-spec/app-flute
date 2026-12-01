// Les 6 types de flûtes du MVP (cahier des charges, section 2).
// embouchure : 'laterale' (trou rond, diamètre) ou 'fenetre' (longueur × largeur, ramenée à un diamètre de même surface).
// controleCoupure : true si la flûte joue au 2e registre (on vérifie alors la fréquence de coupure).
// rapportTrouPerce : limites conseillées du rapport diamètre du trou / diamètre de perce (orange en dehors),
//   et « conseille » : le rapport visé quand l'appli propose les diamètres des trous (à confirmer sur de vraies flûtes).
// perceReference : une flûte connue de ce type (perce en mm pour une fondamentale en Hz), qui sert à proposer
//   la perce pour une autre tonalité. Valeurs reprises des presets / cas de test de la section 7 du cahier.

export const typesFlutes = {
  naf: {
    nom: 'Flûte amérindienne (NAF)',
    embouchure: 'fenetre',
    gammeParDefaut: 'pentatoniqueMineure',
    controleCoupure: false,
    rapportTrouPerce: { min: 0.25, max: 0.8, conseille: 0.41 },
    perceReference: { diametre: 22, frequence: 440 }, // NAF en La4, cas 4
  },
  whistle: {
    nom: 'Tin whistle',
    embouchure: 'fenetre',
    gammeParDefaut: 'majeure',
    controleCoupure: true,
    rapportTrouPerce: { min: 0.25, max: 0.8, conseille: 0.47 },
    perceReference: { diametre: 15, frequence: 587.3 }, // whistle en Ré5, cas 1
  },
  irlandaise: {
    nom: 'Flûte traversière irlandaise',
    embouchure: 'laterale',
    gammeParDefaut: 'majeure',
    controleCoupure: true,
    rapportTrouPerce: { min: 0.25, max: 0.8, conseille: 0.45 },
    perceReference: { diametre: 19, frequence: 293.7 }, // irlandaise en Ré4, cas 6
  },
  baroque: {
    nom: 'Flûte baroque simplifiée',
    embouchure: 'laterale',
    gammeParDefaut: 'majeure',
    controleCoupure: true,
    rapportTrouPerce: { min: 0.25, max: 0.8, conseille: 0.35 },
    perceReference: { diametre: 19, frequence: 277.2 }, // baroque en Ré4 à 415 Hz, cas 7
  },
  fifre: {
    nom: 'Fifre',
    embouchure: 'laterale',
    gammeParDefaut: 'majeure',
    controleCoupure: true,
    rapportTrouPerce: { min: 0.25, max: 0.8, conseille: 0.5 },
    perceReference: { diametre: 12, frequence: 466.2 }, // fifre en Si♭4, cas 8
  },
  bambou: {
    nom: 'Flûte en bambou',
    embouchure: 'laterale',
    gammeParDefaut: 'majeure',
    controleCoupure: true,
    rapportTrouPerce: { min: 0.25, max: 0.8, conseille: 0.45 },
    perceReference: { diametre: 20, frequence: 392 }, // bambou en Sol4, cas 9
  },
};

// Écart maximal entre deux trous voisins selon la taille de la main (mm). Modifiable.
export const taillesMain = {
  petite: 25,
  moyenne: 30,
  grande: 35,
};
