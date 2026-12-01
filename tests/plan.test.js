// Tests du plan imprimable (ecrans/plan.js) : contenu de la fiche, découpe du gabarit 1:1 en bandes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planHtml, decouperEnBandes } from '../ecrans/plan.js';
import { parametresDeLaSaisie } from '../ecrans/logique.js';
import { presets } from '../config/presets.js';
import { reglagesPlan } from '../config/plan.js';
import { calculerFlute } from '../moteur/index.js';

const saisieDe = (p) => ({ ...p, gammeLibre: '' });
const calculer = (saisie) => calculerFlute(parametresDeLaSaisie(saisie));

test('la fiche contient la position de chaque trou au 0,1 mm et la longueur du tube', () => {
  const saisie = saisieDe(presets[0]); // Tin whistle en Ré : trous attendus 212,6 … 109,6 ; tube 261,8
  const html = planHtml(saisie, calculer(saisie), new Date(2026, 11, 1));
  for (const pos of ['212,6', '189,7', '178,7', '150,9', '131,7', '109,6', '261,8']) assert.ok(html.includes(pos), pos);
  assert.ok(html.includes('1 décembre 2026'));
  assert.ok(html.includes('Fenêtre 5,0 × 10,0 mm'));
});

test('le gabarit est à l’échelle 1:1 : largeur en mm = largeur du dessin', () => {
  for (const p of presets) {
    const saisie = saisieDe(p);
    const html = planHtml(saisie, calculer(saisie));
    const bandes = [...html.matchAll(/<div class="plan-bande">[\s\S]*?<svg class="plan-svg" width="([\d.]+)mm" height="([\d.]+)mm" viewBox="[-\d.]+ 0 ([\d.]+) ([\d.]+)"/g)];
    assert.ok(bandes.length >= 2, p.nom);
    for (const [, largeur, hauteur, vbLargeur, vbHauteur] of bandes) {
      assert.equal(Number(largeur), Number(vbLargeur));
      assert.equal(Number(hauteur), Number(vbHauteur));
      assert.ok(Number(largeur) <= reglagesPlan.largeurUtile + 0.01, `${p.nom} : bande trop large pour l'A4`);
    }
  }
});

test('les bandes couvrent tout le tube, de la tête au bout, en se recouvrant', () => {
  for (const longueur of [261.8, 373, 538.3]) {
    const bandes = decouperEnBandes(longueur);
    assert.equal(bandes[0].debut, -reglagesPlan.tete);
    assert.ok(bandes.at(-1).fin >= longueur + 3, `bout couvert pour ${longueur}`);
    for (let i = 1; i < bandes.length; i++) {
      assert.equal(bandes[i - 1].fin - bandes[i].debut, reglagesPlan.recouvrement);
    }
  }
});

test('un nom de projet avec des caractères spéciaux ne casse pas le plan', () => {
  const saisie = { ...saisieDe(presets[2]), nom: 'Flûte <test> & "essai"' };
  const html = planHtml(saisie, calculer(saisie));
  assert.ok(html.includes('Flûte &lt;test&gt; &amp; &quot;essai&quot;'));
});
