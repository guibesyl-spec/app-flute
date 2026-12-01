# Cahier des charges – Application de facture de flûtes (v0.3)

Nov 30, 2026 · @sylvain

## Ce qui change par rapport à la v0.2

La v0.3 recentre le cahier sur un outil personnel, hors ligne, pour Android, et le rend testable : 10 cas de test chiffrés remplacent la promesse « identique à Flutomat ».

- **Retiré** : galerie communautaire, comptes, backend (Supabase/Firebase), synchro cloud, gestion pro et fiche vitrine de vente. Ils passent dans une liste « idées plus tard » sans engagement.
- **Plateforme** : appli Android. D'abord une page web installable (PWA) qui marche hors ligne, puis emballée en fichier .apk avec Capacitor.
- **Formules (4.6)** : forme du calcul de position confirmée par le code de Flutomat, défaut de Flutomat confirmé, définition de l'espacement dans la fréquence de coupure précisée, cas « trou trop petit » ajouté.
- **Deux alertes nouvelles** : la correction d'embouchure de Kosel donne des valeurs suspectes pour les fenêtres (NAF, whistle), et l'alerte de coupure par trou est trop sévère telle quelle.
- **Tests** : 10 cas chiffrés avec les valeurs attendues du moteur de référence, à confirmer sur Flutomat.

## 1. Contexte, objectifs, utilisateur

L'appli accompagne un facteur de flûtes amateur avancé (usage personnel) de la conception à la finition : calcul de la perce et des trous, feuille de calcul exportable, accordage pendant le perçage, et mémoire des réalisations. Le code doit rester simple à modifier avec Claude Code : moteur séparé de l'interface, constantes et presets dans des fichiers lisibles.

Inspiration : Flutomat de Pete Kosel (d'après Benade), NAFlutomat, The Whistle Calculator / TWJCalc. On réimplémente à partir des équations publiées, sans reprendre le code de Kosel.

Objectifs mesurables :

- Trous placés à ±15 cents de la note visée avant retouche, sur une flûte réelle.
- 6 types de flûtes dans le MVP.
- 100 % hors ligne à l'atelier (mode avion).

Cas d'usage clés :

1. Je choisis un type de flûte, une tonalité et un tube, j'obtiens positions et diamètres des trous.
2. Je perce un trou petit, je joue la note, l'accordeur me dit de combien agrandir.
3. Je photographie la flûte finie et l'archive avec sa fiche technique et un extrait audio.

Hors périmètre : vente, comptes, partage en ligne, flûtes à clés (Boehm), simulation par éléments finis.

## 2. Périmètre : les 6 flûtes du MVP

Les 6 flûtes du MVP sont toutes des tuyaux ouverts à trous : un seul moteur les couvre, seuls l'embouchure, la perce et la gamme changent.

| Type | Embouchure | Perce | Gamme par défaut | Spécificités |
| --- | --- | --- | --- | --- |
| Flûte amérindienne (NAF) | Fenêtre + bloc | Cylindrique | Pentatonique mineure (1, ♭3, 4, 5, ♭7, 8), 5 trous | Longueur comptée depuis le trou de son, chambre lente exclue ; trou de direction traité comme bout ouvert ; pas de contrôle de 2e registre |
| Tin whistle | Fenêtre (conduit/biseau) | Cylindrique | Diatonique majeure, 6 trous | 2e registre utilisé : contrôle de coupure obligatoire |
| Flûte irlandaise | Trou latéral | Conique, cylindre équivalent | Diatonique majeure, 6 trous | Forte dépendance à la calibration (V1) |
| Flûte baroque simplifiée | Trou latéral | Conique, cylindre équivalent | Diatonique, 6 trous, diapason 415 possible | Doigtés fourchus hors MVP |
| Fifre | Trou latéral | Cylindrique, petite perce | Diatonique majeure, 6 trous | Joue surtout au 2e registre |
| Flûte en bambou | Trou latéral, bout fermé par le nœud | Mesurée en plusieurs points | Diatonique ou traditionnelle | Perce locale b(x) interpolée à chaque trou |

Paramètres saisis : tonalité, diapason (440, 442, 432, 415 Hz…), tempérament, perce (un diamètre ou plusieurs points mesurés), épaisseur de paroi, embouchure ou fenêtre (diamètre, ou longueur × largeur), diamètre de chaque trou, température.

**Plus tard (V1/V2, sans engagement)** : quena, shakuhachi, bansuri, flûte de Pan (tuyaux fermés), fujara, ocarina (Helmholtz), autres tempéraments que l'égal.

## 3. Moteur de calcul

Le moteur part de la demi-longueur d'onde de chaque note, retire les corrections, puis place les trous du bas vers le haut. Distances en mm, mesurées depuis le centre de l'embouchure (ou le biseau). Trou 1 = trou le plus bas.

### 3.1 Formules

1. Vitesse du son (T en °C) et fréquence de la note n (demi-tons depuis le La de référence) :

```latex
c = 331{,}3 + 0{,}606\,T \qquad f_n = f_{ref} \cdot 2^{n/12}
```

2. Longueur acoustique idéale :

```latex
L_n = \frac{c}{2 f_n}
```

3. Correction de bout ouvert (b = diamètre de perce au bout) :

```latex
C_{end} = 0{,}6133 \cdot \frac{b}{2}
```

4. Correction d'embouchure (d\_e = diamètre d'embouchure, t = paroi ; fenêtre l × w ramenée à un diamètre de même surface) :

