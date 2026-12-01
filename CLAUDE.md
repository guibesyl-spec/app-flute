# Règles du projet « App flûtes »

Appli Android personnelle d'aide à la fabrication de flûtes.
Le cahier des charges est `docs/cahier-des-charges.md` : **il fait foi**.
Sylvain ne code pas lui-même : tout doit être expliqué en français simple.

## Langue et compte rendu

- Répondre, nommer (fichiers, fonctions, variables) et commenter en français.
- Finir chaque tâche par un résumé simple : ce qui a changé, et ce que Sylvain doit tester.

## Technique

- JavaScript simple en modules ES (`import` / `export`), sans framework ni étape de compilation.
- Aucune dépendance npm, sauf Capacitor plus tard (pour fabriquer le fichier .apk).
- Tests avec l'outil intégré à Node : `node --test`.

## Organisation du code

- `moteur/` : le moteur de calcul, sans aucun lien avec l'écran (pas de `document`, pas de `window`, pas d'import depuis `ecrans/`).
- `config/` : tout ce qu'on règle à la main.
  - `config/constantes.js` : **toutes** les constantes numériques, chacune commentée avec sa source.
  - Types de flûtes, gammes, presets et forets dans `config/`, dans des fichiers faciles à modifier à la main.
- `ecrans/` : l'interface (feuille de calcul, accordeur, galerie).
- `tests/` : les tests lancés par `node --test`.
- `reference/` : moteur de référence en Python (`engine.py`) et les 10 cas de test (`cases.json`). Ne pas modifier : ils servent d'étalon.

## Vérification obligatoire

- Après toute modification de `moteur/` ou de `config/`, lancer `node --test`.
- Les 10 cas de `reference/cases.json` doivent passer à ±0,1 mm.

## Contraintes de l'appli

- 100 % hors ligne : aucune ressource venant d'internet (pas de CDN, pas de polices web, pas d'appel réseau).
- Interface pensée pour un téléphone Android à l'atelier : gros boutons, contraste élevé.

## Façon de travailler

- Une pull request par tâche, petite et lisible.
- Signaler tout écart au cahier des charges (dans la pull request et dans le résumé).
