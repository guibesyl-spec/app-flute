// Écran « Feuille de calcul » : saisie, recalcul à chaque modification, tableau des trous, schéma, mes projets.

import { calculerFlute } from '../moteur/index.js';
import { typesFlutes } from '../config/types-flutes.js';
import { gammes } from '../config/gammes.js';
import { presets } from '../config/presets.js';
import { toniques, nomDeNote, parametresDeLaSaisie, ajusterDiametres, mm, perceConseillee, appliquerProposition } from './logique.js';
import { planHtml } from './plan.js';
import { listerProjets, enregistrerProjet, supprimerProjet, nouvelId } from './stockage.js';

const $ = (id) => document.getElementById(id);
const options = (select, liste) => {
  select.innerHTML = liste.map(([valeur, texte]) => `<option value="${valeur}">${texte}</option>`).join('');
};
const echapper = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// La saisie en cours (un projet), et le dernier résultat calculé (null si la saisie est incomplète).
let saisie;
let dernierResultat = null;

function depuisPreset(p) {
  return {
    id: nouvelId(), nom: p.nom, type: p.type, tonique: p.tonique, octave: p.octave,
    diapason: p.diapason, temperature: p.temperature, gamme: p.gamme, gammeLibre: '',
    nbTrous: p.nbTrous, diametres: [...p.diametres], perce: p.perce, paroi: p.paroi,
    embouchure: { ...p.embouchure }, main: p.main,
  };
}

// ---------- Remplir les menus ----------
options($('preset'), [['', '—'], ...presets.map((p, i) => [i, p.nom])]);
options($('type'), Object.entries(typesFlutes).map(([cle, t]) => [cle, t.nom]));
options($('tonique'), toniques.map((n) => [n, n]));
options($('octave'), [3, 4, 5, 6].map((o) => [o, o]));
options($('gamme'), [...Object.entries(gammes).map(([cle, g]) => [cle, `${g.libelle} (${g.intervalles.length} notes)`]), ['libre', 'Gamme libre…']]);
options($('nbTrous'), [3, 4, 5, 6, 7, 8].map((n) => [n, n]));

// ---------- Saisie → écran ----------
function afficherSaisie() {
  for (const champ of ['nom', 'type', 'tonique', 'octave', 'diapason', 'temperature', 'gamme', 'gammeLibre', 'perce', 'paroi', 'main']) {
    $(champ).value = saisie[champ];
  }
  if (saisie.gamme === 'libre') saisie.nbTrous = Math.max(1, saisie.gammeLibre.trim().split(/[\s;]+|,\s+/).filter(Boolean).length);
  $('nbTrous').value = saisie.nbTrous;
  $('nbTrous').disabled = saisie.gamme === 'libre';
  $('bloc-libre').classList.toggle('cache', saisie.gamme !== 'libre');

  const fenetre = typesFlutes[saisie.type].embouchure === 'fenetre';
  $('emb-fenetre').classList.toggle('cache', !fenetre);
  $('emb-lateral').classList.toggle('cache', fenetre);
  $('embDiametre').value = saisie.embouchure.diametre ?? '';
  $('embLongueur').value = saisie.embouchure.longueur ?? '';
  $('embLargeur').value = saisie.embouchure.largeur ?? '';

  saisie.diametres = ajusterDiametres(saisie.diametres, saisie.nbTrous);
  $('diametres').innerHTML = saisie.diametres
    .map((d, i) => `<label>Trou ${i + 1}<input data-trou="${i}" type="number" inputmode="decimal" step="0.1" value="${d}"></label>`)
    .join('');
}

// ---------- Écran → saisie ----------
function lireSaisie(evenement) {
  const id = evenement.target.id;
  for (const champ of ['nom', 'type', 'tonique', 'octave', 'diapason', 'temperature', 'gamme', 'gammeLibre', 'perce', 'paroi', 'main']) {
    saisie[champ] = $(champ).value;
  }
  saisie.octave = Number(saisie.octave);
  saisie.nbTrous = Number($('nbTrous').value);
  if (id === 'gamme' && saisie.gamme !== 'libre') saisie.nbTrous = Math.min(gammes[saisie.gamme].intervalles.length, Math.max(saisie.nbTrous, 3));
  if (id === 'gamme' && saisie.gamme === 'libre' && !saisie.gammeLibre) {
    saisie.gammeLibre = gammes.majeure.intervalles.join(' ');
  }
  if (id === 'type') {
    const fenetre = typesFlutes[saisie.type].embouchure === 'fenetre';
    saisie.embouchure = fenetre ? { longueur: 5, largeur: 10 } : { diametre: 10 };
  } else {
    const fenetre = typesFlutes[saisie.type].embouchure === 'fenetre';
    saisie.embouchure = fenetre
      ? { longueur: $('embLongueur').value, largeur: $('embLargeur').value }
      : { diametre: $('embDiametre').value };
  }
  saisie.diametres = [...document.querySelectorAll('[data-trou]')].map((e) => Number(e.value));
  // Les champs dont la forme dépend d'un choix sont redessinés ; les autres gardent le curseur.
  if (['type', 'gamme', 'nbTrous', 'gammeLibre'].includes(id)) afficherSaisie();
  calculer();
}

