// Plan imprimable de la flûte (bouton « Plan PDF ») : on l'imprime avec le navigateur, ou « Enregistrer en PDF ».
// Page 1 : la fiche (réglages, tableau des trous, remarques, vue d'ensemble à l'échelle).
// Pages suivantes : le gabarit à l'échelle 1:1, découpé en bandes à coller bout à bout.
// Ce fichier ne touche pas à la page : il fabrique seulement du texte HTML, ce qui permet de le tester avec node --test.
// Les dessins sont en SVG avec le millimètre comme unité : imprimé à 100 %, 1 mm du dessin = 1 mm sur le papier.

import { typesFlutes } from '../config/types-flutes.js';
import { gammes } from '../config/gammes.js';
import { reglagesPlan } from '../config/plan.js';
import { perceA } from '../moteur/formules.js';
import { nomDeNote, lirePerce, mm } from './logique.js';

const echapper = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Nombre pour le SVG (point décimal, 2 décimales au plus).
const n = (x) => String(Math.round(x * 100) / 100);
const sansOctave = (note) => note.replace(/-?\d+( [+-]\d+ c)?$/, '$1').trim();
const LIBELLES_STATUT = { vert: 'OK', orange: 'À surveiller', rouge: 'Problème' };

/**
 * Fabrique le plan complet.
 * saisie : la saisie de l'écran (projet en cours) ; resultat : ce que renvoie calculerFlute ; date : objet Date.
 */
export function planHtml(saisie, resultat, date = new Date(), reglages = reglagesPlan) {
  const geo = geometrie(saisie, resultat);
  return `<article class="plan">
    ${pageFiche(saisie, resultat, geo, date, reglages)}
    ${pagesGabarit(resultat, geo, reglages)}
  </article>`;
}

// ---------- Ce qu'il faut savoir pour dessiner ----------
function geometrie(saisie, r) {
  const perce = lirePerce(saisie.perce);
  const paroi = Number(saisie.paroi);
  const fenetre = typesFlutes[saisie.type].embouchure === 'fenetre';
  const emb = fenetre
    ? { fenetre: true, longueur: Number(saisie.embouchure.longueur), largeur: Number(saisie.embouchure.largeur) }
    : { fenetre: false, diametre: Number(saisie.embouchure.diametre) };
  const exterieur = (x) => perceA(perce, x) + 2 * paroi;
  const longueur = r.longueurTube;
  let diametreMax = 0;
  for (let x = 0; x <= longueur; x += 5) diametreMax = Math.max(diametreMax, exterieur(x));
  return { perce, paroi, emb, exterieur, longueur, diametreMax: Math.max(diametreMax, exterieur(longueur)) };
}