```latex
C_{emb} = \left(\frac{b}{d_e}\right)^2 \cdot 10{,}84 \cdot \frac{t\, d_e}{b + 2t} \qquad d_e = 2\sqrt{\frac{l\,w}{\pi}}
```

5. Hauteur effective de cheminée du trou k :

```latex
t_{e,k} = t + 0{,}75\, d_k
```

6. Correction de trou fermé, sommée sur les trous fermés situés au-dessus du trou qui sonne (jamais le trou qui sonne lui-même) :

```latex
C_{c,j} = 0{,}25 \cdot t \cdot \left(\frac{d_j}{b}\right)^2
```

7. Longueur à placer pour le trou k, puis position par la formule fermée de Flutomat (P = position du trou ouvert juste en dessous ; pour le trou 1, P = bout effectif = L\_0 − C\_emb − somme des C\_c) :

```latex
L = L_k - C_{emb} - \sum_{j > k} C_{c,j} \qquad K = t_{e,k}\left(\frac{b}{d_k}\right)^2
```

```latex
2X_k^2 + (K - P - 3L)\,X_k + P(L - K) + L^2 = 0 \quad\Rightarrow\quad X_k = \text{plus petite racine}
```

Cette équation est exactement X\_k = L − C\_o avec C\_o = (s/2)\[√(1 + 4K/s) − 1\] et s = P − X\_k : pas besoin d'itérer, sauf pour le bambou où b dépend de la position (2 à 3 passes, écart < 0,01 mm).

