# App flûtes

Appli Android personnelle pour aider à fabriquer des flûtes : calcul de la position et du diamètre des trous, accordeur et galerie de mes réalisations. Elle fonctionne entièrement hors ligne, à l'atelier.

Le détail de ce que doit faire l'appli est dans le [cahier des charges](docs/cahier-des-charges.md).

## Ouvrir l'appli

Pour l'instant, l'appli n'affiche qu'un titre.

- **Sur ordinateur** : dans ce dossier, lancer `python3 -m http.server 8000`, puis ouvrir http://localhost:8000 dans le navigateur. (Un simple double-clic sur `index.html` marche aussi tant que l'appli n'a qu'une page, mais plus tard les modules JavaScript exigeront ce petit serveur local.)
- **Sur téléphone Android** : plus tard, l'appli sera emballée en fichier `.apk` avec Capacitor.

## Lancer les tests

```
node --test
```

## Dossiers

| Dossier | Contenu |
| --- | --- |
| `docs/` | Cahier des charges, formules du moteur (`formules.md`) |
| `moteur/` | Calcul des trous, sans lien avec l'écran |
| `config/` | Constantes, types de flûtes, bibliothèque de gammes, presets, forets |
| `ecrans/` | Interface |
| `tests/` | Tests automatiques |
| `reference/` | Moteur de référence en Python et les 10 cas de test |
