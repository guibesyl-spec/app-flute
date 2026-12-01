// Réglages du plan imprimable (bouton « Plan PDF »). Toutes les valeurs sont en millimètres sur le papier.
// Prévu pour du papier A4 en portrait. Pour changer, modifier ici puis lancer `node --test`.

export const reglagesPlan = {
  // Largeur utile de la feuille : A4 = 210 mm, moins 2 marges de 12 mm (voir @page dans ecrans/plan.css).
  largeurUtile: 186,

  // Gabarit 1:1 : longueur de tube dessinée sur chaque bande, et recouvrement entre deux bandes
  // (la même zone apparaît au bout d'une bande et au début de la suivante, pour les aligner avant de coller).
  longueurBande: 170,
  recouvrement: 10,

  // Longueur de tête dessinée au-dessus du 0 (embouchure), en pointillés : elle n'est pas calculée.
  tete: 15,

  // Échelles proposées pour la vue d'ensemble de la page 1 (1:1, 1:2…) : on prend la plus grande qui tient.
  echellesVueEnsemble: [1, 2, 3, 4, 5],

  // Longueur de la barre de contrôle : à mesurer à la règle pour vérifier que l'impression est à 100 %.
  barreControle: 100,
};