// ---------- Page 1 : la fiche ----------
function pageFiche(saisie, r, geo, date, reglages) {
  const type = typesFlutes[saisie.type];
  const fondamentale = nomDeNote(Math.log2(r.frequenceFondamentale / Number(saisie.diapason)) * 12);
  const gamme = saisie.gamme === 'libre' ? `Gamme libre (${echapper(saisie.gammeLibre)})` : echapper(gammes[saisie.gamme]?.libelle ?? saisie.gamme);
  const perce = typeof geo.perce === 'number'
    ? `${mm(geo.perce)} mm`
    : geo.perce.map(([x, b]) => `${mm(b)} mm à ${mm(x)}`).join(', ');
  const embouchure = geo.emb.fenetre
    ? `Fenêtre ${mm(geo.emb.longueur)} × ${mm(geo.emb.largeur)} mm`
    : `Trou Ø ${mm(geo.emb.diametre)} mm`;
  const zero = geo.emb.fenetre ? 'l’arête du biseau (bord de la fenêtre côté bout)' : 'le centre du trou d’embouchure';
  const trous = [...r.trous].reverse(); // du haut (embouchure) vers le bas, comme on lit la flûte
  const remarques = trous.flatMap((t) => t.messages.map((m) => `<li><b>Trou ${t.numero}</b> : ${echapper(m)}</li>`));

  return `<section class="plan-page">
    <header class="plan-entete">
      <h1>${echapper(saisie.nom || 'Flûte sans nom')}</h1>
      <p>${echapper(type.nom)} · fondamentale ${fondamentale} (${mm(r.frequenceFondamentale)} Hz) · La = ${echapper(saisie.diapason)} Hz · ${echapper(saisie.temperature)} °C</p>
      <p class="plan-date">Plan imprimé le ${date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
    </header>

    <div class="plan-cles">
      <div><b>${mm(r.longueurTube)} mm</b><span>Longueur du tube, de l’embouchure (0) au bout</span></div>
      <div><b>${perce}</b><span>Perce intérieure</span></div>
      <div><b>${mm(geo.paroi)} mm</b><span>Paroi</span></div>
      <div><b>${embouchure}</b><span>Embouchure</span></div>
    </div>

    <table class="plan-trous">
      <thead><tr>
        <th>Trou</th><th>Note</th><th>Fréq.</th><th>Ø à percer</th>
        <th>Depuis l’embouchure</th><th>Depuis le bout</th><th>Écart au trou du dessus</th><th>État</th>
      </tr></thead>
      <tbody>${trous.map((t) => `<tr>
        <td>${t.numero}</td>
        <td>${nomDeNote(t.demiTons)}</td>
        <td>${mm(t.frequence)} Hz</td>
        <td>${mm(t.diametre)} mm</td>
        <td class="plan-pos">${mm(t.positionEmbouchure)}</td>
        <td>${mm(t.positionBas)}</td>
        <td>${t.ecartTrouDessus === null ? '—' : mm(t.ecartTrouDessus)}</td>
        <td><span class="plan-etat ${t.statut}">${LIBELLES_STATUT[t.statut]}</span></td>
      </tr>`).join('')}</tbody>
    </table>
    <p class="plan-note">Distances en mm, au <b>centre</b> de chaque trou. Le 0 est ${zero}. Trou 1 = le plus près du bout.
      Gamme : ${gamme}. Corrections : embouchure ${mm(r.correctionEmbouchure)} mm, bout ${mm(r.correctionBout)} mm ; son à ${mm(r.vitesseSon)} m/s.</p>
    ${remarques.length ? `<div class="plan-remarques"><h2>À vérifier</h2><ul>${remarques.join('')}</ul></div>` : ''}

    ${vueEnsemble(r, geo, reglages)}
    <p class="plan-note">Percer d’abord un peu plus petit, jouer la note, puis agrandir : le gabarit 1:1 est sur la page suivante.</p>
  </section>`;
}

// Vue d'ensemble à l'échelle 1:N, la plus grande échelle qui tient dans la largeur de la feuille.
function vueEnsemble(r, geo, reglages) {
  const debut = -reglages.tete - 6;
  const fin = geo.longueur + 6;
  const N = reglages.echellesVueEnsemble.find((e) => (fin - debut) / e <= reglages.largeurUtile)
    ?? reglages.echellesVueEnsemble.at(-1);
  // Les textes sont multipliés par N pour garder la même taille sur le papier.
  const t = (taille) => taille * N;
  const yTube = t(9);
  const D = geo.diametreMax;
  const axe = yTube + D / 2;
  const hauteur = yTube + D + t(9);
  const trous = r.trous.map((trou, i) => {
    const x = trou.positionEmbouchure;
    const dessus = i % 2 === 0;
    const yTexte = dessus ? yTube - t(2) : yTube + D + t(4.5);
    return `<circle cx="${n(x)}" cy="${n(axe)}" r="${n(trou.diametre / 2)}" class="trou-${trou.statut}"/>
      <text x="${n(x)}" y="${n(yTexte)}" font-size="${n(t(3))}" text-anchor="middle" font-weight="700">${trou.numero} · ${sansOctave(nomDeNote(trou.demiTons))}</text>`;
  }).join('');
  return `<h2>Vue d’ensemble <span class="plan-echelle">(échelle 1:${N})</span></h2>
    <svg class="plan-svg" width="${n((fin - debut) / N)}mm" height="${n(hauteur / N)}mm" viewBox="${n(debut)} 0 ${n(fin - debut)} ${n(hauteur)}">
      ${silhouette(geo, -reglages.tete, geo.longueur, yTube, N)}
      ${embouchureSvg(geo, axe, N)}
      ${trous}
      <text x="0" y="${n(hauteur - t(1))}" font-size="${n(t(2.6))}">0</text>
      <text x="${n(geo.longueur)}" y="${n(hauteur - t(1))}" font-size="${n(t(2.6))}" text-anchor="end">${mm(geo.longueur)} mm</text>
    </svg>`;
}

