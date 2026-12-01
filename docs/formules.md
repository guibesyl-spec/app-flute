# Formules du moteur de calcul

Chaque formule de la section 3 du cahier des charges, la fonction qui la code, et sa source.
Les constantes sont toutes dans `config/constantes.js`. Distances en mm, mesurées depuis le centre de l'embouchure (ou le biseau). Trou 1 = trou le plus bas.

| # | Formule | Fonction | Source | État |
| --- | --- | --- | --- | --- |
| 1 | c = 331,3 + 0,606 × T ; f = diapason × 2^(n/12) | `vitesseDuSon`, `frequenceNote` (`moteur/formules.js`) | Approximation linéaire classique | Acceptable (0,2 mm d'écart sur 300 mm avec la forme exacte) |
| 2 | L = c / (2f) | `longueurAcoustique` | Tuyau ouvert, demi-longueur d'onde | Sûr |
| 3 | C_end = 0,6133 × b/2 | `correctionBout` | Levine et Schwinger | À confirmer sur Flutomat |
| 4 | C_emb = (b/de)² × 10,84 × t × de / (b + 2t) ; fenêtre : de = 2√(l·w/π) | `correctionEmbouchure`, `diametreEquivalentFenetre` | Ajustement empirique de Kosel (Flutomat) | À confirmer ; suspect pour les fenêtres (NAF : 72 mm) |
| 5 | t_e = t + 0,75 × d | `hauteurCheminee` | Benade (t + 1,5 × rayon du trou) | À confirmer |
| 6 | C_c = 0,25 × t × (d/b)², sommé sur les trous fermés au-dessus du trou qui sonne | `correctionTrouFerme` + `placerTrous` (`moteur/calcul.js`) | Flutomat, défaut corrigé (TWJCalc) | Somme vérifiée ; constante à confirmer |
| 7 | 2X² + (K − P − 3L)X + P(L − K) + L² = 0, K = t_e(b/d)², plus petite racine | `coefficientsPosition`, `resoudrePosition` | Code de Flutomat cité par TWJCalc ; équivaut à X = L − C_o | Vérifié |
| 8 | Tube = L₀ − C_emb − ΣC_c − C_end | `calculerFlute` | Flutomat | Sûr |
| 9 | f_c = c/(2π) × (d/b) / √(s × t_e), s = distance complète au trou du dessous | `frequenceCoupure` | Benade (0,11·c·(d/b)/√(s·t_e) avec s = demi-distance) | Formule sûre ; seuils à recaler |
| 10 | Écart = 1200 × log2(f obtenue / f visée) | `ecartCents` | Définition du cent | Sûr |

## Règles ajoutées (section 3.3)

- **Perce mesurée (bambou)** : `perceA` interpole le diamètre à chaque trou. Comme la position dépend de la perce, le calcul est refait jusqu'à ce qu'aucun trou ne bouge de plus de 0,01 mm.
- **Trou trop petit** : si l'équation du trou n n'a pas de solution, c'est que le trou n − 1 (juste en dessous) est trop petit. Il est remonté trop haut, au-dessus de l'endroit où la note n doit sonner. Le moteur marque le trou n − 1 en rouge avec son diamètre minimal, et le trou n comme « impossible à placer » (position indicative). Condition mathématique : le trou du dessous doit être à au moins L − K/(3 + 2√2) de l'embouchure.
- **Coupure** : contrôlée seulement pour les flûtes qui jouent au 2e registre (pas la NAF). Orange si 2f > 0,8 f_c, rouge si 2f > f_c.
- **Main** : écart avec le trou du dessus ; orange au-delà de 90 % de l'écart max, rouge au-delà (petite 25, moyenne 30, grande 35 mm, dans `config/types-flutes.js`).
- **Rapport trou/perce** : orange hors de 0,25 à 0,8 (par type, dans `config/types-flutes.js`).

## Validation

`node --test` vérifie les 10 cas de `reference/cases.json` à ±0,1 mm, plus les règles ci-dessus (`tests/moteur.test.js`).
