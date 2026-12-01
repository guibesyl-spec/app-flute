// Outils partagés par les tests.
import { readFileSync } from 'node:fs';

// Les 10 cas de référence (reference/cases.json).
export const cas = JSON.parse(readFileSync(new URL('../reference/cases.json', import.meta.url), 'utf8'));

// Type de flûte de chaque cas (voir la section 7 du cahier des charges).
const typeDuCas = { 1: 'whistle', 2: 'whistle', 3: 'whistle', 4: 'naf', 5: 'naf', 6: 'irlandaise', 7: 'baroque', 8: 'fifre', 9: 'bambou', 10: 'bambou' };

// Traduit un cas du fichier de référence en paramètres du moteur.
export function parametresDuCas(unCas) {
  return {
    type: typeDuCas[unCas.id],
    diapason: unCas.ref ?? 440,
    temperature: unCas.T,
    fondamentale: unCas.fund,
    notesTrous: unCas.holes_notes,
    diametresTrous: unCas.holes_d,
    perce: unCas.bore,
    paroi: unCas.wall,
    embouchure: unCas.emb_d !== undefined
      ? { diametre: unCas.emb_d }
      : { longueur: unCas.window[0], largeur: unCas.window[1] },
  };
}