// ---------- Calcul et résultat ----------
function calculer() {
  const zone = $('resultat');
  try {
    $('perceConseil').textContent = `Perce conseillée pour cette flûte : ${mm(perceConseillee(saisie))} mm.`;
  } catch {
    $('perceConseil').textContent = '';
  }
  let r;
  dernierResultat = null;
  $('plan-pdf').disabled = true;
  try {
    r = calculerFlute(parametresDeLaSaisie(saisie));
    dernierResultat = r;
    $('plan-pdf').disabled = false;
  } catch (e) {
    zone.innerHTML = `<p class="erreur">${echapper(e.message)}</p>`;
    return;
  }
  const trous = [...r.trous].reverse(); // affichage du haut (embouchure) vers le bas
  zone.innerHTML = `
    <div class="resume">
      <div><b>${mm(r.longueurTube)}</b><span>Tube depuis l'embouchure (mm)</span></div>
      <div><b>${nomDeNote(Math.log2(r.frequenceFondamentale / Number(saisie.diapason)) * 12)}</b><span>${r.frequenceFondamentale.toFixed(1).replace('.', ',')} Hz</span></div>
      <div><b><span class="pastille ${r.statut}"></span></b><span>${{ vert: 'Tout est jouable', orange: 'À surveiller', rouge: 'Problème' }[r.statut]}</span></div>
    </div>
    <table>
      <thead><tr><th>Trou</th><th>Note</th><th>Depuis l'embouchure</th><th>Depuis le bas</th><th>Écart</th></tr></thead>
      <tbody>${trous.map(ligneTrou).join('')}</tbody>
    </table>
    ${schema(r)}
    <p class="aide">C_emb ${mm(r.correctionEmbouchure)} mm · C_end ${mm(r.correctionBout)} mm · son à ${r.vitesseSon.toFixed(1).replace('.', ',')} m/s. Distances en mm, mesurées au centre de chaque trou.</p>`;
}

function ligneTrou(t) {
  const messages = t.messages.map((m) => `<p class="${t.statut}-t">${echapper(m)}</p>`).join('');
  return `
    <tr>
      <td><span class="pastille ${t.statut}"></span> ${t.numero}</td>
      <td class="note">${nomDeNote(t.demiTons)}<small>${Math.round(t.frequence)} Hz</small></td>
      <td class="pos">${mm(t.positionEmbouchure)}</td>
      <td>${mm(t.positionBas)}</td>
      <td>${mm(t.ecartTrouDessus)}</td>
    </tr>
    ${messages ? `<tr class="messages"><td colspan="5">${messages}</td></tr>` : ''}`;
}

// Schéma de la flûte à l'échelle : embouchure à gauche, bout à droite.
// Les noms de notes alternent au-dessus et au-dessous du tube pour ne pas se chevaucher.
function schema(r) {
  const largeur = 1000, marge = 40, echelle = (largeur - 2 * marge) / r.longueurTube;
  const perceMax = Math.max(...r.trous.map((t) => t.perceLocale));
  const epaisseur = Math.max(70, perceMax * echelle * 1.6);
  const y = 70 + epaisseur / 2, hauteur = y + epaisseur / 2 + 110;
  const couleurs = { vert: '#3ddc84', orange: '#ff9f1a', rouge: '#ff4d4d' };
  const trous = r.trous.map((t, i) => {
    const x = marge + t.positionEmbouchure * echelle;
    const rayon = Math.max(9, (t.diametre / 2) * echelle);
    const dessus = i % 2 === 0;
    const yTexte = dessus ? y - epaisseur / 2 - 16 : y + epaisseur / 2 + 44;
    return `<circle cx="${x}" cy="${y}" r="${rayon}" fill="${couleurs[t.statut]}" stroke="#000" stroke-width="3"/>
      <text x="${x}" y="${yTexte}" fill="#fff" font-size="38" font-weight="700" text-anchor="middle">${nomDeNote(t.demiTons).replace(/-?\d+$/, '')}</text>`;
  }).join('');
  return `<svg class="schema" viewBox="0 0 ${largeur} ${hauteur}" role="img" aria-label="Schéma de la flûte à l'échelle">
    <rect x="${marge}" y="${y - epaisseur / 2}" width="${largeur - 2 * marge}" height="${epaisseur}" rx="10" fill="#7a5a3a" stroke="#c8a27a" stroke-width="3"/>
    <rect x="${marge - 10}" y="${y - 10}" width="20" height="20" fill="#000" stroke="#ffd400" stroke-width="4"/>
    ${trous}
    <text x="${marge - 10}" y="${hauteur - 10}" fill="#c8c8c8" font-size="32">embouchure</text>
    <text x="${largeur - marge}" y="${hauteur - 10}" fill="#c8c8c8" font-size="32" text-anchor="end">${mm(r.longueurTube)} mm</text>
  </svg>`;
}

