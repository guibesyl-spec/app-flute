// Toutes les constantes numériques du moteur de calcul.
// Chaque valeur est commentée avec sa source (voir docs/formules.md et la section 3 du cahier des charges).
// Pour changer une valeur : la modifier ici, puis lancer `node --test` pour voir quels cas changent.

export const constantes = {
  // Vitesse du son : c = vitesseSon0 + vitesseSonParDegre × T (m/s, T en °C).
  // Approximation linéaire classique ; écart de 0,2 m/s à 20 °C avec la forme exacte 331,3·√(1 + T/273,15).
  vitesseSon0: 331.3,
  vitesseSonParDegre: 0.606,

  // Correction de bout ouvert : C_end = correctionBout × rayon de la perce au bout.
  // Levine et Schwinger (tuyau non bafflé). À confirmer sur Flutomat.
  correctionBout: 0.6133,

  // Correction d'embouchure de Kosel (Flutomat) : C_emb = (b/de)² × coefEmbouchure × t × de / (b + 2t).
  // Ajustement empirique de Kosel. À confirmer, et suspect pour les fenêtres (NAF, whistle).
  coefEmbouchure: 10.84,

  // Hauteur effective de cheminée : t_e = t + coefCheminee × d (Benade : t + 1,5 × rayon du trou).
  coefCheminee: 0.75,

  // Correction de trou fermé : C_c = coefTrouFerme × t × (d/b)². Flutomat. À confirmer.
  coefTrouFerme: 0.25,

  // Seuils de la fréquence de coupure (contrôle du 2e registre) :
  // orange si 2f > seuilCoupureOrange × f_c, rouge si 2f > f_c. Cahier des charges 3.3, à recaler sur de vraies flûtes.
  seuilCoupureOrange: 0.8,

  // Écart entre trous voisins : orange au-delà de seuilMainOrange × écart max de la main, rouge au-delà de l'écart max.
  seuilMainOrange: 0.9,

  // Calcul itératif (perce mesurée en plusieurs points) : on s'arrête quand plus aucune position ne bouge de plus de ce seuil (mm).
  toleranceIteration: 0.01,
  iterationsMax: 20,

  // Position de départ (mm depuis l'embouchure) pour lire la perce au premier passage, avant de connaître les trous.
  positionDepartPerce: 200,
};
