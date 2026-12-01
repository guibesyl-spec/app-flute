// Tests des 10 cas de référence (reference/cases.json) : le moteur doit donner les mêmes valeurs à ±0,1 mm.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculerFlute } from '../moteur/index.js';
import { cas, parametresDuCas } from './outils.js';

const proche = (obtenu, attendu, tolerance, message) =>
  assert.ok(Math.abs(obtenu - attendu) <= tolerance, `${message} : obtenu ${obtenu.toFixed(2)}, attendu ${attendu}`);

test('reference/cases.json contient les 10 cas de test', () => {
  assert.equal(cas.length, 10);
});

for (const unCas of cas) {
  test(`cas ${unCas.id} – ${unCas.name}`, () => {
    const r = calculerFlute(parametresDuCas(unCas));
    const e = unCas.expected;
    proche(r.vitesseSon, e.c, 0.01, 'vitesse du son (m/s)');
    proche(r.correctionEmbouchure, e.Cemb, 0.1, 'correction d\'embouchure');
    proche(r.correctionBout, e.Cend, 0.1, 'correction de bout');
    proche(r.longueurTube, e.tube, 0.1, 'longueur du tube');
    assert.equal(r.trous.length, e.holes.length);
    e.holes.forEach((h, i) => {
      const t = r.trous[i];
      proche(t.frequence, h.f, 0.01, `trou ${i + 1}, fréquence`);
      proche(t.positionEmbouchure, h.x, 0.1, `trou ${i + 1}, position depuis l'embouchure`);
      proche(t.positionBas, h.from_end, 0.1, `trou ${i + 1}, position depuis le bas`);
      proche(t.frequenceCoupure, h.fc, 1, `trou ${i + 1}, fréquence de coupure`);
    });
  });
}