// ---------- Mes projets ----------
async function afficherProjets() {
  const liste = $('projets');
  try {
    const projets = await listerProjets();
    liste.innerHTML = projets.length
      ? projets.map((p) => `<li><span>${echapper(p.nom || 'Sans nom')}</span>
          <button class="petit secondaire" data-action="ouvrir" data-id="${p.id}">Ouvrir</button>
          <button class="petit secondaire" data-action="dupliquer" data-id="${p.id}">Dupliquer</button>
          <button class="petit secondaire" data-action="supprimer" data-id="${p.id}">Suppr.</button></li>`).join('')
      : '<li><span>Aucun projet enregistré.</span></li>';
  } catch {
    liste.innerHTML = '<li><span>Enregistrement indisponible sur cet appareil.</span></li>';
  }
}

$('projets').addEventListener('click', async (e) => {
  const bouton = e.target.closest('button[data-action]');
  if (!bouton) return;
  const projet = (await listerProjets()).find((p) => p.id === bouton.dataset.id);
  if (!projet) return;
  if (bouton.dataset.action === 'ouvrir') saisie = structuredClone(projet);
  if (bouton.dataset.action === 'dupliquer') {
    saisie = { ...structuredClone(projet), id: nouvelId(), nom: `${projet.nom} (copie)` };
    await enregistrerProjet(saisie);
  }
  if (bouton.dataset.action === 'supprimer') {
    if (!window.confirm(`Supprimer « ${projet.nom} » ?`)) return;
    await supprimerProjet(projet.id);
  }
  afficherSaisie(); calculer(); afficherProjets();
  window.scrollTo({ top: 0 });
});

$('enregistrer').addEventListener('click', async () => {
  await enregistrerProjet(saisie);
  $('enregistrer').textContent = 'Enregistré ✓';
  setTimeout(() => { $('enregistrer').textContent = 'Enregistrer'; }, 1500);
  afficherProjets();
});

// Plan PDF : on remplit le plan, puis on ouvre l'impression du navigateur (choisir « Enregistrer en PDF »).
// Le titre de la page devient le nom proposé pour le fichier PDF.
$('plan-pdf').addEventListener('click', () => {
  if (!dernierResultat) return;
  $('plan').innerHTML = planHtml(saisie, dernierResultat);
  const titre = document.title;
  document.title = `Plan - ${saisie.nom || 'flûte'}`;
  window.addEventListener('afterprint', () => { document.title = titre; }, { once: true });
  window.print();
});

$('nouveau').addEventListener('click', () => {
  saisie = depuisPreset(presets[0]);
  saisie.nom = 'Nouveau projet';
  afficherSaisie(); calculer();
  window.scrollTo({ top: 0 });
});

$('preset').addEventListener('change', () => {
  const p = presets[Number($('preset').value)];
  if (!p) return;
  const id = saisie.id;
  saisie = { ...depuisPreset(p), id };
  $('preset').value = '';
  afficherSaisie(); calculer();
});

// Proposer la perce et les diamètres des trous, pour partir de valeurs sans erreur.
$('proposer').addEventListener('click', () => {
  try {
    const { saisie: nouvelle, message } = appliquerProposition(saisie);
    saisie = nouvelle;
    afficherSaisie(); calculer();
    $('proposition').textContent = message;
  } catch (e) {
    $('proposition').textContent = `Proposition impossible : ${e.message}`;
  }
});

$('feuille').addEventListener('input', (e) => {
  if (e.target.id === 'preset') return;
  $('proposition').textContent = '';
  lireSaisie(e);
});

// ---------- Démarrage ----------
saisie = depuisPreset(presets[0]);
afficherSaisie();
calculer();
afficherProjets();
