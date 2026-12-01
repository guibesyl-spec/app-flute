// Tests de la logique de l'écran « Feuille de calcul » (ecrans/logique.js) et des presets.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demiTonsDepuisLa, nomDeNote, lirePerce, lireIntervalles, parametresDeLaSaisie, ajusterDiametres } from '../ecrans/logique.js';
import { presets } from '../config/presets.js';
import { calculerFlute } from '../moteur/index.js';
import { cas } from './outils.js';

test('notes : La4 = 0, Ré5 = 5, Ré4 = −7, Si♭4 = 1', () => {
  assert.equal(demiTonsDepuisLa('La', 4), 0);
  assert.equal(demiTonsDepuisLa('Ré', 5), 5);
  assert.equal(demiTonsDepuisLa('Ré', 4), -7);
  assert.equal(demiTonsDepuisLa('La#', 4), 1);
});

test('noms de notes, avec les cents pour un quart de ton', () => {
  assert.equal(nomDeNote(0), 'La4');
  assert.equal(nomDeNote(5), 'Ré5');
  assert.equal(nomDeNote(-7), 'Ré4');
  assert.equal(nomDeNote(16), 'Do#6');
  assert.equal(nomDeNote(2.25), 'Si4 +25 c');
});

test('perce : un diamètre, ou des points position:diamètre', () => {
  assert.equal(lirePerce('19'), 19);
  assert.equal(lirePerce('21,5'), 21.5);
  assert.deepEqual(lirePerce('0:21, 150:20, 300:19'), [[0, 21], [150, 20], [300, 19]]);
  assert.throws(() => lirePerce('abc'), /Perce/);
  assert.throws(() => lirePerce('0:21'), /au moins 2 points/);
});

test('gamme libre : demi-tons séparés par des espaces, décimales acceptées', () => {
  assert.deepEqual(lireIntervalles('2 4 5 7'), [2, 4, 5, 7]);
  assert.deepEqual(lireIntervalles('1,5 3'), [1.5, 3]);
  assert.throws(() => lireIntervalles('2 -1'), /Gamme libre/);
});

test('diamètres ajustés au nombre de trous', () => {
  assert.deepEqual(ajusterDiametres([7, 8], 4), [7, 8, 8, 8]);
  assert.deepEqual(ajusterDiametres([7, 8, 9], 2), [7, 8]);
});

test('chaque preset donne les mêmes positions que son cas de test', () => {
  const correspondance = [1, 4, 6, 7, 8, 10];
  presets.forEach((p, i) => {
    const r = calculerFlute(parametresDeLaSaisie({ ...p, gammeLibre: '' }));
    const attendu = cas.find((c) => c.id === correspondance[i]).expected;
    r.trous.forEach((t, j) => assert.ok(Math.abs(t.positionEmbouchure - attendu.holes[j].x) <= 0.1, `${p.nom}, trou ${j + 1}`));
  });
});

test('gamme trop courte pour le nombre de trous : message clair', () => {
  const p = { ...presets[0], gamme: 'akebono', nbTrous: 6, gammeLibre: '' };
  assert.throws(() => parametresDeLaSaisie(p), /n'a que 5 notes/);
});