8. Longueur physique du tube depuis l'embouchure : L\_0 − C\_emb − somme de tous les C\_c − C\_end.
9. Fréquence de coupure au trou k (s\_k = distance **complète** au trou ouvert en dessous ; c'est la forme de Benade 0,11·c·(d/b)/√(s·t\_e) où son s est la demi-distance) :

```latex
f_{c,k} = \frac{c}{2\pi} \cdot \frac{d_k}{b} \cdot \frac{1}{\sqrt{s_k\, t_{e,k}}}
```

10. Contrôles de jouabilité : écart entre trous voisins ≤ écart max de la main, rapport d\_k/b dans les limites du type, et écart en cents après arrondi au foret : 1200 × log2(f\_obtenue / f\_cible).

### 3.2 Ce qui est vérifié, ce qui reste à valider

| Point | État | Détail |
| --- | --- | --- |
| Position des trous (formule 7) | Vérifié | L'équation du second degré est celle du code Flutomat cité par TWJCalc ; je l'ai redérivée de C\_o. |
| Défaut de Flutomat | Vérifié | La boucle des trous fermés commençait au trou qui sonne. On somme à partir du trou du dessus. |
| Vitesse du son | Acceptable | La forme exacte 331,3·√(1 + T/273,15) donne 0,2 m/s de moins à 20 °C, soit environ 0,2 mm sur 300 mm. |
| Coupure (formule 9) | Précisé | s = distance complète entre trous. Calculée trou par trou, l'alerte rouge se déclenche sur 6 des 10 cas de test : voir 3.3. |
| C\_end = 0,6133 × rayon | À confirmer | Valeur classique (Levine et Schwinger), non lue sur la page de Kosel. |
| t\_e = t + 0,75 d | À confirmer | Cohérent avec Benade (t + 1,5 × rayon du trou), non lu sur la page de Kosel. |
| C\_c = 0,25 t (d/b)² | À confirmer | Non lu sur la page de Kosel. |
| C\_emb, constante 10,84 | À confirmer, et suspect pour les fenêtres | Plausible pour les traversières (50 à 60 mm). Pour une NAF (perce 22, fenêtre 6 × 8) il donne 72 mm, sans doute trop. |
| Cylindre équivalent (irlandaise, baroque) | À valider | Par la calibration sur une flûte réelle. |

La page originale de Kosel est bloquée depuis mon environnement. Les points « à confirmer » se règlent en entrant les cas de test de la section 7 dans Flutomat depuis ton navigateur.

### 3.3 Règles ajoutées

- **Trou trop petit** : si l'équation n'a pas de solution (discriminant négatif), le trou ne peut pas donner la note. Le moteur l'affiche en rouge et propose le plus petit diamètre qui marche. Exemple : NAF perce 22 mm, trous de 8 mm.
- **Coupure** : contrôlée seulement pour les flûtes qui jouent au 2e registre (whistle, irlandaise, baroque, fifre, bambou), jamais pour la NAF. Orange si 2f > 0,8 f\_c, rouge si 2f > f\_c, à recaler sur de vraies flûtes.
- **Fenêtres (NAF, whistle)** : la correction d'embouchure est un paramètre modifiable par type, réglé par calibration, en attendant une formule validée.

## 4. Fonctions

### 4.1 Feuille de calcul (MVP)

Entrées : type, tonalité, diapason, température, perce, paroi, embouchure, nombre de trous, note visée et diamètre de chaque trou.

Sorties par trou : note et fréquence, distance depuis l'embouchure et depuis le bas du tube (0,1 mm), foret disponible le plus proche et écart en cents qu'il donne, écart avec le trou voisin, statut vert / orange / rouge.

- Recalcul instantané à chaque modification.
- Mes forets : la liste de mes forets, l'appli arrondit et recalcule.
- Taille de main réglable (petite / moyenne / grande ou écart max en mm).
- Exports MVP : fiche PDF et CSV. Gabarit 1:1 imprimable en V1.

### 4.2 Accordeur (MVP simple, assistant en V1)

- Accordeur chromatique au micro (algorithme YIN ou McLeod) : note, Hz, cents, précision ±2 cents.
- Mode « trou par trou » : affiche la note attendue pour le doigté en cours et compare.
- V1 : assistant de correction (agrandir de combien en mm, sous-coupe, raccourcir le tube) et calibration (la note obtenue après perçage ajuste un facteur par matériau et type de flûte).

### 4.3 Galerie locale (MVP)

- « Mes réalisations » : photos liées au projet et à sa fiche technique, étapes, extrait audio, notes d'atelier, filtres par type, tonalité, matériau, date.
- « Inspiration » (V1) : photos et liens tagués (culture, décor, finition).
- Photos compressées automatiquement, tout reste sur le téléphone.
- Sauvegarde : export et import de tout (projets + photos) en un fichier, pour ne rien perdre en changeant de téléphone.

## 5. Exigences et architecture Android

L'appli est une page web installable (PWA) en JavaScript simple, sans outil de compilation, emballée ensuite en .apk Android avec Capacitor.

### 5.1 Exigences

- Android d'abord ; marche aussi dans le navigateur d'un ordinateur pour imprimer.
- 100 % hors ligne : calcul, accordeur, galerie.
- Recalcul < 100 ms, latence de l'accordeur < 50 ms, positions au 0,1 mm.
- Français d'abord (anglais plus tard).
- Atelier : contraste élevé, gros boutons utilisables avec des mains sales.
- Données stockées uniquement sur le téléphone, export manuel pour sauvegarder.

### 5.2 Architecture

- `moteur/` : le calcul en JavaScript pur, sans lien avec l'écran, testé avec les 10 cas de la section 7.
- `config/` : constantes (0,6133, 0,75, 10,84, 0,25…), presets de flûtes, gammes, forets, dans des fichiers lisibles à modifier à la main.
- `ecrans/` : feuille de calcul, accordeur, galerie.
- Stockage : IndexedDB dans le téléphone (projets, photos, audio).
- Audio : Web Audio API pour l'accordeur.
- Code sur un dépôt GitHub privé ; le fichier .apk est fabriqué par GitHub Actions, donc rien à installer sur ton ordinateur.

Modèle de données : Projet → Flûte (type, tonalité, perce, paroi, embouchure) → Trous et Mesures → Versions du calcul ; Photos et Audio liés au projet ; Gammes, Matériaux, Forets.

## 6. Lots et critères d'acceptation

Le MVP se construit en 3 lots, chacun utilisable sur le téléphone à la fin.

1. **Moteur + tests** : les 6 flûtes, les 10 cas de test passent.
2. **Feuille de calcul hors ligne** : PWA installable, presets, forets, export PDF et CSV, puis premier .apk.
3. **Accordeur + galerie locale** : accordeur trou par trou, photos et fiches, sauvegarde en un fichier.

V1 ensuite : calibration et assistant de correction, gabarit 1:1, autres flûtes. Tout le reste (3D, CNC, cloud, mode pro) reste une idée.

Critères d'acceptation du MVP :

- Moteur : les 10 cas de test à ±0,1 mm des valeurs attendues (non-régression), et à ±0,5 mm de Flutomat corrigé une fois les cas saisis dans Flutomat.
- Flûte réelle fabriquée avec l'appli : toutes les notes à ±15 cents avant retouche.
- Accordeur : ±2 cents sur un son de test de 200 Hz à 3 kHz.
- Tout marche en mode avion.

Livrables : code source, documentation des formules et de leurs sources, jeu de tests, presets initiaux, court guide d'utilisation.

## 7. Les 10 cas de test

Les valeurs attendues viennent d'un moteur de référence que j'ai écrit d'après la section 3 (fichiers `app-flutes/reference/engine.py` et `cases.json` du projet). Elles servent de non-régression dès l'étape 2. Elles ne valent preuve qu'une fois comparées à Flutomat.

Notes des trous : gamme diatonique majeure (6 trous) ou pentatonique mineure (5 trous, NAF) au-dessus de la fondamentale, tempérament égal.

### 7.1 Entrées

| # | Flûte | Fondamentale (Hz) | Diapason | T (°C) | Perce (mm) | Paroi (mm) | Embouchure (mm) | Trous Ø (mm), du bas vers le haut |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Tin whistle en Ré, PVC | 587,33 | 440 | 20 | 15 | 1,5 | fenêtre 5×10 | 7 / 7,5 / 6,5 / 7 / 7 / 6 |
| 2 | Tin whistle en Do, laiton | 523,25 | 440 | 20 | 14 | 0,8 | fenêtre 4,5×9 | 7 / 7,5 / 6,5 / 7 / 7 / 6 |
| 3 | Tin whistle en Ré à 30 °C | 587,33 | 440 | 30 | 15 | 1,5 | fenêtre 5×10 | 7 / 7,5 / 6,5 / 7 / 7 / 6 |
| 4 | NAF en La mineur (La4) | 440,00 | 440 | 20 | 22 | 3 | fenêtre 6×8 | 9 / 9 / 9 / 9 / 9 |
| 5 | NAF en Fa# mineur (Fa#4) | 369,99 | 440 | 20 | 25 | 3,5 | fenêtre 7×9 | 10 / 10 / 10 / 10 / 10 |
| 6 | Flûte irlandaise en Ré | 293,66 | 440 | 20 | 19 | 4 | Ø 10 | 8 / 9 / 7,5 / 8 / 9 / 7 |
| 7 | Flûte baroque simplifiée en Ré | 276,98 | 415 | 20 | 19 | 5 | Ø 9 | 6 / 7 / 6 / 6,5 / 7 / 6 |
| 8 | Fifre en Si♭ | 466,16 | 440 | 20 | 12 | 2,5 | Ø 7,5 | 6 / 6,5 / 6 / 6 / 6,5 / 6 |
| 9 | Flûte bambou en Sol, perce cylindrique | 392,00 | 440 | 20 | 20 | 3 | Ø 10 | 9 / 9 / 9 / 9 / 9 / 9 |
| 10 | Flûte bambou en Sol, perce mesurée | 392,00 | 440 | 20 | 21 à 0, 20 à 150, 19 à 300, 18 à 450 mm | 3 | Ø 10 | 9 / 9 / 9 / 9 / 9 / 9 |

### 7.2 Résultats attendus (mm depuis l'embouchure)

| # | C\_emb | C\_end | Tube | Trou 1 | Trou 2 | Trou 3 | Trou 4 | Trou 5 | Trou 6 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 25,5 | 4,6 | 261,8 | 212,6 | 189,7 | 178,7 | 150,9 | 131,7 | 109,6 |
| 2 | 15,2 | 4,3 | 308,4 | 258,8 | 230,4 | 217,5 | 188,0 | 165,2 | 141,9 |
| 3 | 25,5 | 4,6 | 267,0 | 217,1 | 193,7 | 182,5 | 154,3 | 134,6 | 112,3 |
| 4 | 71,9 | 6,8 | 311,0 | 214,2 | 194,8 | 156,5 | 114,2 | 102,0 |  |
| 5 | 82,7 | 7,7 | 373,0 | 257,8 | 234,4 | 189,2 | 138,8 | 124,0 |  |
| 6 | 58,0 | 5,8 | 519,8 | 421,4 | 376,3 | 350,5 | 297,7 | 262,5 | 213,5 |
| 7 | 75,0 | 5,8 | 538,3 | 412,5 | 381,0 | 346,3 | 293,0 | 256,1 | 204,6 |
| 8 | 30,6 | 3,7 | 333,1 | 275,9 | 244,6 | 231,0 | 196,6 | 173,0 | 147,7 |
| 9 | 50,0 | 6,1 | 381,0 | 305,5 | 269,7 | 261,3 | 212,1 | 185,4 | 156,5 |
| 10 | 53,1 | 5,5 | 378,4 | 305,3 | 267,7 | 258,0 | 210,1 | 182,3 | 153,4 |

Ce que les cas montrent déjà :

- Cas 3 : 10 °C de plus allongent le whistle de 5,2 mm.
- Cas 4 avec des trous de 8 mm au lieu de 9 : pas de solution, c'est la règle « trou trop petit ».
- Cas 4 et 5 : C\_emb de 72 et 83 mm pour une fenêtre de NAF, à comparer à une vraie NAF avant d'y croire.
- Cas 9 et 10 : une perce qui se resserre de 21 à 18 mm déplace les trous jusqu'à 3,3 mm.

## 8. Points ouverts et sources

- [ ] Saisir 2 ou 3 cas de test dans Flutomat (navigateur) et comparer : confirme C\_end, t\_e, C\_c et C\_emb d'un coup.
- [ ] Mesurer une vraie NAF et un vrai whistle (embouchure → bout, positions des trous) pour recaler la correction de fenêtre.
- [ ] Fixer les seuils orange / rouge de la coupure sur de vraies flûtes.
- [ ] Choisir le doigté du 6e trou de la NAF (MVP : 5 trous).

Sources consultées :

- [TWJCalc, le défaut du code Flutomat](https://twjcalc.sourceforge.net/1.10test/flutomatDefect.html) : boucle des trous fermés et formule de position.
- [TWJCalc, algorithme de calcul](https://twjcalc.sourceforge.net/2.03/UserGuide/Calculations.html) : rôle de chaque correction et de la coupure.
- [Flutomat NG](https://unityrobot.github.io/Flutomat) : distances mesurées depuis le bout ouvert du tube.
- Benade, *Fundamentals of Musical Acoustics* et Nederveen, *Acoustical Aspects of Woodwind Instruments* : non consultés, cités par la v0.2.
- Page Flutomat de Pete Kosel : inaccessible depuis mon environnement.

## 9. Facteurs de référence (inspiration)

Ces facteurs servent de référence pour les presets, les mesures de vraies flûtes et la galerie « Inspiration ». Liste à compléter au fur et à mesure.

| Facteur | Lieu | Flûtes | Bon à savoir pour l'appli | Lien | Mes notes |
| --- | --- | --- | --- | --- | --- |
| Terry McGee | Malua Bay, Australie | Pratten, Rudall (3 variantes), Grey Larsen, Siccama, Boehm bore ; en ré et mi♭, aussi si♭/do ; 0 à 8 clés | Trou 5 de 8 à 11 mm selon le modèle ; longueur C#–D# d'environ 248 mm pour La 440 ; nombreux articles d'acoustique et d'accord | [mcgee-flutes.com](https://www.mcgee-flutes.com/) |  |
| Tim Adams | Borrby, Suède | Flûte irlandaise en ré, sans clés, La 440 | Cotes publiées complètes (voir plus bas) ; trous agrandis par pas de 0,25 mm ; 440 € | [adams.se/flutemaker](https://www.adams.se/flutemaker/) |  |
| Yves Gremaud | Fribourg, Suisse | Rudall & Rose et Pratten en ré (0 à 6 clés), whistle conique en ré | Bouchon à 21,5 mm (Rudall) et 19 mm (Pratten) du centre de l'embouchure ; mopane ou ébène | [gremaud-flute.com](https://gremaud-flute.com/) |  |
| Thierry Denni | Près de Strasbourg | Pratten Boosey (référence), Rudall & Rose ; en ré, mi♭, do, si♭, fa, si ; 0 à 6 clés | Perces de mi♭ et fa recalculées depuis le Pratten en ré ; La 440 ; carnet fermé jusqu'en 2028 | [tdenni-flutes.com](https://www.tdenni-flutes.com/fr/) |  |
| Chris Wilkes | Royaume-Uni | Flûtes à clés type Rudall (forums) | Pas de site trouvé ; ne prendrait plus de commandes | — |  |
| Sam Murray | Belfast puis Galway | Flûtes en blackwood, buis, mopane, chacate | Vendues par McNeela Music ; Wikipédia indique un décès en 2024 (non sourcé) | [Wikipédia](<https://en.wikipedia.org/wiki/Sam_Murray_(flute_maker)>) |  |
| Patrick Olwell | Virginie, USA | Flûtes en bambou (ré, fa…) et en bois, avec ou sans clés | A étudié des flûtes Renaissance et baroques ; trous brûlés au fer ; environ 3 semaines de réglage par flûte | [interview](https://www.irishfluteguide.info/patrick-olwell-interview/) |  |
| Michael Cronnolly | Irlande (M&E Flutes) | Rudall & Rose en ré, 5 pièces ; flûtes en polymère | Polymère : stable et peu cher ; site cité mandeirishflutes.ie (non vérifié) | [forum](https://www.chiffandfipple.com/t/cronnollys-of-mande-still-in-business/106000) |  |
| Hammy Hamilton | Coolea, Cork, Irlande | Surtout Pratten (pas des copies), quelques Rudall | Rudall d'origine trop basses en ré, fa# et si ; flûtes anciennes souvent au-dessus de La 440 ; retraité, commandes fermées depuis 2018 | [blog](https://hammy-flutemaker.blogspot.com/) |  |
| Solen Lesouef | Bretagne | 6 clés ou sans clés, inspirées Rudall & Rose | Blackwood, mopane, cocus ; justesse saluée par les joueurs ; site cité sosolaflute.com (non vérifié) | [forum](https://www.chiffandfipple.com/t/solen-lesouef-flutes/100677) |  |
| Gilles Léhart | Trézelan-Bégard, Côtes-d'Armor | Traversières bois en ré (6 clés), si♭, do | Grosse perce, ré grave puissant ; facteur depuis 1987 | [site](https://sites.google.com/site/jilleharteng) |  |
| Louis Jourdan | Moustoiric, Caudan (Morbihan) | Traversières bois en do, ré, mi♭, fa, sol, la, si♭ ; 1 à 6 clés ; ébène, buis ou polymère ; aussi kavals | Ancien technicien en mécanique de précision, fabrique depuis 2001 ; aucune cote publiée ; tarifs 2021 : ré ébène 700 €, polymère 350 €, clé posée 150 € | [la-flute-en-chantier.fr](https://la-flute-en-chantier.fr/) |  |

### Données utiles au moteur

La flûte de Tim Adams est la seule dont les cotes sont publiées en entier : c'est un 11e cas de test candidat, sur une vraie flûte conique.

| Donnée | Valeur (Tim Adams, ré, La 440) |
| --- | --- |
| Perce | Tête cylindrique 19 mm ; corps conique de 19 à 13 mm ; pied 13 mm |
| Embouchure | Elliptique 11 × 10 mm ; bouchon à 20 mm du centre |
| Trous depuis le centre de l'embouchure | C# 225, B 260, A 293, G 360, F# 390, E 423, D 510 mm |
| Longueur totale | 680 mm |

Notre cas 6 (cylindre de 19 mm, diamètres de trous supposés) donne E 421, F# 376, G 351, A 298, B 263, C# 214 mm. C'est proche, mais les diamètres de trous d'Adams ne sont pas publiés : il faudra les mesurer ou les lui demander avant d'en faire un vrai test.

À lire ensuite chez Terry McGee : [Interpreting Hole Distribution Charts](https://www.mcgee-flutes.com/HoleSpaceCharts.htm), [19th Century Flute Tuning](https://www.mcgee-flutes.com/Tuning.html), [Of Heads and Barrels](https://mcgee-flutes.com/heads.html).
