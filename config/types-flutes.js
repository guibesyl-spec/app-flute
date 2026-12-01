// Les 6 types de flûtes du MVP (cahier des charges, section 2).
// embouchure : 'laterale' (trou rond, diamètre) ou 'fenetre' (longueur × largeur, ramenée à un diamètre de même surface).
// controleCoupure : true si la flûte joue au 2e registre (on vérifie alors la fréquence de coupure).
// rapportTrouPerce : limites conseillées du rapport diamètre du trou / diamètre de perce (orange en dehors).

export const typesFlutes = {
  naf: {
    nom: 'Flûte amérindienne (NAF)',
    embouchure: 'fenetre',
    gammeParDefaut: 'pentatoniqueMineure',
    controleCoupure: false,
    rapportTrouPerce: { min: 0.25, max: 0.8 },
  },
  whistle: {
    nom: 'Tin whistle',
    embouchure: 'fenetre',
    gammeParDefaut: 'majeure',
    controleCoupure: true,
    rapportTrouPerce: { min: 0.25, max: 0.8 },
  },
  irlandaise: {
    nom: 'Flûte traversière irlandaise',
    embouchure: 'laterale',
    gammeParDefaut: 'majeure',
    controleCoupure: true,
    rapportTrouPerce: { min: 0.25, max: 0.8 },
  },
  baroque: {
    nom: 'Flûte baroque simplifiée',
    embouchure: 'laterale',
    gammeParDefaut: 'majeure',
    controleCoupure: true,
    rapportTrouPerce: { min: 0.25, max: 0.8 },
  },
  fifre: {
    nom: 'Fifre',
    embouchure: 'laterale',
    gammeParDefaut: 'majeure',
    controleCoupure: true,
    rapportTrouPerce: { min: 0.25, max: 0.8 },
  },
  bambou: {
    nom: 'Flûte en bambou',
    embouchure: 'laterale',
    gammeParDefaut: 'majeure',
    controleCoupure: true,
    rapportTrouPerce: { min: 0.25, max: 0.8 },
  },
};

// Écart maximal entre deux trous voisins selon la taille de la main (mm). Modifiable.
export const taillesMain = {
  petite: 25,
  moyenne: 30,
  grande: 35,
};