// ---------- Pages suivantes : le gabarit 1:1 ----------
function pagesGabarit(r, geo, reglages) {
  const bandes = decouperEnBandes(geo.longueur, reglages);
  const marge = (reglages.largeurUtile - reglages.longueurBande) / 2;
  const B = reglages.barreControle;
  return `<section class="plan-gabarit">
    <h2>Gabarit à l’échelle 1:1</h2>
    <ol class="plan-mode">
      <li>Imprimer en <b>taille réelle</b> (échelle 100 %, « Ajuster à la page » désactivé).</li>
      <li>Mesurer la barre ci-dessous à la règle : elle doit faire exactement ${B} mm. Sinon, revoir l’échelle d’impression.</li>
      <li>Découper les ${bandes.length} bandes. Superposer les zones grisées en faisant coïncider les graduations, puis coller.</li>
      <li>Aligner le 0 sur ${geo.emb.fenetre ? 'l’arête du biseau' : 'le centre de l’embouchure'}, scotcher le long du tube, pointer le centre de chaque trou au pointeau.</li>
    </ol>
    <svg class="plan-svg" width="${B + 2}mm" height="9mm" viewBox="-1 0 ${B + 2} 9">
      <line x1="0" y1="3" x2="${B}" y2="3" stroke="#000" stroke-width="0.6"/>
      <line x1="0" y1="0.5" x2="0" y2="5.5" stroke="#000" stroke-width="0.3"/>
      <line x1="${B}" y1="0.5" x2="${B}" y2="5.5" stroke="#000" stroke-width="0.3"/>
      <text x="${B / 2}" y="8.4" font-size="2.6" text-anchor="middle">barre de contrôle : ${B} mm</text>
    </svg>
    ${bandes.map((b, i) => bande(r, geo, b, i, bandes.length, marge, reglages)).join('')}
  </section>`;
}

// Découpe le tube (tête comprise) en bandes qui se recouvrent. Renvoie les débuts et fins de chaque bande, en mm.
export function decouperEnBandes(longueur, reglages = reglagesPlan) {
  const pas = reglages.longueurBande - reglages.recouvrement;
  const bandes = [];
  let debut = -reglages.tete;
  for (;;) {
    if (debut + reglages.longueurBande >= longueur + 3) {
      // Dernière bande : raccourcie juste après le bout du tube.
      const fin = Math.max(debut + reglages.recouvrement + 5, Math.ceil(longueur + 6));
      bandes.push({ debut, fin: Math.min(fin, debut + reglages.longueurBande) });
      break;
    }
    bandes.push({ debut, fin: debut + reglages.longueurBande });
    debut += pas;
  }
  return bandes;
}

function bande(r, geo, { debut, fin }, i, total, marge, reglages) {
  const D = geo.diametreMax;
  const yTube = 10;
  const axe = yTube + D / 2;
  const yRegle = yTube + D + 2;
  const hauteur = yRegle + 17;
  const rec = reglages.recouvrement;
  const dedans = (x) => x >= debut - 0.01 && x <= fin + 0.01;

  // Zones de recouvrement, grisées, au début (sauf 1re bande) et à la fin (sauf dernière).
  const gris = [];
  if (i > 0) gris.push([debut, debut + rec]);
  if (i < total - 1) gris.push([fin - rec, fin]);
  const zones = gris.map(([a, b]) => `<rect x="${n(a)}" y="0" width="${n(b - a)}" height="${n(hauteur)}" fill="#000" fill-opacity="0.13"/>`).join('');

  // Règle graduée en mm depuis l'embouchure.
  let graduations = '';
  for (let x = Math.ceil(debut); x <= fin; x++) {
    const long = x % 10 === 0 ? 3.5 : x % 5 === 0 ? 2.2 : 1.2;
    graduations += `<line x1="${x}" y1="${n(yRegle)}" x2="${x}" y2="${n(yRegle + long)}"/>`;
    if (x % 10 === 0) graduations += `<text x="${x}" y="${n(yRegle + 6)}" font-size="2.2" text-anchor="middle" stroke="none">${x}</text>`;
  }

  const trous = r.trous.filter((t) => dedans(t.positionEmbouchure)).map((t) => {
    const x = t.positionEmbouchure;
    const rayon = t.diametre / 2;
    return `<line x1="${n(x)}" y1="${n(yTube - 1)}" x2="${n(x)}" y2="${n(yRegle + 3.5)}" stroke="#000" stroke-width="0.15"/>
      <circle cx="${n(x)}" cy="${n(axe)}" r="${n(rayon)}" fill="#fff" stroke="#000" stroke-width="0.3"/>
      <line x1="${n(x - rayon - 1.5)}" y1="${n(axe)}" x2="${n(x + rayon + 1.5)}" y2="${n(axe)}" stroke="#000" stroke-width="0.15"/>
      <text x="${n(x)}" y="${n(yTube - 5)}" font-size="3" font-weight="700" text-anchor="middle">T${t.numero}</text>
      <text x="${n(x)}" y="${n(yTube - 1.8)}" font-size="2.4" text-anchor="middle">${sansOctave(nomDeNote(t.demiTons))} Ø${mm(t.diametre)}</text>
      <text x="${n(x)}" y="${n(yRegle + 10.5)}" font-size="3" font-weight="700" text-anchor="middle">${mm(x)}</text>`;
  }).join('');

  const L = geo.longueur;
  const bout = dedans(L)
    ? `<line x1="${n(L)}" y1="${n(yTube - 2)}" x2="${n(L)}" y2="${n(yTube + D + 2)}" stroke="#000" stroke-width="0.5"/>
       <text x="${n(L)}" y="${n(yRegle + 14.5)}" font-size="2.6" text-anchor="end">bout : couper ici (${mm(L)})</text>`
    : '';
  const zero = dedans(0)
    ? `<text x="0" y="${n(yRegle + 14.5)}" font-size="2.6">0 = ${geo.emb.fenetre ? 'biseau' : 'centre embouchure'}</text>`
    : '';

  return `<div class="plan-bande">
    <p>Bande ${i + 1} sur ${total} · de ${Math.round(debut)} à ${Math.round(fin)} mm${i < total - 1 ? ' · la zone grisée de droite se pose sous la bande suivante' : ''}</p>
    <svg class="plan-svg" width="${n(fin - debut + 2 * marge)}mm" height="${n(hauteur)}mm" viewBox="${n(debut - marge)} 0 ${n(fin - debut + 2 * marge)} ${n(hauteur)}">
      <line x1="${n(debut)}" y1="0" x2="${n(debut)}" y2="${n(hauteur)}" stroke="#000" stroke-width="0.2" stroke-dasharray="1.5 1"/>
      <line x1="${n(fin)}" y1="0" x2="${n(fin)}" y2="${n(hauteur)}" stroke="#000" stroke-width="0.2" stroke-dasharray="1.5 1"/>
      ${silhouette(geo, Math.max(debut, -reglages.tete), Math.min(fin, L), yTube, 1)}
      ${dedans(0) ? embouchureSvg(geo, axe, 1) : ''}
      ${zones}
      <line x1="${n(debut)}" y1="${n(yRegle)}" x2="${n(fin)}" y2="${n(yRegle)}" stroke="#000" stroke-width="0.25"/>
      <g stroke="#000" stroke-width="0.12">${graduations}</g>
      ${trous}${bout}${zero}
    </svg>
  </div>`;
}

