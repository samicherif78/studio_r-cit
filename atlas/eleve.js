// Mode élève : quatre cartes animées dans le temps, des zooms numérotés, peu de commandes.
import * as THREE from 'three';
import { EPOQUES, DENSITES, RISQUES, TYPES, GAINS, STATUTS, ELEVE, RUES } from './donnees.js';
import { charger, tex, donneesSociales } from './terrain.js';
import { creerBati } from './bati.js';
import { datesTours } from './quartiers.js';
const lin = h => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); }, M = Math;
const MOINS = '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>', PLUS = '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>', nb = v => v.toLocaleString('fr-FR');

export function creerEleve(A) {
  const { $, B, E, S, G, U } = A; let foyers = null, tours = null, pret = null, series = null, surf = null, t0 = null, t1 = null, bati = null, k = 0, vue = 0, zoom = null, rue = 0, lieu = null, y2 = 2020, jeu = null, anA = -1, ligne = null, dern = '', pose = 0, vu3d = 0;
  // ---------- éléments
  const h = document.createElement('div'); h.innerHTML = `
<section class="el vig" id="evig" aria-label="Explication"><header><h2></h2><button class="red" aria-expanded="true"></button></header><div class="cache" id="ecor"></div></section>
<section class="el vig" id="eleg" aria-label="Légende"><header><h2>Légende</h2><button class="red" aria-expanded="true"></button></header><div class="cache"><div id="elr"></div><div id="eck"></div></div><div class="opa"><label for="eop">Opacité de la carte</label><b id="eov"></b><input id="eop" type="range" min="0" max="100" step="5" value="85"><small>image réelle</small><small>couleurs</small></div></section>`;
  $('noms').after(...h.children);
  const bas = $('bas'), tp = document.createElement('section'); tp.className = 'el'; tp.id = 'etps'; tp.setAttribute('aria-label', 'Frise du temps'); tp.innerHTML = '<div id="ean"></div><button id="ejou" class="go">Lecture</button><div id="efr"></div>';
  const bar = document.createElement('div'); bar.className = 'el'; bar.id = 'ebar'; bar.innerHTML = `<nav id="ecartes" aria-label="Cartes">${ELEVE.map((c, i) => `<button data-k="${i}">${c.c}</button>`).join('')}<button data-k="rue"><span class="lg">Vues de rue</span><span class="ct">Rues</span></button></nav>`; bas.append(tp, bar);
  const ronds = document.createElement('template'); ronds.innerHTML = '<button class="rond el" id="ecran" aria-pressed="false" aria-label="Carte seule : masquer les vignettes" title="Carte seule"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><button class="rond el" id="eacc" aria-label="Retour à l’accueil" title="Accueil"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg></button>'; $('nord').before(ronds.content);
  const reduire = (v, m) => { v.classList.toggle('mini', m); const b = v.querySelector('.red'); b.innerHTML = m ? PLUS : MOINS; b.setAttribute('aria-expanded', !m); b.setAttribute('aria-label', (m ? 'Agrandir' : 'Réduire') + ' la vignette'); };
  for (const v of [$('evig'), $('eleg')]) { reduire(v, innerWidth < 700); v.querySelector('header').onclick = () => { const m = !v.classList.contains('mini'); reduire(v, m); if (!m && innerWidth < 700) for (const w of [$('evig'), $('eleg')]) if (w !== v) reduire(w, true); }; }

  // ---------- données de chaque carte
  const carte = () => ELEVE[k], TH = () => k === 0 ? 0 : k === 1 ? (vue ? 8 : 3) : k === 2 ? (vue ? 9 : 7) : 6;
  const classes = () => k === 0 ? [...EPOQUES.map((e, i) => [e[1], i === 6 ? '2001 à 2019' : e[2]]), ['#14cfe0', '2020 à 2023']] : k === 1 ? (vue ? [5, 4, 3, 2, 1].map(i => GAINS[i]) : [1, 2, 3, 4, 5, 6].map(i => [DENSITES[i][0], DENSITES[i][1]])) : k === 2 ? (vue ? [1, 2, 3, 4].map(i => STATUTS[i]) : [3, 2, 1, 5, 4, 6].map(i => TYPES[i])) : [1, 2, 3, 0].map(i => RISQUES[i]);
  const PART = { 8: [10.5, 31.7, 38.2, 17.4, 2.2], 9: [38.3, 7.5, 6, 48.2] };
  const local = () => zoom && foyers[k][carte().f.indexOf(zoom)], estTour = i => k === 2 && !vue && i > 3; // dans un zoom, les chiffres sont ceux du cercle
  const parts = () => { const T = TH(), L = local(), t = M.min(1, M.max(0, (y2 - 2010) / 10)); let v = L && L.p ? (T === 8 ? [5, 4, 3, 2, 1] : [1, 2, 3, 4]).map(i => L.p[i]) : PART[T]; return T === 8 ? v.map((x, i) => i === 2 ? x + (v[0] + v[1] + v[3] + v[4]) * (1 - t) : x * t) : [v[0] + v[2] * (1 - t), v[1] * t, v[2] * t, v[3] + v[1] * (1 - t)]; };
  const serie = i => { // km² cumulés par année, pour la i-ème ligne de la légende
    if (k === 0) { const a = i ? (EPOQUES[i - 1]?.[0] ?? 2019) : 1806, b = i === 7 ? 2023 : i === 6 ? 2019 : EPOQUES[i][0], a2 = i === 7 ? 2019 : a, L = local(), s = y => y < 1807 ? 0 : L ? L.s[M.min(y, 2023) - 1807] / 100 : surf[M.min(y, 2023) - 1807]; return y => y <= a2 ? 0 : s(M.min(y, b)) - s(a2); }
    const L = local(), q = L ? L.s : k === 1 ? series.dens : k === 2 ? series.type : series.risque, s = k === 1 ? q[i + 1] : k === 2 ? (i > 3 ? (L ? L.t : tours.n)[i - 4] : q[[3, 2, 1, 5][i]]) : q[[1, 2, 3, 0][i]]; return y => s[y - 1807]; };

  function legende() {
    const c = classes(); $('elr').innerHTML = c.map(r => `<div class="lr"><i style="background:${r[0]}"></i><span>${r[1]}${r[2] ? `<small>${r[2]}</small>` : ''}</span><b></b><u><s style="background:${r[0]}"></s></u></div>`).join('') + `<p class="notes">${vue ? 'Pourcentage : part des habitants concernés, dans les secteurs comparables. Mesures : 2010 et 2020. Entre les deux, le passage est animé.' : k === 0 ? 'Surface bâtie à chaque période. Avant 1985, les dates sont estimées d’après une carte historique ; ensuite, elles viennent des satellites. Une partie du bond de 1971 à 1985 vient de ce changement de source.' : k === 1 ? 'Habitants par hectare (un hectare : un grand terrain de football). À droite : part de la surface bâtie à la date affichée.' : k === 2 ? 'Quartiers : part de la surface bâtie. Tours : nombre à la date affichée ; quand la date de construction n’est pas connue, elle est estimée d’après le quartier et la hauteur.' : 'Part de la surface bâtie à la date affichée.'}</p>`; $('eleg').querySelector('h2').textContent = zoom ? 'Dans le cercle' : 'Légende'
    const cases = [k === 1 ? ['ec1', 'Habitants en colonnes 3D', E.col === 1] : ['el1', 'Anciens lacs', E.lacs], ['ei', 'Grandes routes et voies ferrées', E.inf]]; $('eck').innerHTML = cases.map(x => `<label class="ck"><input type="checkbox" id="${x[0]}" ${x[2] ? 'checked' : ''}>${x[1]}</label>`).join('');
    anA = -1; chiffres(M.round(E.y));
  }
  function chiffres(y) {
    const l = [...$('elr').querySelectorAll('.lr')], c = classes(), v = vue ? parts() : c.map((_, i) => serie(i)(y)), t = vue ? 100 : v.reduce((a, b, i) => estTour(i) ? a : a + b, 0) || 1; l.forEach((r, i) => { if (estTour(i)) { r.querySelector('b').textContent = nb(v[i]); r.querySelector('s').style.width = v[i] / M.max(1, serie(4)(2023), serie(5)(2023)) * 100 + '%'; return; } r.querySelector('b').textContent = k === 0 ? (zoom ? (v[i] >= .05 ? nb(M.round(v[i] * 10) / 10) + ' km²' : '') : v[i] >= 1 ? nb(M.round(v[i])) + ' km²' : '') : v[i] / t >= .005 ? M.round(v[i] / t * 100) + ' %' : v[i] > 0 ? '< 1 %' : ''; r.querySelector('s').style.width = v[i] / t * 100 + '%'; });
  }
  const bornes = () => vue ? [2010, 2020] : zoom ? [zoom[5], zoom[6]] : [1807, 2023];
  function frise() {
    const [a, b] = bornes(), f = $('efr'), pc = y => (y - a) / (b - a) * 100, W = b - a; let g = '';
    if (!vue) { const cl = classes(), seul = zoom && zoom[11], ix = cl.map((_, i) => i).filter(i => seul ? estTour(i) : !estTour(i)), s = ix.map(serie), T = s.reduce((q, z) => q + z(b), 0) || 1, n = 72, pas = [...Array(n + 1)].map((_, i) => M.round(a + i * W / n)), cum = pas.map(() => 0); g = `<svg viewBox="0 0 ${W} 38" preserveAspectRatio="none" aria-hidden="true">` + s.map((z, i) => { const bas = [...cum]; pas.forEach((y, j) => cum[j] += z(y) / T * 37); return `<polygon fill="${cl[ix[i]][0]}" points="${pas.map((y, j) => `${y - a},${(38 - cum[j]).toFixed(2)}`).join(' ')} ${pas.map((y, j) => `${y - a},${(38 - bas[j]).toFixed(2)}`).reverse().join(' ')}"/>`; }).join('') + '</svg>'; }
    const m = zoom && !vue ? [a, ...[1940, 1960, 1980, 2000].filter(y => y > a + W * .12 && y < b - W * .12), b] : vue ? [2010, 2020] : [1807, 1850, 1900, 1950, 1985, 2023];
    f.innerHTML = g + `<input type="range" id="eys" aria-label="Année" min="${a}" max="${b}" step="${vue ? .1 : 1}" value="${vue ? y2 : M.round(E.y)}">` + m.map(y => `<span style="left:${pc(y)}%">${y}</span>`).join('');
    $('eys').oninput = e => { arreter(); A.main(); if (vue) regler(+e.target.value); else A.annee(+e.target.value); afficher(); };
  }
  const regler = y => { y2 = y; A.annee(y); chiffres(0); }; // recensements : les tours récentes suivent aussi l'année
  const pano = f => `https://www.google.com/maps/@?api=1&map_action=pano${f[7] ? '&pano=' + f[7] : ''}&viewpoint=${f[2]},${f[1]}&heading=${f[8]}&pitch=${f[9]}`;
  function vignetteRue() {
    const f = lieu; $('evig').querySelector('h2').textContent = 'Vues de rue'; const bouton = f => `<a class="ouvrir" href="${pano(f)}" target="_blank" rel="noopener">Ouvrir la vue de rue<small>Google Street View, nouvel onglet</small></a>`;
    $('ecor').innerHTML = f ? `<p style="font-size:17px;font-weight:600;margin-bottom:6px">${f[0]}</p><p>${f[5]}</p>${bouton(f)}<table class="duo"><thead><tr><th></th>${(f[11] || ['Ici', 'Mexico']).map(t => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${f[6].map(r => `<tr><th scope="row" style="font-weight:500">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table><p class="q">${f[10]}</p><h3>Autres rues</h3>` + RUES.map((g, i) => g === f ? '' : `<button class="zf" data-r="${i}"><span class="num">${i + 1}</span>${g[0]}</button>`).join('') + '<button class="retour sobre">Revoir toute la ville</button><p class="notes">' + (f[12] || '« Ici » : habitants à moins de 900 m environ. Recensement de 2020.') + '</p>'
      : `<p>À l’est, deux rues de quartiers populaires. À l’ouest, un quartier riche ouvert et une résidence fermée. Situez-les sur la carte, puis descendez dans la rue.</p><h3>Choisir une rue</h3>` + RUES.map((g, i) => `<button class="zf" data-r="${i}"><span class="num">${i + 1}</span>${g[0]}</button>`).join('');
    $('ecor').scrollTop = 0; dern = ''; afficher();
  }
  function vignette() {
    if (rue) return vignetteRue();
    const c = carte(), z = zoom, H = $('evig').querySelector('h2'); H.textContent = z ? 'Zoom ' + (c.f.indexOf(z) + 1) : c.n; let x = '';
    if (z) { x = `<p style="font-size:17px;font-weight:600;margin-bottom:6px">${z[0]}</p>`; if (k === 2 && z[9]) x += `<div class="seg actes" role="group" aria-label="Étape"><button data-acte="0" aria-pressed="${!vue}">1. Le quartier<br>se construit</button><button data-acte="1" aria-pressed="${!!vue}">2. Qui gagne<br>du terrain ?</button></div>`; if (z[10]) x += `<p id="ezp" class="fait"></p>`; x += `<p>${z[7]}</p>`; if (z[8]) x += `<table class="duo"><thead><tr><th></th><th scope="col">2010</th><th scope="col">2020</th></tr></thead><tbody>${z[8].map(r => `<tr><th scope="row" style="font-weight:500">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>`; x += '<button class="retour">Revoir toute la ville</button>'; }
    else { if (c.p2) x += `<div class="seg" role="group" aria-label="Période"><button data-vu="0" aria-pressed="${!vue}">Depuis 1807</button><button data-vu="1" aria-pressed="${!!vue}">De 2010 à 2020</button></div>`; x += `<p id="eph"${vue ? ' style="min-height:0"' : ''}>${vue ? c.p2 : ''}</p><p class="q">${vue && c.q2 || c.q}</p>`; }
    x += `<h3>${z ? 'Autres zooms' : 'Zooms sur la carte'}</h3>` + c.f.map((f, i) => f === z ? '' : `<button class="zf" data-f="${i}"><span class="num">${i + 1}</span>${f[0]}</button>`).join('') + (k === 2 && z && z[9] && vue ? '<p class="notes">Turquoise : des secteurs qui montent dans le classement social entre 2010 et 2020. Orange : des secteurs qui descendent.</p>' : !z && !vue && c.note ? `<p class="notes">${c.note}</p>` : !z && vue && k === 2 ? '<p class="notes">Classement des secteurs selon les études, la place dans le logement et l’équipement. Recensements de 2010 et 2020. Descendre veut dire progresser moins vite que les autres.</p>' : '');
    $('ecor').innerHTML = x; $('ecor').scrollTop = 0; dern = ''; afficher();
  }
  function afficher() { const y = vue ? M.round(y2) : M.round(E.y); $('ean').textContent = y; $('ejou').textContent = jeu ? 'Pause' : 'Lecture'; const s = $('eys'); if (s && document.activeElement !== s || jeu) if (s) s.value = vue ? y2 : y; const e = $('eph'); if (e && !vue) { let t = ''; for (const q of carte().p) if (y >= q[0]) t = q[1]; if (t !== dern) e.textContent = dern = t; } const q = $('ezp'); if (q && zoom) { let t = ''; if (vue) { const p = local().p; t = `Entre 2010 et 2020, ${M.round(p[2])} % des habitants du cercle vivent dans un secteur qui monte, ${M.round(p[3])} % dans un secteur qui descend.`; } else for (const w of zoom[10]) if (y >= w[0]) t = w[1]; if (t !== dern) q.textContent = dern = t; } $('hor').textContent = vue ? 'Recensements 2010, 2020' : `${y}, ${nb(M.round(surf[y - 1807]))} km² bâtis`; }
  const arreter = () => { if (jeu) { jeu = null; E.joue = false; afficher(); } };
  function lire(a, b) { if (A.calme) { vue ? regler(b) : A.annee(b); afficher(); return; } vue ? regler(a) : A.annee(a); jeu = { b, v: vue ? 1.5 : (b - a) > 100 ? 0 : M.max(4, (b - a) / (zoom && zoom[11] ? 20 : 11)), pause: vue ? 1.1 : .4 }; E.joue = true; afficher(); }

  // ---------- zooms : numéro et cercle jaune sur la carte
  const puces = ELEVE.map((c, i) => c.f.map((f, j) => { const e = document.createElement('button'); e.className = 'fz'; e.hidden = true; e.setAttribute('aria-label', `Zoom ${j + 1} : ${f[0]}`); e.title = f[0]; e.innerHTML = `<span class="num">${j + 1}</span><b>${f[0].split(" : ")[0]}</b>`; e.onclick = () => allerZoom(f); $('noms').append(e); return { e, f, p: A.km(f[1], f[2]) }; }));
  puces.push(RUES.map((f, j) => { const e = document.createElement('button'); e.className = j === 3 ? 'fz haut' : 'fz'; e.hidden = true; e.setAttribute('aria-label', `Rue ${j + 1} : ${f[0]}`); e.innerHTML = `<span class="num">${j + 1}</span><b>${f[0].split(' : ')[0]}</b>`; e.onclick = () => allerRue(f); $('noms').append(e); return { e, f, p: A.km(f[1], f[2]) }; }));
  const pk = () => rue ? 4 : k, foc = () => zoom || lieu;
  const cercles = new THREE.Group(); A.scene.add(cercles);
  function cercler() { for (const m of [...cercles.children]) { cercles.remove(m); m.geometry.dispose(); m.material.dispose(); } for (const { f, p } of puces[pk()]) { if (foc() && f !== foc()) continue; const L = []; for (let i = 0; i <= 96; i++) { const t = i / 96 * 6.28319; L.push((p[0] + M.cos(t) * f[3]) * 1000, -(p[1] + M.sin(t) * f[3]) * 1000); } A.ruban(cercles, [L], '#0d191d', 1, foc() ? 7 : 5, .0012).renderOrder = 40; A.ruban(cercles, [L], '#ffd21f', 1, foc() ? 4 : 2.6, .0014).renderOrder = 41; } for (const m of cercles.children) m.material.depthTest = false; }
  async function allerZoom(f) {
    if (E.mode === 'im') return; A.main(); arreter(); A.fermerInfo(); zoom = f; const p = A.km(f[1], f[2]), v = f[9] && k !== 2 ? 1 : 0; vue = v; appliquer(); U.uFoc.value.set(p[0], p[1], f[3], U.uFoc.value.w); vignette(); if (innerWidth < 700) { reduire($('evig'), false); reduire($('eleg'), true); }
    vue ? regler(2010) : A.annee(f[5]); afficher(); E.mode = '3d'; A.maj(); await A.voler({ x: p[0], z: p[1], d: f[4], p: f[11] ? 66 : 48, a: 0 }, 2.6); if (zoom === f) { lire(...bornes()); suite(f); }
  }
  function ouvrirRues() { A.main(); arreter(); clearTimeout(minuteur); A.fermerInfo(); const z = foc(); zoom = lieu = null; rue = 1; k = 2; vue = 0; if (E.mode === 'im') A.mode('3d'); appliquer(); A.annee(2023); vignette(); reduire($('evig'), false); if (innerWidth < 700) reduire($('eleg'), true); if (z || G.d < 40) large(); }
  function allerRue(f) { if (E.mode === 'im') return; A.main(); arreter(); A.fermerInfo(); lieu = f; const p = A.km(f[1], f[2]); appliquer(); A.annee(2023); U.uFoc.value.set(p[0], p[1], f[3], U.uFoc.value.w); vignette(); reduire($('evig'), false); if (innerWidth < 700) reduire($('eleg'), true); E.mode = '3d'; A.maj(); A.voler({ x: p[0], z: p[1], d: f[4], p: 55, a: 0 }, 2.6); }
  function acte(v) { arreter(); vue = v; appliquer(); vignette(); lire(...bornes()); if (!v) suite(zoom); }
  function suite(f) { if (jeu && k === 2 && f[9]) jeu.fin = () => { clearTimeout(minuteur); minuteur = setTimeout(() => { if (zoom === f && !vue && !jeu && E.mode !== 'im' && E.y >= f[6]) acte(1); }, 1600); }; }
  let minuteur = 0;
  function sortirZoom(muet) { if (!zoom) return; zoom = null; arreter(); appliquer(); vignette(); if (!muet) { vue ? regler(2020) : A.annee(2023); afficher(); large(); } }
  const large = () => { const p = A.km(-99.09, 19.45); A.voler({ x: p[0], z: p[1], d: 84, p: E.mode === '2d' ? 0 : 38, a: 0 }, 2.4); };

  function appliquer() { E.th = TH(); E.joue = false; jeu = null; if (k !== 1) E.col = 0; U.uDate.value = vue ? 0 : 1; if (vue) A.annee(y2); else U.uBal.value.w = -1; A.maj(); legende(); frise(); cercler(); for (const b of $('ecartes').children) b.setAttribute('aria-pressed', rue ? b.dataset.k === 'rue' : +b.dataset.k === k); puces.forEach((l, i) => l.forEach(q => { if (i !== pk()) q.e.hidden = true; })); }
  function choisir(i) { A.main(); arreter(); A.fermerInfo(); const z = foc(); zoom = lieu = null; rue = 0; k = i; vue = 0; y2 = 2020; if (E.mode === 'im') A.mode('3d'); appliquer(); vignette(); if (z || G.d < 40) large(); lire(1807, 2023); }

  // ---------- événements
  $('ecartes').onclick = e => { const b = e.target.closest('[data-k]'); if (b) b.dataset.k === 'rue' ? ouvrirRues() : choisir(+b.dataset.k); };
  $('ecor').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r) allerRue(RUES[b.dataset.r]); else if (rue && b.classList.contains('retour')) ouvrirRues(); else if (b.dataset.f) allerZoom(carte().f[b.dataset.f]); else if (b.dataset.vu) { arreter(); vue = +b.dataset.vu; appliquer(); vignette(); vue ? lire(2010, 2020) : (A.annee(2023), afficher()); } else if (b.dataset.acte) acte(+b.dataset.acte); else if (b.classList.contains('retour')) sortirZoom(); };
  $('ejou').onclick = () => { if (jeu) return arreter(); const [a, b] = bornes(), y = vue ? y2 : E.y; lire(y >= b - .5 || y < a ? a : y, b); if (zoom && !vue) suite(zoom); };
  $('eck').onchange = e => { const v = e.target.checked ? 1 : 0; ({ el1: () => E.lacs = v, ei: () => E.inf = v, ec1: () => { E.col = v; if (v) { if (!vue) { arreter(); A.annee(2023); afficher(); } if (G.p < 40 || G.d < 20) { E.mode = '3d'; A.voler({ p: 60, d: M.max(34, G.d) }, 2); } } } })[e.target.id](); A.maj(); };
  $('eop').oninput = e => { E.opa = e.target.value / 100; $('eov').textContent = e.target.value + ' %'; };
  $('ecran').onclick = () => { const s = B.classList.toggle('seule'); $('ecran').setAttribute('aria-pressed', s); $('ecran').setAttribute('aria-label', s ? 'Afficher les vignettes' : 'Carte seule : masquer les vignettes'); };
  $('eacc').onclick = () => api.quitter();

  // ---------- noms des tours, avec leur date
  const etiq = []; function nommer() { for (const l of tours.lab) { const e = document.createElement('span'); e.className = 'el tour'; e.hidden = true; e.innerHTML = `${l[0]}<i>${l[3]}</i>`; $('noms').append(e); etiq.push({ e, l, w: l[0].length * 7.4 + 60 }); } etiq.sort((a, b) => b.l[3] - a.l[3]); }
  function nomsTours(ok) {
    const pris = [], la = ok && k === 2 && zoom && !vue && S.d < 10; for (const { e, l, w } of etiq) { let v = la && E.y >= l[3] - .5 && M.hypot(l[1] - U.uFoc.value.x, l[2] - U.uFoc.value.y) < zoom[3]; if (v) { pv.set(l[1], A.solY(l[1], l[2]) + .2, l[2]).project(A.cam); const x = (pv.x + 1) * innerWidth / 2, y = (1 - pv.y) * innerHeight / 2, R = [x - w / 2, y - 26, x + w / 2, y]; v = pv.z < 1 && x > 60 && x < innerWidth - 60 && y > 70 && !pris.some(q => R[0] < q[2] && R[2] > q[0] && R[1] < q[3] && R[3] > q[1]); if (v) { pris.push(R); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } } if (e.hidden === v) e.hidden = !v; }
  }

  const api = {
    ann: null,
    async entrer() {
      await (pret ||= (async () => { const [im, s, f, fo, to] = await Promise.all([charger('data/annees23.png'), A.json('series.json'), A.json('surface23.json'), A.json('foyers.json'), datesTours(), donneesSociales(9)]); api.ann = im; t1 = tex(im, false, true); series = s; surf = f; foyers = fo; tours = to.n ? to : { n: [Array(217).fill(0), Array(217).fill(0)], lab: [] }; nommer(); })().catch(e => { pret = null; throw e; }));
      creerBati(A.leger).then(b => { if (!bati) { bati = b; A.scene.add(b.G); } }).catch(e => console.warn(e));
      t0 ||= U.tAn.value; U.tAn.value = t1; U.uEleve.value = 1; Object.assign(E, { eleve: 1, opa: $('eop').value / 100, style: 0, teinte: 0, pri: 0, col: 0, inf: 0, lacs: 1, noms: 1, pan: null, mode: '3d', ex: 1.5 }); $('eov').textContent = $('eop').value + ' %'; B.classList.add('eleve'); bas.querySelector('#ebar').append($('vues')); G.d = S.d; choisir(0); large();
      A.aide(A.tactile ? 'Glissez pour vous déplacer, pincez pour vous approcher, deux doigts pour incliner.' : 'Glissez pour vous déplacer, clic droit pour tourner, molette pour vous approcher : les bâtiments sortent du sol.', 10);
    },
    quitter() {
      arreter(); A.main(); zoom = lieu = null; rue = 0; A.fermerInfo(); if (E.mode === 'im') A.mode('3d'); U.tAn.value = t0; U.uDate.value = U.uEleve.value = U.uNeuf.value = U.uFoc.value.w = 0; U.uBal.value.w = -1; clearTimeout(minuteur); etiq.forEach(q => q.e.hidden = true); puces.flat().forEach(q => q.e.hidden = true); cercles.visible = false; if (bati) bati.G.visible = false; B.classList.remove('eleve', 'seule', 'carte'); $('ecran').setAttribute('aria-pressed', false); bas.insertBefore($('vues'), bas.querySelector('nav')); Object.assign(E, { eleve: 0, th: 0, style: 0, col: 0, inf: 0, lacs: 1, joue: false, mode: '3d' }); A.annee(2019); A.maj(); A.aide('');
      const p = A.km(-99.02, 19.36); A.voler({ x: p[0], z: p[1], d: 66, p: 71, a: -52 }, 2); $('d0').innerHTML = 'Mode élève<small>Quatre cartes animées</small>'; $('in').hidden = false; requestAnimationFrame(() => $('in').classList.remove('fin'));
    },
    zoom: (f, muet) => { if (!f) sortirZoom(muet); }, annee: () => { if (surf) { const y = M.round(E.y); if (y !== anA) { anA = y; if (!vue) chiffres(y); afficher(); } } },
    lieu(l) { const [x, z] = A.km(l.x, l.y), i = $('info'); A.main(); E.pt = null; i.innerHTML = `<button class="x" aria-label="Fermer">×</button><h2>${l.n}</h2><p style="margin-top:6px;font-size:15px">${l.t}</p>${l.zone ? '<button class="retour">Descendre dans la rue</button>' : ''}`; i.hidden = false; i.querySelector('.x').onclick = A.fermerInfo; const b = i.querySelector('.retour'); if (b) b.onclick = () => { A.fermerInfo(); A.entrer(l.zone); }; if (!zoom) A.voler({ x, z, d: l.k === 'r' || l.k === 'l' ? 24 : 5, p: E.mode === '2d' ? 0 : 58 }, 2.6); },
    cache: (x, z) => puces[pk()].some(q => M.hypot(q.p[0] - x, q.p[1] - z) < q.f[3] * .7), choisir, allerZoom, puces: () => puces[pk()], bati: () => bati,
    image(dt) {
      const im = E.mode === 'im', s = !im && E.opa > .5 && S.d > 4 ? 1 : 0; if (s !== E.style) { E.style = s; B.classList.toggle('carte', !!s); }
      if (jeu) { if (jeu.pause > 0) jeu.pause -= dt; else if (vue) { regler(M.min(jeu.b, y2 + jeu.v * dt)); if (y2 >= jeu.b) { jeu = null; E.joue = false; } afficher(); } else { const v = jeu.v || (E.y < 1900 ? 30 : E.y < 1940 ? 12 : E.y < 1985 ? 7 : 3.5); const y = M.min(jeu.b, E.y + v * dt); A.annee(y); if (y >= jeu.b) { const s = jeu.fin; jeu = null; E.joue = false; afficher(); if (s) s(); } } }
      const q = 1 - M.exp(-dt * 4); U.uNeuf.value += ((jeu && !vue || !vue && E.y < 2019 ? 1 : 0) - U.uNeuf.value) * q; U.uFoc.value.w += ((foc() && !im ? 1 : 0) - U.uFoc.value.w) * q;
      if (vue) { const w = U.uBal.value, L = A.km(-99.133, 19.433); if (zoom) { const p = A.km(zoom[1], zoom[2]); w.set(p[0], p[1], zoom[3] * 1.5, 0); } else w.set(L[0], L[1], 58, 0); w.w = M.min(1, M.max(0, (y2 - 2010) / 10)); const P = TH() === 8 ? GAINS : STATUTS, D = TH() === 8 ? [0, 3, 3, 3, 3, 3] : [0, 1, 4, 1, 4, 4]; if (api.pal !== P) { api.pal = P; U.uDep.value = Array.from({ length: 7 }, (_, i) => lin(P[D[i] ?? 0][0])); } }
      nomsTours(!im);
      const D = A.leger ? 8 : 13, cp = A.cam.position; if (bati) bati.maj(im ? cp.x : S.x, im ? cp.z : S.z, im ? 1 : S.d > D + 1 ? -1 : M.min(1, M.max(0, (D - S.d) / (D * .3))), im ? (A.leger ? 1.6 : 2.6) : M.min(A.leger ? 2.4 : 5.2, 1.2 + S.d * .55)); if (!vu3d && S.d < 7) { vu3d = 1; if (!foc()) A.aide('Les bâtiments apparaissent en 3D. Baissez l’opacité pour voir l’image réelle.', 6); }
      cercles.visible = !im && !A.passe(); for (const m of cercles.children) { m.material.uniforms.uPx.value = 2 * M.tan(A.cam.fov * M.PI / 360) / innerHeight / 2; m.material.uniforms.uA.value = 1; }
      for (const { e, f, p } of puces[pk()]) { const r = foc() === f, v = pv.set(p[0], A.solY(p[0], p[1]), p[1]).project(A.cam), x = (v.x + 1) * innerWidth / 2, y = (1 - v.y) * innerHeight / 2, ok = !im && !foc() && v.z < 1 && x > 20 && x < innerWidth - 20 && y > 70 && y < innerHeight - 20 && S.d > 6; e.hidden = !ok; if (ok) e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.classList.toggle('on', r); }
    }
  }, pv = new THREE.Vector3();
  return api;
}
