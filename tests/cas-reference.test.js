// Tests des 10 cas de référence (reference/cases.json).
// Pour l'instant, on vérifie seulement que le fichier est lisible et complet.
// La comparaison au moteur (±0,1 mm) sera ajoutée quand moteur/ existera.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cheminCas = new URL('../reference/cases.json', import.meta.url);
const cas = JSON.parse(readFileSync(cheminCas, 'utf8'));

test('reference/cases.json contient les 10 cas de test', () => {
  assert.equal(cas.length, 10);
});

test('chaque cas a un résultat attendu pour chacun de ses trous', () => {
  for (const unCas of cas) {
    assert.equal(unCas.expected.holes.length, unCas.holes_d.length, `cas ${unCas.id}`);
  }
});

test('le moteur donne les positions attendues à ±0,1 mm', { todo: 'moteur pas encore écrit' });
