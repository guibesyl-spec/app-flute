// Tests des règles du moteur qui ne sont pas couvertes par les 10 cas de référence.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculerFlute, notesDeLaGamme, ecartCents, perceA, diametreEquivalentFenetre } from '../moteur/index.js';
import { cas, parametresDuCas } from './outils.js';
const cas4 = cas.find((c) => c.id === 4);

test('trou trop petit : statut rouge et diamètre minimal proposé (cas 4 avec des trous de 8 mm)', () => {
  const p = { ...parametresDuCas(cas4), diametresTrous: [8, 8, 8, 8, 8] };
  const r = calculerFlute(p);
  const tropPetits = r.trous.filter((t) => t.diametreMinimal !== undefined);
  assert.ok(tropPetits.length >= 1, 'au moins un trou doit être signalé trop petit');
  for (const t of tropPetits) {
    assert.equal(t.statut, 'rouge');
    // Avec 9 mm partout (cas 4 normal), tout se place : le minimum est donc entre 8 et 9 mm.
    assert.ok(t.diametreMinimal > 8 && t.diametreMinimal < 9, `diamètre minimal ${t.diametreMinimal}`);
    assert.match(t.messages.join(' '), /trop petit/);
    // Le trou juste au-dessus est signalé impossible à placer.
    assert.equal(r.trous[t.numero].impossible, true);
  }
  assert.equal(r.statut, 'rouge');
});

test('cas 4 normal (trous de 9 mm) : aucun trou impossible', () => {
  const r = calculerFlute(parametresDuCas(cas4));
  assert.ok(r.trous.every((t) => !t.impossible && t.diametreMinimal === undefined));
});

test('la NAF n\'a pas de contrôle de coupure', () => {
  const r = calculerFlute(parametresDuCas(cas4));
  for (const t of r.trous) assert.ok(!t.messages.some((m) => m.includes('coupure')));
});

test('gamme par défaut : une NAF en La sans notesTrous prend la pentatonique mineure', () => {
  const p = { ...parametresDuCas(cas4) };
  delete p.notesTrous;
  const r = calculerFlute(p);
  assert.deepEqual(r.trous.map((t) => t.demiTons), [3, 5, 7, 10, 12]);
});

test('écart de la main : petite main plus sévère que grande main', () => {
  const p = parametresDuCas(cas.find((c) => c.id === 6));
  const petite = calculerFlute({ ...p, main: 'petite' });
  const grande = calculerFlute({ ...p, main: 'grande' });
  const rougesMain = (r) => r.trous.filter((t) => t.messages.some((m) => m.includes('main'))).length;
  assert.ok(rougesMain(petite) >= rougesMain(grande));
});

test('écart en cents : une octave = 1200 cents, un demi-ton ≈ 100 cents', () => {
  assert.equal(Math.round(ecartCents(880, 440)), 1200);
  assert.equal(Math.round(ecartCents(440 * 2 ** (1 / 12), 440)), 100);
});

test('perce mesurée : interpolation entre les points', () => {
  const perce = [[0, 21], [150, 20], [300, 19]];
  assert.equal(perceA(perce, 75), 20.5);
  assert.equal(perceA(perce, -10), 21);
  assert.equal(perceA(perce, 999), 19);
});

test('fenêtre : diamètre de même surface', () => {
  const d = diametreEquivalentFenetre(5, 10);
  assert.ok(Math.abs((Math.PI * d * d) / 4 - 50) < 1e-9);
});

test('type inconnu : message clair', () => {
  assert.throws(() => calculerFlute({ ...parametresDuCas(cas4), type: 'cornemuse' }), /Type de flûte inconnu/);
});

test('gamme au choix : une flûte bambou en Sol en Hijaz', () => {
  const p = { ...parametresDuCas(cas.find((c) => c.id === 9)), gamme: 'hijaz' };
  delete p.notesTrous;
  const r = calculerFlute(p);
  assert.deepEqual(r.trous.map((t) => t.demiTons - p.fondamentale), [1, 4, 5, 7, 8, 10]);
  // Les trous montent bien vers l'embouchure.
  r.trous.slice(1).forEach((t, i) => assert.ok(t.positionEmbouchure < r.trous[i].positionEmbouchure));
});

test('gamme trop courte pour le nombre de trous : message clair', () => {
  assert.throws(() => notesDeLaGamme('akebono', 0, 6), /n'a que 5 notes pour 6 trous/);
});

test('toutes les gammes de la bibliothèque donnent des notes qui montent', async () => {
  const { gammes } = await import('../config/gammes.js');
  for (const [nom, g] of Object.entries(gammes)) {
    g.intervalles.slice(1).forEach((x, i) => assert.ok(x > g.intervalles[i], nom));
  }
});
