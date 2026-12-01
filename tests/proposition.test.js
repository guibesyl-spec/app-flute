// Tests de la proposition automatique des diamètres (moteur/proposition.js) et du bouton de l'écran.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proposerPerce, proposerDiametres, calculerFlute } from '../moteur/index.js';
import { forets } from '../config/forets.js';
import { typesFlutes } from '../config/types-flutes.js';
import { constantes } from '../config/constantes.js';
import { presets } from '../config/presets.js';
import { parametresDeLaSaisie, appliquerProposition } from '../ecrans/logique.js';
import { cas, parametresDuCas } from './outils.js';

const ORDRE = { vert: 0, orange: 1, rouge: 2 };
const nbRouges = (r) => r.trous.filter((t) => t.statut === 'rouge').length;

test('perce proposée : on retrouve la flûte de référence de chaque type', () => {
  assert.equal(proposerPerce('whistle', 5), 15); // Ré5
  assert.equal(proposerPerce('irlandaise', -7), 19); // Ré4
  assert.equal(proposerPerce('naf', 0), 22); // La4
  assert.equal(proposerPerce('baroque', -7, 415), 19); // Ré4 à 415 Hz
});

test('perce proposée : plus grosse pour une note plus grave, arrondie au demi-millimètre', () => {
  const grave = proposerPerce('naf', -3); // Fa#4
  assert.ok(grave > 22);
  assert.equal(grave % 0.5, 0);
  assert.ok(proposerPerce('whistle', 7) < 15); // Mi5
});

test('trous proposés : uniquement des forets de la liste, dans les limites du type et du doigt', () => {
  for (const p of presets) {
    const par = parametresDeLaSaisie({ ...p, gammeLibre: '' });
    const { diametres, resultat } = proposerDiametres(par);
    const type = typesFlutes[p.type];
    assert.equal(diametres.length, p.nbTrous);
    resultat.trous.forEach((t, i) => {
      assert.ok(forets.includes(diametres[i]), `${p.nom} : ${diametres[i]} mm n'est pas un foret`);
      assert.ok(diametres[i] <= constantes.diametreMaxDoigt, `${p.nom} : trou trop gros pour un doigt`);
      assert.ok(diametres[i] >= type.rapportTrouPerce.min * t.perceLocale - 0.5, `${p.nom} : trou trop petit pour la perce`);
    });
  }
});

test('trous proposés : jamais de trou impossible, et pas plus de trous rouges qu\'avec les diamètres du preset', () => {
  for (const p of presets) {
    const par = parametresDeLaSaisie({ ...p, gammeLibre: '' });
    const avant = calculerFlute(par);
    const { resultat } = proposerDiametres(par);
    assert.ok(resultat.trous.every((t) => !t.impossible && t.diametreMinimal === undefined), p.nom);
    assert.ok(ORDRE[resultat.statut] <= ORDRE[avant.statut], p.nom);
    assert.ok(nbRouges(resultat) <= nbRouges(avant), `${p.nom} : ${nbRouges(resultat)} trous rouges contre ${nbRouges(avant)}`);
  }
});

test('trous proposés : répare la NAF du cas 4 avec des trous de 8 mm (trou trop petit)', () => {
  const p = { ...parametresDuCas(cas.find((c) => c.id === 4)), diametresTrous: [8, 8, 8, 8, 8] };
  assert.equal(calculerFlute(p).statut, 'rouge');
  const { resultat } = proposerDiametres(p);
  assert.ok(resultat.trous.every((t) => !t.impossible && t.diametreMinimal === undefined));
});

test('tin whistle en Ré : la proposition est entièrement au vert', () => {
  const { resultat } = proposerDiametres(parametresDeLaSaisie({ ...presets[0], gammeLibre: '' }));
  assert.equal(resultat.statut, 'vert');
});

test('bouton de l\'écran : propose la perce puis les trous ; garde une perce mesurée', () => {
  const whistle = { ...presets[0], gammeLibre: '', perce: '25' };
  const { saisie, message } = appliquerProposition(whistle);
  assert.equal(saisie.perce, '15');
  assert.equal(saisie.diametres.length, 6);
  assert.match(message, /Perce 15,0 mm/);
  assert.equal(whistle.perce, '25', 'la saisie de départ n\'est pas modifiée');

  const bambou = { ...presets[5], gammeLibre: '' };
  const r = appliquerProposition(bambou);
  assert.equal(r.saisie.perce, bambou.perce);
  assert.match(r.message, /Perce mesurée gardée/);
});