// ---------- Morceaux de dessin communs ----------

// Contour extérieur du tube entre a et b (mm depuis l'embouchure), centré sur l'axe. La tête (x < 0) en pointillés.
function silhouette(geo, a, b, yTube, N) {
  const D = geo.diametreMax;
  const axe = yTube + D / 2;
  const trait = 0.3 * N;
  const morceau = (x0, x1, pointilles) => {
    if (x1 <= x0) return '';
    const xs = [];
    for (let x = x0; x < x1; x += 5) xs.push(x);
    xs.push(x1);
    const haut = xs.map((x) => `${n(x)},${n(axe - geo.exterieur(Math.max(0, x)) / 2)}`);
    const bas = xs.reverse().map((x) => `${n(x)},${n(axe + geo.exterieur(Math.max(0, x)) / 2)}`);
    return `<polygon points="${[...haut, ...bas].join(' ')}" fill="${pointilles ? 'none' : '#f3ead9'}" stroke="#000" stroke-width="${n(trait)}"${pointilles ? ` stroke-dasharray="${n(1.5 * N)} ${n(1 * N)}"` : ''}/>`;
  };
  return `${morceau(a, Math.min(b, 0), true)}${morceau(Math.max(a, 0), b, false)}
    <line x1="${n(a)}" y1="${n(axe)}" x2="${n(b)}" y2="${n(axe)}" stroke="#888" stroke-width="${n(0.12 * N)}" stroke-dasharray="${n(4 * N)} ${n(1 * N)} ${n(1 * N)} ${n(1 * N)}"/>`;
}

// Embouchure : trou rond centré sur 0, ou fenêtre qui se termine au biseau (0).
function embouchureSvg(geo, axe, N) {
  const trait = n(0.3 * N);
  if (geo.emb.fenetre) {
    const { longueur, largeur } = geo.emb;
    return `<rect x="${n(-longueur)}" y="${n(axe - largeur / 2)}" width="${n(longueur)}" height="${n(largeur)}" fill="#555" stroke="#000" stroke-width="${trait}"/>`;
  }
  return `<circle cx="0" cy="${n(axe)}" r="${n(geo.emb.diametre / 2)}" fill="#555" stroke="#000" stroke-width="${trait}"/>`;
}
