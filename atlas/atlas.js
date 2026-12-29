// Atlas 3D de Mexico : caméra, temps, interface, film.
import * as THREE from 'three';
import { creerTerrain, U, BASE, solY, solVu, altitude, recensement, donneesSociales, imageSociale } from './terrain.js';
import { creerQuartier, creerVoies, creerRues, creerColonnes, ruban } from './quartiers.js';
import { creerRue } from './rue.js';
import { creerEleve } from './eleve.js';
import { EPOQUES, SOLS, TISSUS, VILLE, DENSITES, NIVEAUX, EMPLOIS, RISQUES, LIEUX, VOIES, REPERES, POP, FILM, PARCOURS, VIDEOS, OBS } from './donnees.js';

const $ = i => document.getElementById(i), B = document.body, C = Math, rad = C.PI / 180;
const borne = (v, a, b) => C.min(b, C.max(a, v)), mix = (a, b, t) => a + (b - a) * t, doux = t => t * t * (3 - 2 * t);
const tactile = matchMedia('(pointer:coarse)').matches, leger = tactile || C.min(innerWidth, innerHeight) < 560, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const local = location.hostname === 'localhost';

// longitude, latitude -> km dans le repère de l'atlas (UTM 14 N, WGS 84)
function km(lon, lat) {
  const a = 6378137, f = 1 / 298.257223563, e = f * (2 - f), k = .9996, p = lat * rad, l = (lon + 99) * rad, s = C.sin(p), c = C.cos(p), n = a / C.sqrt(1 - e * s * s), T = C.tan(p) ** 2, q = e / (1 - e) * c * c, A = c * l;
  const M = a * ((1 - e / 4 - 3 * e * e / 64) * p - (3 * e / 8 + 3 * e * e / 32) * C.sin(2 * p) + (15 * e * e / 256) * C.sin(4 * p));
  const E = k * n * (A + (1 - T + q) * A ** 3 / 6), N = k * (M + n * C.tan(p) * (A * A / 2 + (5 - T + 9 * q) * A ** 4 / 24));
  return [E / 1000, -(N - 2149500) / 1000];
}
const ZONES = {}; for (const [n, x, y, r] of [['centre', -99.1530, 19.43, 2.6], ['satelite', -99.235, 19.508, 1.5], ['neza', -99.015, 19.401, 1.5], ['iztapalapa', -99.026, 19.326, 1.7], ['santafe', -99.264, 19.364, 1.7], ['bosque', -99.2805, 19.427, 1.5]]) { const [X, Z] = km(x, y); ZONES[n] = { x: X, z: Z, r, q: null, e: 0 }; }

// ---------- rendu
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
let dpr = C.min(devicePixelRatio || 1, leger ? 1.5 : 2); R.setPixelRatio(dpr); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .01, 420);
const soleil = new THREE.DirectionalLight('#fff3df', 2.6), ciel = new THREE.HemisphereLight('#cfe0f2', '#a08f78', 1.9); scene.add(soleil, soleil.target, ciel);
soleil.shadow.mapSize.set(leger ? 1024 : 2048, leger ? 1024 : 2048); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .0012;
const UC = { uBrume: U.uBrume, uHaut: { value: new THREE.Color('#5f93c9') }, uS: U.uSoleil, uNuit: U.uNuit, uT: U.uTemps, uPapier: { value: 0 } };
const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: UC,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 uBrume,uHaut,uS;uniform float uNuit,uT,uPapier;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(uBrume,uHaut,pow(smoothstep(0.,.75,y),.6));float s=max(dot(v,normalize(uS)),0.);c+=vec3(1.,.8,.55)*(pow(s,900.)*1.4+pow(s,14.)*.16)*(1.-uNuit);
  if(v.y>.03){vec2 p=v.xz/(v.y+.12)*1.6+uT*.004;float f=n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08;c=mix(c,mix(vec3(1.),uBrume,.35)*(1.-uNuit*.85),smoothstep(.52,.86,f)*smoothstep(.03,.25,v.y)*.55);}
  if(uNuit>.5&&v.y>.05)c+=step(.9985,h(floor(v.xz/(v.y+.3)*260.)))*uNuit*.6;gl_FragColor=vec4(mix(c,vec3(.012,.028,.034),uPapier),1.);\n#include <colorspace_fragment>\n}` }));
dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
const plaine = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-C.PI / 2), new THREE.MeshBasicMaterial({ color: '#c9d6df' })); plaine.position.y = -.9; scene.add(plaine);

// ---------- état
const E = { mode: '3d', style: 0, th: 0, inf: 0, lacs: 1, teinte: 0, pri: 0, col: 0, noms: 1, ex: 1.5, heure: 10, y: 2019, joue: false, film: -1, pan: null, pt: null };
const S = { x: 0, z: 0, d: 95, p: 60, a: -30, f: 0 }, G = { ...S }, I = { x: 0, z: 0, h: .0017, lac: 0, tan: 0 }, IG = { h: .0018, lac: 0, tan: 0 };
let vol = null, passage = 0, sens = 0, surface = null, voies = null, terrain = null, actif = null, dernier = 0, zPrete = Promise.resolve();
const vue = v => { const [x, z] = km(v[0], v[1]); return { x, z, d: v[2], p: v[3], a: v[4] }; };

function voler(v, duree = 2.6, ease = doux) {
  const o = { ...G, ...v }, dep = { x: S.x, z: S.z, d: S.d, p: S.p, a: S.a }; let da = ((o.a - dep.a + 540) % 360 + 360) % 360 - 180;
  const L = C.hypot(o.x - dep.x, o.z - dep.z), bosse = C.max(0, C.log(C.max(1, L * .9 / C.max(dep.d, o.d))));
  if (calme || duree <= 0) { Object.assign(S, o); Object.assign(G, o); vol = null; return Promise.resolve(); }
  return new Promise(fin => { vol = { t: 0, duree: duree + C.min(2.4, bosse * .9), dep, o: { ...o, a: dep.a + da }, bosse, ease, fin }; });
}
const mode = (m, douce = 1) => {
  if (m === 'im') return entrer();
  if (E.mode === 'im') { G.x = S.x = I.x; G.z = S.z = I.z; S.d = G.d = C.max(.25, I.h * 3); S.a = G.a = I.lac / rad; S.p = G.p = 72; sens = -1; passage = .001; B.classList.remove('immersion'); $('joy').hidden = true; aide(''); voler({ d: C.max(G.d, 1.6), p: m === '2d' ? 0 : 60 }, 2.6); }
  E.mode = m; if (m === '2d') { G.p = 0; G.a = 0; if (!vol) voler({ p: 0, a: 0 }, 1.6); } else if (douce && G.p < 20 && !vol) voler({ p: 58 }, 1.6); maj();
};
async function entrer(nom) {
  if (E.mode === 'im' && !nom) return; E.joue = false;
  let z = nom ? ZONES[nom] : Object.values(ZONES).sort((a, b) => C.hypot(a.x - G.x, a.z - G.z) - C.hypot(b.x - G.x, b.z - G.z))[0]; if (!z) return;
  if (E.eleve) EL.zoom(null, 1); if (E.mode === 'im') { E.mode = '3d'; B.classList.remove('immersion'); passage = 0; sens = 0; S.x = G.x = I.x; S.z = G.z = I.z; S.d = G.d = .4; }
  const dedans = C.hypot(z.x - G.x, z.z - G.z) < z.r * .8; E.mode = '3d'; E.teinte = E.col = 0; $('fiche').hidden = true; style(0); if (E.y < 1990) annee(2019);
  aide('Approche du quartier…'); const p = charge(z); await voler({ x: dedans ? G.x : z.x, z: dedans ? G.z : z.z, d: 1.1, p: 66 }, 2.8); await p; if (!z.q) { aide('Ce quartier n’a pas pu être chargé.', 4); return; }
  await chargeRue(z.q); const de = z.q.rue?.depart(G.x - z.q.cx, G.z - z.q.cz); let dir = 0; if (de) { I.x = de.x + z.q.cx; I.z = de.z + z.q.cz; dir = de.lac; } else { I.x = G.x; I.z = G.z; }
  I.lac = IG.lac = dir; I.tan = IG.tan = .03; I.h = IG.h = .0017; E.mode = 'im'; sens = 1; promenade(0); hauteur(); { const o = OBS[z.q.nom]; $('obs').innerHTML = `<button class="x" aria-label="Fermer">×</button><h2>${o[0]}</h2><p>${o[1]}</p><p class="src">Bâtiments, rues et arbres : données réelles. Façades, passants, véhicules et étals : illustratifs.</p>`; $('obs').hidden = false; $('obs').firstChild.onclick = () => { $('obs').hidden = true; }; } B.classList.add('immersion'); $('joy').hidden = !tactile;
  aide(tactile ? 'Glissez pour regarder, manette pour avancer, pincez pour monter.' : 'Glissez pour regarder. Flèches ou ZQSD pour avancer, Maj pour aller plus vite. Molette pour monter.', 9); maj();
}
const solI = (x, z) => (solVu(x, z) - BASE) * U.uEx.value;
const chargeRue = q => q.rueP ||= recensement().then(im => creerRue(q, q.nom, leger, im)).then(r => { q.rue = r; scene.add(r.G); }).catch(e => { console.warn(e); q.rueP = null; });
let prom = 0, vuT = -9, pasM = 0; const promenade = v => { const r = actif?.q?.rue; prom = v && r?.promener.debut(I.x - actif.q.cx, I.z - actif.q.cz, I.lac) ? 1 : 0; if (!prom) r?.promener.fin(); $('bp').setAttribute('aria-pressed', !!prom); $('bp').textContent = prom ? 'Arrêter' : 'Promenade'; if (prom) { IG.h = .0017; IG.tan = .02; hauteur(); } };
const hauteur = () => { const t = IG.h > .012; $('bh').textContent = t ? 'Rue' : 'Toits'; };
const charge = z => z.p ||= creerQuartier(Object.keys(ZONES).find(n => ZONES[n] === z), terrain.coeur, leger).then(q => { z.q = q; z.x0 = q.cx; z.z0 = q.cz; scene.add(q.G); if (q.mur) scene.add(q.mur); }).catch(e => { console.warn(e); z.p = null; });

// ---------- commandes
const cv = $('c'), pts = new Map(), touche = new Set(); let geste = null, joy = { x: 0, y: 0 };
const parPx = () => 2 * S.d * C.tan(19 * rad) / innerHeight;
const main = () => { if (E.film >= 0) stopFilm(); if (vol && E.mode !== 'im') { vol.fin(); vol = null; Object.assign(G, S); } };
function glisser(dx, dy) { const k = parPx(), a = S.a * rad, v = dy * k / C.max(.35, C.cos(S.p * rad)), h = dx * k; G.x -= h * C.cos(a) - v * -C.sin(a); G.z -= h * C.sin(a) + v * C.cos(a); G.x = borne(G.x, -47, 47); G.z = borne(G.z, -47, 47); }
const zoomer = f => { if (E.mode === 'im') { IG.h = borne(IG.h * f, .0017, 1.2); hauteur(); } else G.d = borne(G.d * f, .16, 150); };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); main(); cv.focus({ preventScroll: true }); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); geste = { b: e.button || (e.shiftKey || e.ctrlKey ? 2 : 0), x: e.clientX, y: e.clientY, t: performance.now(), seul: pts.size === 1 }; });
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (pts.size === 1) { if (E.mode === 'im') { vuT = performance.now(); IG.lac -= dx * .0032; IG.tan = borne(IG.tan + dy * .0032, -1.45, 1.2); } else if (geste.b) { G.a += -dx * .25; if (E.mode !== '2d') G.p = borne(G.p - dy * .22, 0, 84); } else glisser(dx, dy); p.x = e.clientX; p.y = e.clientY; }
  else { const [a, b] = [...pts.values()], d0 = C.hypot(a.x - b.x, a.y - b.y), t0 = C.atan2(b.y - a.y, b.x - a.x), my = (a.y + b.y) / 2; p.x = e.clientX; p.y = e.clientY; const d1 = C.hypot(a.x - b.x, a.y - b.y), t1 = C.atan2(b.y - a.y, b.x - a.x); zoomer(d0 / C.max(20, d1)); if (E.mode !== 'im') { let r = t1 - t0; if (r > 3) r -= 2 * C.PI; if (r < -3) r += 2 * C.PI; G.a -= r / rad; if (E.mode !== '2d') G.p = borne(G.p - ((a.y + b.y) / 2 - my) * .35, 0, 84); } }
});
const lache = e => { pts.delete(e.pointerId); if (e.type === 'pointerup' && geste?.seul && !geste.b && !pts.size && C.hypot(e.clientX - geste.x, e.clientY - geste.y) < 6 && performance.now() - geste.t < 450 && E.mode !== 'im' && E.film < 0) identifier(e.clientX, e.clientY); }; cv.addEventListener('pointerup', lache); cv.addEventListener('pointercancel', lache); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); main(); const f = C.exp(borne(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * .0016), d = G.d; zoomer(f); if (E.mode !== 'im') { const k = 1 - G.d / d, q = 1 / C.max(.4, C.cos(S.p * rad)), u = (e.clientX - innerWidth / 2) * parPx() * k, v = (e.clientY - innerHeight / 2) * parPx() * k * q, a = S.a * rad; G.x = borne(G.x + u * C.cos(a) - v * C.sin(a), -47, 47); G.z = borne(G.z + u * C.sin(a) + v * C.cos(a), -47, 47); } }, { passive: false });
const CL = { ArrowUp: 'h', ArrowDown: 'b', ArrowLeft: 'g', ArrowRight: 'd', KeyW: 'h', KeyS: 'b', KeyA: 'g', KeyD: 'd', KeyE: 'e', KeyQ: 'q' };
addEventListener('keydown', e => { rapide = e.shiftKey; if (/INPUT|SELECT/.test(e.target.tagName) && e.target.type !== 'checkbox') return; if (e.key === 'Escape') { if (E.film >= 0) stopFilm(); else if (E.pan) panneau(null); else if (!$('info').hidden) fermerInfo(); else if (!$('fiche').hidden) $('fiche').hidden = true; else if (E.mode === 'im') mode('3d'); return; } if (CL[e.code]) { touche.add(CL[e.code]); if (e.target === cv || e.target === B) { e.preventDefault(); if (E.film >= 0) stopFilm(); } } if (e.key === '+') zoomer(.8); if (e.key === '-') zoomer(1.25); });
let rapide = false; addEventListener('keyup', e => rapide = e.shiftKey); addEventListener('keyup', e => touche.delete(CL[e.code])); addEventListener('blur', () => touche.clear());
{ const j = $('joy'), n = j.firstChild, m = e => { const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - 56) / 44, y = (e.clientY - r.top - 56) / 44, l = C.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy = { x, y }; n.style.transform = `translate(${x * 34}px,${y * 34}px)`; }; j.addEventListener('pointerdown', e => { j.setPointerCapture(e.pointerId); m(e); }); j.addEventListener('pointermove', e => j.hasPointerCapture(e.pointerId) && m(e)); for (const t of ['pointerup', 'pointercancel']) j.addEventListener(t, () => { joy = { x: 0, y: 0 }; n.style.transform = ''; }); }

// ---------- temps
const popul = y => { if (y < 1900) return null; for (let i = 1; i < POP.length; i++) if (y <= POP[i][0]) { const [a, b] = [POP[i - 1], POP[i]], t = (y - a[0]) / (b[0] - a[0]); return a[1] * (b[1] / a[1]) ** t; } return POP.at(-1)[1]; };
const nb = (v, d = 0) => v.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: d }); let yAff = -1, phAff = '';
function annee(y) { E.y = borne(y, 1807, E.eleve ? 2023 : 2019); U.uY.value = E.y; const a = C.round(E.y); if (E.eleve) { EL.annee(a); yAff = -1; return; } if (a === yAff) return; yAff = a; $('an').textContent = a; $('ys').value = a; if (surface) { const s = surface[a - 1807], p = popul(a), r = s < 10 ? nb(s) : nb(C.round(s / 5) * 5); const tp = p ? (p < 1 ? nb(C.round(p * 100) * 1e4) : nb(p, 1) + ' millions') : ''; $('kp').innerHTML = `<span><b>≈ ${r}</b> km² bâtis</span>${p ? `<span><b>≈ ${tp}</b> d’habitants</span>`.replace('00</b> d’', '00</b> ') : ''}`; $('hor').textContent = `${a}, ${r} km² bâtis${p ? ', ' + (p < 1 ? tp : nb(p, 1) + ' M') + ' hab.' : ''}`; }
  let r = REPERES[0]; for (const q of REPERES) if (a >= q[0] - (q[0] === 2019 ? 12 : 0)) r = q; if (r[1] !== phAff) { phAff = r[1]; $('ph').innerHTML = `<b>${r[1]}.</b> ${r[2]}`; } }
function lecture() { if (E.joue) { E.joue = false; } else { if (E.y > 2015) annee(1807); E.joue = true; } $('play').textContent = E.joue ? 'Pause' : 'Lecture'; }
function heure(h) { E.heure = h; const t = (h - 6) / 12 * C.PI, el = C.sin(t), n = borne((.10 - el) / .28, 0, 1); U.uSoleil.value.set(C.cos(t) * .9, C.max(.09, el) * .95, -.32 + .5).normalize(); U.uNuit.value = n; const c = borne((.55 - el) / .5, 0, 1) * (1 - n);
  soleil.color.set('#fff3df').lerp(new THREE.Color('#ff9a52'), c).lerp(new THREE.Color('#7f98d6'), n); soleil.intensity = mix(2.6, .28, n); ciel.intensity = mix(1.9, .30, n) * (1 - c * .25); ciel.color.set('#cfe0f2').lerp(new THREE.Color('#5a6da8'), n);
  U.uBrume.value.set('#c9d6df').lerp(new THREE.Color('#e8b998'), c * .9).lerp(new THREE.Color('#141b33'), n); UC.uHaut.value.set('#5f93c9').lerp(new THREE.Color('#6d7fae'), c).lerp(new THREE.Color('#070b1c'), n); }
const style = s => { E.style = s; B.classList.toggle('carte', !!s); maj(); };

// ---------- couches chargées à la demande
let rues = null, colonnes = null, tours = null, nuits = null, attente = {};
const json = f => fetch('data/' + f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
const demander = (cle, f) => attente[cle] ||= f().catch(e => { console.warn(e); attente[cle] = null; aide('Cette couche n’a pas pu être chargée. Vérifiez la connexion, puis réessayez.', 6); });
function couches() { // met la scène en accord avec l'état
  if (E.th > 2) donneesSociales(E.th).catch(() => aide('Cette carte n’a pas pu être chargée. Vérifiez la connexion, puis réessayez.', 6));
  if (E.pri && !rues) demander('rues', async () => { rues = creerRues(await json('prive.json')); scene.add(rues); });
  if (E.col === 2 && !tours) demander('tours', async () => { tours = creerColonnes(await json('emplois.json'), .0009, '#ffd21f'); scene.add(tours.M); });
  if (E.col === 3 && !nuits) demander('nuits', async () => { nuits = creerColonnes(await json('locations.json'), .006, '#ff7a1a'); scene.add(nuits.M); });
  if (E.col === 1 && !colonnes) demander('colonnes', async () => { colonnes = creerColonnes(await json('population.json')); scene.add(colonnes.M); colonnes.peindre(E.th === 4); });
  if (colonnes && colonnes.par !== E.th) { colonnes.par = E.th; colonnes.peindre(E.th === 4); }
}

// ---------- interface
let tA = 0; const aide = (t, s = 0) => { clearTimeout(tA); $('aide').hidden = !t; $('aide').textContent = t; if (s) tA = setTimeout(() => $('aide').hidden = true, s * 1000); };
const lg = (c, n, p) => `<div class="r"><i style="background:${c}"></i><span>${n}${p ? `<small>${p}</small>` : ''}</span></div>`, ck = (i, n, v) => `<label class="ck"><input type="checkbox" id="${i}" ${v ? 'checked' : ''}>${n}</label>`;
const CARTES = [
  ['Époques', 'de 1807 à 2019', 'Période de construction', () => EPOQUES.map(e => lg(e[1], e[2])).join('')],
  ['Occupation du sol', 'ville, forêts, cultures, eau', 'Occupation du sol', () => lg(VILLE, 'Ville')],
  ['Tissu urbain', 'serré, aéré, grandes emprises', 'Tissu urbain', () => TISSUS.slice(1).map(t => lg(t[0], t[1], t[2])).join('') + lg('#9e9e9e', 'Hors zone étudiée')],
  ['Densités', 'habitants par hectare, 2020', 'Habitants par hectare', () => DENSITES.slice(1).map(t => lg(t[0], t[1])).join('') + lg('#8b9093', 'Bâti sans donnée')],
  ['Conditions de vie', 'du plus modeste au plus favorisé, 2020', 'Conditions de vie', () => NIVEAUX.slice(1).reverse().map(t => lg(t[0], t[1])).join('') + lg('#8b9093', 'Bâti sans donnée')],
  ['Emplois mondialisés', 'finance, conseil, sièges sociaux', 'Emplois mondialisés, par hexagone', () => EMPLOIS.map(t => lg(t[0], t[1])).reverse().join('')],
  ['Risques', 'ancien lac et pentes', 'Espaces exposés', () => [1, 2, 3, 0].map(i => lg(...RISQUES[i])).join('')]];
const TX = ['Chaque couleur est une période de construction. La ville s’étend en couronnes, puis se disperse.', 'Toute la ville d’une seule couleur, face aux forêts, aux cultures et à l’eau.', 'Une forme urbaine n’est pas un revenu : un tissu très serré est souvent populaire, un tissu aéré souvent aisé, avec des exceptions.', 'Densité de population par îlot, au recensement de 2020. Dense ne veut pas dire pauvre.', 'Cinq groupes de même population, selon les études, la place dans le logement et l’équipement. Ce n’est pas une carte des revenus.', 'Emplois dans la finance, l’information, le conseil et les sièges sociaux, établissements de plus de 30 salariés. Effectifs estimés.', 'Une lecture simple du relief, pas un zonage officiel : la plaine basse de l’ancien lac et les pentes bâties.'];
function legende() {
  if (E.eleve) return;
  const l = $('leg'), th = E.style || E.teinte; let h = '';
  if (th) h += CARTES[E.th][3](); if (E.col === 2) h += lg('#ffd21f', 'Colonnes d’emplois mondialisés', 'hauteur : emplois par hexagone de 500 m'); if (E.col === 3) h += lg('#ff7a1a', 'Colonnes de locations Airbnb', 'hauteur : logements entiers par hexagone de 500 m, Ville de Mexico seule'); if (E.col === 1) h += (h ? '<div class="sols">' : '') + (E.th === 4 && !th ? CARTES[4][3]() : '') + lg(E.th === 4 ? 'linear-gradient(90deg,#17607a,#efe3bf,#b5482a)' : '#ffd58a', 'Colonnes de population', 'hauteur : habitants par hexagone de 500 m') + (th ? '</div>' : '');
  let v = ''; if (E.inf) v += lg('#0d191d;box-shadow:inset 0 0 0 1.5px #fff', 'Voies rapides et axes') + lg('repeating-linear-gradient(90deg,#111 0 5px,#fff 5px 9px)', 'Voies ferrées') + lg('#1d6fd1', 'Métro et trains légers'); if (E.pri) v += lg('#2b1a7a;box-shadow:inset 0 0 0 1.5px #fff', 'Rues à accès privé'); if (E.mur) v += lg('#ffd23f', 'Mur de Bosque Real'); if (v) h += `<div class="${h ? 'sols' : ''}">${v}</div>`;
  if (E.style) h += `<div class="sols">${SOLS.map(s => lg(s[0], s[1])).slice(E.th === 1 ? 0 : 1, E.th === 1 ? 6 : 5).join('')}</div>`;
  l.hidden = !h; l.innerHTML = `<h2>${th ? CARTES[E.th][2] : 'Légende'}</h2>${h}`;
}
const VUES = {
  parcours: () => `<h2>Parcours</h2><div class="liste">${PARCOURS.map((p, i) => `<button data-pc="${i}">${p.n}<small>${p.d}, ${p.e.length} étapes</small></button>`).join('')}<button data-film="1">Le film<small>Survol commenté de la ville, environ ${C.round(FILM.reduce((a, f) => a + f.d, 0) / 60)} minutes</small></button></div>`,
  lieux: () => `<h2>Lieux</h2><h3 style="margin-top:0">À parcourir au niveau de la rue</h3><div class="liste deux">${LIEUX.map((l, i) => l.k === 'z' ? `<button data-l="${i}">${l.n}</button>` : '').join('')}</div><h3>Autres repères</h3><div class="liste deux">${LIEUX.map((l, i) => l.k !== 'z' ? `<button data-l="${i}">${l.n}</button>` : '').join('')}</div>`,
  cartes: () => `<h2>Cartes</h2><div class="liste deux">${CARTES.map((t, i) => `<button data-th="${i}" aria-pressed="${E.th === i}">${t[0]}<small>${t[1]}</small></button>`).join('')}</div><p style="margin:10px 12px 0">${TX[E.th]}</p><h3>Ajouter</h3>${ck('kC', 'Colonnes de population', E.col === 1)}${ck('kE', 'Colonnes d’emplois mondialisés', E.col === 2)}${ck('kA', 'Colonnes de locations Airbnb', E.col === 3)}${ck('kP', 'Rues à accès privé', E.pri)}${ck('kI', 'Routes, rails et métro actuels', E.inf)}${ck('kL', 'Anciens lacs, tracé schématique', E.lacs)}${ck('kN', 'Noms des lieux', E.noms)}${E.style ? '' : ck('kT', 'Teinter l’image avec la carte choisie', E.teinte)}`,
  outils: () => `<h2>Outils</h2><div class="champ"><label for="rx">Relief exagéré</label><b id="rxv">× ${nb(E.ex, 1)}</b><input id="rx" type="range" min="1" max="4" step=".1" value="${E.ex}"></div><div class="champ"><label for="rh">Heure de la journée, vue réelle</label><b id="rhv">${heureTx()}</b><input id="rh" type="range" min="6" max="21" step=".5" value="${E.heure}"></div>
  <details><summary>Commandes</summary><p>Glisser : se déplacer. Clic droit ou deux doigts : tourner et incliner. Molette ou pincement : changer d’échelle. Clic sur la carte : identifier le lieu. En immersion : flèches ou ZQSD pour marcher, molette pour monter. Échap : fermer ou sortir.</p></details>
  <details><summary>Vidéos</summary>${VIDEOS.map(v => `<a class="lien" href="https://www.youtube.com/watch?v=${v[0]}" target="_blank" rel="noopener">${v[1]}<small>${v[2]}</small></a>`).join('')}</details>
  <details><summary>Sources et méthode</summary><p><b>Mesuré.</b> Relief : Copernicus, 30 m. Ville de 1985 à 2015 : World Settlement Footprint Evolution (DLR), complétée jusqu’en 2019. Occupation du sol : ESA WorldCover 2021. Image : Sentinel-2, 26 novembre 2024. Bâtiments, rues et rails : Overture Maps et OpenStreetMap. Hauteurs : Google Open Buildings 2.5D, 2023. Population et logements : recensement INEGI 2020, 174 408 îlots ; recensement 2010 par secteur. Entreprises : répertoire DENUE, INEGI, novembre 2026. Locations : Inside Airbnb, 23 septembre 2026. Séismes : USGS.</p>
  <p><b>Calculé.</b> Les conditions de vie sont la moyenne de cinq indicateurs centrés et réduits : années d’études, personnes par pièce, voiture, ordinateur, internet. Les îlots sont ensuite répartis en cinq groupes de même population. Les îlots de moins de huit logements prennent la valeur de leur secteur. La densité est celle de l’îlot, sans les rues.</p>
  <p><b>Emplois mondialisés.</b> Établissements de plus de 30 salariés dans l’information, la finance, les services professionnels et les sièges sociaux. Le répertoire donne des tranches d’effectifs : chaque tranche reçoit une valeur moyenne, 450 au-delà de 250 salariés. Les chiffres indiquent des ordres de grandeur, au lieu d’enregistrement de l’établissement.</p>
  <p><b>Espaces exposés.</b> Plaine basse : ville à moins de 2 243 m sur une pente de moins de 4 %. Pentes : relief moyenné sur environ 200 m, les talus courts échappent au calcul. Ce n’est ni la zone sismique officielle ni une carte réglementaire des risques.</p>
  <p><b>Estimé.</b> Avant 1985, la ville est reconstituée à partir d’une image de l’Atlas of Urban Expansion (1807 à 1990), calée sur le satellite. Une partie du bond entre 1970 et 1985 vient de ce changement de source. Entre deux dates, l’année est interpolée. Les surfaces ne comptent que le bâti : des synthèses qui incluent les espaces ouverts donnent plus, environ 240 km² en 1950 et 690 km² en 1970. Population totale : recensements et synthèse 1900-2020, avec des périmètres variables.</p>
  <p><b>Reconstruit.</b> Les anciens lacs et la campagne disparue sont schématiques. Façades, voitures, passants, étals et essences d’arbres sont illustratifs. Dans la rue, la foule, les câbles, les réservoirs d’eau et les murs laissés bruts sont dosés selon la densité et les conditions de vie de l’îlot au recensement : c’est une hypothèse, pas un relevé. À Nezahualcóyotl et Iztapalapa, une partie des parcelles est redécoupée dans les îlots réels. Le mur de Bosque Real suit la limite des îlots du recensement, avec une hauteur supposée de 3 mètres. Les rues à accès privé sont celles relevées dans OpenStreetMap, liste incomplète. Le réseau affiché est celui d’aujourd’hui, à toutes les dates.</p></details>` };
const heureTx = () => C.floor(E.heure) + ' h' + (E.heure % 1 ? ' 30' : '');
function maj() {
  if (E.th > 2 && E.y < 2010 && E.film < 0 && !E.joue && !E.eleve) { E.th = 0; } if (E.mode === 'im') { $('info').hidden = true; E.pt = null; }
  couches(); legende(); for (const b of $('v').children) b.setAttribute('aria-pressed', b.dataset.v === E.mode); for (const b of $('st').children) b.setAttribute('aria-pressed', +b.dataset.s === E.style);
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-expanded', b.dataset.p === E.pan)); $('t').hidden = E.pan !== 'temps'; const p = $('pan'), v = VUES[E.pan]; p.hidden = !v; if (v) { const h = p.scrollTop, o = [...p.querySelectorAll('details')].map(d => d.open), foc = document.activeElement?.closest?.('#pan') && document.activeElement, cle = foc && (foc.id ? '#' + foc.id : Object.entries(foc.dataset).map(([k, x]) => `[data-${k}="${x}"]`)[0]); p.innerHTML = v(); p.querySelectorAll('details').forEach((d, i) => d.open = !!o[i]); p.scrollTop = h; if (cle) p.querySelector(cle)?.focus({ preventScroll: true }); }
}
function panneau(p) { E.pan = p; $('pan').innerHTML = ''; maj(); $('pan').scrollTop = 0; }
document.querySelector('nav').onclick = e => { const p = e.target.dataset.p; if (!p) return; if (p === 'temps') { if (E.mode === 'im') mode('3d'); if (E.th > 2) E.th = 0; E.col = 0; if (E.pan !== p && G.d < 20) voler({ d: 55 }, 2.2); } panneau(E.pan === p ? null : p); };
$('pan').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
  if (D.pc) etape(+D.pc, 0); if (D.film) film(); if (D.l) { panneau(null); fiche(LIEUX[D.l], 1); }
  if (D.th) { E.th = +D.th; E.joue = false; if (E.th > 2 && E.y < 2010) annee(2019); if (E.mode === 'im') mode('3d'); if (E.th > 1 && G.d > 66 || E.th > 4 && G.d < 18) { const q = vue([-99.10, 19.42, 56, 0, 0]); voler({ x: q.x, z: q.z, d: q.d }, 2); } if (!E.style && !E.teinte) style(1); else maj(); } });
$('pan').addEventListener('change', e => { const k = { kI: 'inf', kL: 'lacs', kN: 'noms', kT: 'teinte', kP: 'pri', kC: 'col', kE: 'col', kA: 'col' }[e.target.id]; if (k) { E[k] = e.target.checked ? { kE: 2, kA: 3 }[e.target.id] || 1 : 0; if (k === 'col' && E.col) { if (E.mode === 'im') mode('3d'); if (E.y < 2010) annee(2019); if (G.p < 40 || G.d < 14) { E.mode = '3d'; voler({ p: 60, d: C.max(30, G.d) }, 2); } } maj(); } });
$('pan').addEventListener('input', e => { if (e.target.id === 'rx') { E.ex = +e.target.value; $('rxv').textContent = '× ' + nb(E.ex, 1); } if (e.target.id === 'rh') { heure(+e.target.value); $('rhv').textContent = heureTx(); if (E.style) { E.style = 0; B.classList.remove('carte'); legende(); for (const b of $('st').children) b.setAttribute('aria-pressed', +b.dataset.s === 0); } } });
$('leg').onclick = e => { if (e.target.tagName === 'H2') $('leg').classList.toggle('ouvert'); };

const barres = g => `<div class="bars"><small>${g[1][0].toUpperCase() + g[1].slice(1)}</small>${g[0].map(r => `<div class="bar"><span>${r[0]}</span><i style="width:${r[1] / g[2] * 100}%"></i><b>${r[1]}</b></div>`).join('')}</div>`;
const tableau = t => `<table class="duo"><thead><tr>${t.tete.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${t.l.map(r => `<tr>${r.map((x, i) => i ? `<td>${x}</td>` : `<th scope="row" style="font-weight:500">${x}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
function carton(o, pied) {
  const f = $('fiche'); f.hidden = false; f.innerHTML = `<button class="x" aria-label="Fermer">×</button><h2>${o.n}</h2>${o.t ? `<p>${o.t}</p>` : ''}${o.q ? `<ol>${o.q.map(q => `<li>${q}</li>`).join('')}</ol>` : ''}${o.tab ? tableau(o.tab) : ''}${o.g ? barres(o.g) : ''}${o.src ? `<p class="src">${o.src}</p>` : ''}<div class="pied">${pied}</div>`; f.scrollTop = 0;
  f.querySelector('.x').onclick = () => { f.hidden = true; }; const m = f.querySelector('.marche'); if (m) m.onclick = () => { f.hidden = true; entrer(o.z || o.zone); };
}
function etape(i, j) {
  const p = PARCOURS[i], o = p.e[j], fin = j === p.e.length - 1; main(); E.joue = false; $('play').textContent = 'Lecture'; if (E.mode === 'im') { E.mode = '3d'; passage = 0; sens = 0; B.classList.remove('immersion'); $('joy').hidden = true; aide(''); }
  fermerInfo(); Object.assign(E, { pan: null, th: o.th || 0, inf: o.inf || 0, pri: o.pri || 0, col: o.col || 0, teinte: o.tei || 0, mode: o.v[3] < 5 ? '2d' : '3d' }); annee(o.de || o.y); style(o.s); if (o.de && !calme) E.joue = o.y; else annee(o.y); voler(vue(o.v), 3.4);
  carton(o, `<span><em>${p.n}, </em>${j + 1} / ${p.e.length}</span>${o.z ? '<button class="marche">Marcher ici</button>' : ''}${j ? '<button class="av">Précédent</button>' : ''}<button class="ap go">${fin ? (PARCOURS[i + 1] ? 'Parcours suivant' : 'Terminer') : 'Suivant'}</button>`);
  const f = $('fiche'), a = f.querySelector('.av'); if (a) a.onclick = () => etape(i, j - 1); f.querySelector('.ap').onclick = () => { if (!fin) etape(i, j + 1); else if (PARCOURS[i + 1]) etape(i + 1, 0); else { f.hidden = true; panneau('parcours'); } }; f.querySelector('.ap').focus({ preventScroll: true });
}
function fiche(l, aller) {
  if (E.eleve) return EL.lieu(l);
  const [x, z] = km(l.x, l.y); fermerInfo(); carton(l, `<span></span>${l.zone ? '<button class="marche go">Marcher dans le quartier</button>' : ''}`); if (E.pan) { E.pan = null; maj(); }
  if (aller) { if (E.mode === 'im') mode('3d'); voler({ x, z, d: l.k === 'z' ? 2.3 : l.k === 'r' ? 22 : l.k === 'l' ? 30 : 7, p: E.mode === '2d' ? 0 : l.k === 'r' ? 72 : 60 }, 3); }
}

// ---------- identifier un point de la carte
const pix = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); pix.canvas.width = pix.canvas.height = 1; pix.imageSmoothingEnabled = false;
const lire = (im, x, z) => { if (!im) return null; const n = im.width; pix.clearRect(0, 0, 1, 1); pix.drawImage(im, C.floor((x + 50) / 100 * n), C.floor((z + 50) / 100 * n), 1, 1, 0, 0, 1, 1); return pix.getImageData(0, 0, 1, 1).data; };
const fermerInfo = () => { $('info').hidden = true; E.pt = null; };
async function identifier(px, py) {
  const o = cam.position, d = new THREE.Vector3(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, .5).unproject(cam).sub(o).normalize(); if (d.y > -.002) return fermerInfo();
  let a = 0, b = 0, ok = false; const pas = C.max(.01, S.d * .01); for (let t = 0; t < 400; t += pas) { b = t; if (o.y + d.y * t < solY(o.x + d.x * t, o.z + d.z * t)) { ok = true; break; } a = t; if (o.y + d.y * t < -2.5) break; } if (!ok) return fermerInfo();
  for (let i = 0; i < 18; i++) { const t = (a + b) / 2; if (o.y + d.y * t < solY(o.x + d.x * t, o.z + d.z * t)) b = t; else a = t; } const x = o.x + d.x * b, z = o.z + d.z * b; if (C.max(C.abs(x), C.abs(z)) > 49.5) return fermerInfo();
  E.pt = [x, z]; await Promise.all([donneesSociales(3), donneesSociales(5)]).catch(() => 0); if (E.th > 2) donneesSociales(E.th); if (E.pt?.[0] !== x) return; const an = lire(E.eleve && EL.ann || terrain.ann, x, z)[0], oc = lire(terrain.occ, x, z), so = lire(imageSociale(0), x, z), en = lire(imageSociale(1), x, z), zo = km(-99.1332, 19.4326), di = so && C.round(so[0] / 30), ni = so && C.round(so[1] / 30), bati = an < 254, ep = an > 219 && bati ? [0, 0, '2020 à 2023'] : EPOQUES.find(e => an + 1800 <= e[0]);
  let pres = null, m = 2.2; for (const l of noms) if (l.k !== 'i' && l.k !== 'l') { const q = C.hypot(l.p[0] - x, l.p[1] - z); if (q < m) { m = q; pres = l; } }
  $('info').innerHTML = `<button class="x" aria-label="Fermer">×</button><h2>${pres ? 'Près de ' + pres.n.split(',')[0] : bati ? 'Ville' : 'Hors de la ville'}</h2><dl><dt>Altitude</dt><dd>${nb(C.round(altitude(x, z) * 100) * 10)} m</dd><dt>Zócalo</dt><dd>à ${nb(C.hypot(x - zo[0], z - zo[1]), 1)} km</dd>${bati ? `<dt>Construit</dt><dd>${ep[2].replace(' à ', '-')}</dd>` : `<dt>Sol</dt><dd>${SOLS[C.min(5, C.round(oc[0] / 40))][1]}</dd>`}${di ? `<dt>Densité</dt><dd>${DENSITES[di][1].toLowerCase()} hab./ha</dd>` : ''}${ni ? `<dt>Conditions</dt><dd>${NIVEAUX[ni][1].replace('Le plus', 'groupe le plus')}</dd>` : ''}${en && en[1] > 20 ? `<dt>Exposition</dt><dd>${RISQUES[C.round(en[1] / 30)][1].toLowerCase()}</dd>` : ''}</dl>`; $('info').hidden = false; $('info').querySelector('.x').onclick = fermerInfo;
}

$('v').onclick = e => { const m = e.target.dataset.v; if (m) { main(); if (m === 'im') E.pan = null; mode(m); } }; $('st').onclick = e => { if (e.target.dataset.s) { E.teinte = 0; style(+e.target.dataset.s); } };
$('bp').onclick = () => { if (prom) promenade(0); else { vuT = -9e9; promenade(1); } }; $('bh').onclick = () => { if (IG.h > .012) { IG.h = .0017; IG.tan = .03; const q = actif?.q; if (q && q.toit(I.x, I.z) > .001) { const d = q.rue?.depart(I.x - q.cx, I.z - q.cz); if (d) { I.x = d.x + q.cx; I.z = d.z + q.cz; } } } else { promenade(0); IG.h = .03; IG.tan = -.28; } hauteur(); };
$('nord').onclick = () => E.mode === 'im' ? IG.lac = C.round(I.lac / (2 * C.PI)) * 2 * C.PI : voler({ a: 0 }, 1); $('zp').onclick = () => zoomer(.6); $('zm').onclick = () => zoomer(1.6);
$('play').onclick = () => lecture(); $('ys').oninput = e => { E.joue = false; $('play').textContent = 'Lecture'; annee(+e.target.value); }; $('stop').onclick = () => stopFilm();

// ---------- noms
const noms = [...LIEUX.map(l => ({ ...l, p: km(l.x, l.y) })), ...VOIES.map(v => ({ k: 'i', n: v[0], p: km(v[1], v[2]), an: 0 }))].map(l => { const e = document.createElement(l.k === 'i' ? 'div' : 'button'); e.className = 'nom ' + l.k; e.innerHTML = `<span>${l.n}</span>`; e.hidden = true; e.tabIndex = -1; if (l.k !== 'i') e.onclick = () => fiche(l); $('noms').append(e); return { ...l, e, w: 0 }; }), pv = new THREE.Vector3();
const PR = { z: 0, r: 2, l: 1, v: 3, i: 2 }; noms.sort((a, b) => PR[a.k] - PR[b.k]);
function etiqueter() {
  const pt = $('pt'); pt.hidden = !E.pt; if (E.pt) { pv.set(E.pt[0], solY(E.pt[0], E.pt[1]), E.pt[1]).project(cam); pt.style.transform = `translate(${(pv.x + 1) * innerWidth / 2}px,${(1 - pv.y) * innerHeight / 2}px)`; }
  const pris = [], W = innerWidth, Hh = innerHeight, d = S.d, im = E.mode === 'im';
  for (const l of noms) {
    let ok = E.noms && E.film < 0 && !im && (l.k === 'z' ? d < 130 && d > .5 : l.k === 'v' ? d < 48 && d > 1 : l.k === 'r' ? d > 7 : l.k === 'l' ? E.lacs && E.y < l.fin && d > 8 : E.inf && d < 75 && d > 2) && E.y >= l.an - 1; if (E.eleve && EL.cache(l.p[0], l.p[1])) ok = false; if (E.film >= 0 && l.k === 'r' && E.film === 0) ok = true;
    if (ok) { pv.set(l.p[0], solY(l.p[0], l.p[1]) + (l.k === 'r' ? .15 : 0), l.p[1]).project(cam); const x = (pv.x + 1) * W / 2, y = (1 - pv.y) * Hh / 2; ok = pv.z < 1 && x > 50 && x < W - 50 && y > 26 && y < Hh; if (ok) { l.w ||= l.n.length * 7.6 + 12; const r = [x - l.w / 2, y - 26, x + l.w / 2, y + 8]; ok = !pris.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]); if (ok) { pris.push(r); l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } } }
    if (l.e.hidden === ok) l.e.hidden = !ok;
  }
}

// ---------- film
let fT = 0, fG = 0; const sous = $('b2').firstChild, fondu = document.createElement('div'); fondu.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .45s;z-index:4'; B.append(fondu);
const proche = v => Object.values(ZONES).find(z => { const q = vue(v); return v[2] < 6 && C.hypot(z.x - q.x, z.z - q.z) < z.r; });
let sauve = null;
function film() { if (E.mode === 'im') { E.mode = '3d'; passage = 0; sens = 0; B.classList.remove('immersion'); $('joy').hidden = true; } sauve = { th: E.th, inf: E.inf, pri: E.pri, col: E.col, teinte: E.teinte }; E.teinte = E.pri = 0; E.pan = null; fermerInfo(); E.joue = false; $('play').textContent = 'Lecture'; vol = null; $('fiche').hidden = true; B.classList.add('film'); $('stop').hidden = false; plan(0); }
async function plan(i) {
  const g = ++fG; if (i >= FILM.length) { stopFilm(); return; } fondu.style.opacity = 1; sous.style.opacity = 0; await new Promise(r => setTimeout(r, 480)); const f = FILM[i], z = proche(f.a); if (z) await charge(z); if (g !== fG) return;
  const n = FILM[i + 1] && proche(FILM[i + 1].a); if (n && !leger) setTimeout(() => charge(n), 2500); E.film = i; fT = 0; E.th = f.th || 0; E.inf = f.inf || 0; E.col = f.col || 0; if (E.th > 2) await donneesSociales(E.th).catch(() => 0); couches(); if (E.col) await attente[['', 'colonnes', 'tours', 'nuits'][E.col]]; if (g !== fG) return; for (const c of [colonnes, tours, nuits]) if (c) c.u.uCol.value = 0; E.style = f.s; B.classList.toggle('carte', !!f.s); U.uPlat.value = f.s; Object.assign(S, vue(f.a)); Object.assign(G, S); S.f = f.a[3] < 5 ? 1 : 0; annee(f.y[0]); if (z) z.e = 1; sous.textContent = f.t; sous.style.opacity = 1; fondu.style.opacity = 0;
}
function stopFilm() { fG++; E.film = -1; fondu.style.opacity = 0; B.classList.remove('film'); $('stop').hidden = true; Object.assign(G, S); E.mode = S.p < 5 ? '2d' : '3d'; if (sauve) Object.assign(E, sauve, { th: E.th }); maj(); }

// ---------- boucle
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P1 = new THREE.Vector3(), eul = new THREE.Euler(0, 0, 0, 'YXZ'); let moy = 16, lent = 0, dec = 0, decx = 0;
function poseOrbite() {
  const p = S.p * rad, a = S.a * rad, fov = 2 * C.atan(C.tan(19 * rad) / mix(1, 5, S.f)) / rad, d = S.d * C.tan(19 * rad) / C.tan(fov * rad / 2), lx = C.sin(a), lz = -C.cos(a), ty = solY(S.x, S.z);
  cam.fov = fov; cam.position.set(S.x - lx * C.sin(p) * d, ty + C.cos(p) * d, S.z - lz * C.sin(p) * d); const ro = actif?.q ? actif.q.toit(cam.position.x, cam.position.z) : 0; cam.position.y = C.max(cam.position.y, solY(cam.position.x, cam.position.z) + ro + C.min(.03, S.d * .08)); cam.up.set(lx * C.cos(p), C.sin(p) + .0001, lz * C.cos(p)); cam.lookAt(S.x, ty + C.min(.02, S.d * .03) * C.sin(p), S.z);
}
function image(t) {
  requestAnimationFrame(image); const dt = C.min(.06, (t - dernier) / 1000 || .016); moy += (C.min(100, t - dernier) - moy) * .04; dernier = t; U.uTemps.value = t / 1000;
  if (!document.hidden && moy > 34 && ++lent > 70 && dpr > .8) { dpr = C.max(.75, dpr * .8); R.setPixelRatio(dpr); lent = 0; } else if (moy < 28) lent = 0;
  if (E.joue && !E.eleve) { const v = E.y < 1900 ? 24 : E.y < 1940 ? 9 : 5; annee(E.y + v * dt); if (E.y >= (E.joue === true ? 2019 : E.joue)) { annee(E.joue === true ? 2019 : E.joue); lecture(); } }
  if (E.film >= 0) { const f = FILM[E.film]; fT += dt; const q = borne(fT / f.d, 0, 1), k = q * q * (3 - 2 * q) * .55 + q * .45, a = vue(f.a), b = vue(f.b); S.x = mix(a.x, b.x, k); S.z = mix(a.z, b.z, k); S.d = a.d * (b.d / a.d) ** k; S.p = mix(a.p, b.p, k); S.a = mix(a.a, b.a, k); annee(mix(f.y[0], f.y[1], doux(borne(fT / f.d * 1.15 - .06, 0, 1)))); if (fT > f.d && !fondu.dataset.a) { fondu.dataset.a = 1; plan(E.film + 1).finally(() => delete fondu.dataset.a); } }
  else if (vol) { vol.t += dt / vol.duree; const q = C.min(1, vol.t), k = vol.ease(q), a = vol.dep, o = vol.o; S.x = mix(a.x, o.x, k); S.z = mix(a.z, o.z, k); S.d = C.exp(mix(C.log(a.d), C.log(o.d), k) + vol.bosse * C.sin(C.PI * k)); S.p = mix(a.p, o.p, k); S.a = mix(a.a, o.a, k); Object.assign(G, { x: S.x, z: S.z, d: S.d, p: S.p, a: S.a }); if (q >= 1) { const f = vol.fin; vol = null; f(); } }
  else if (E.mode !== 'im') { const v = S.d * .7 * dt, tx = (touche.has('d') ? 1 : 0) - (touche.has('g') ? 1 : 0), ty = (touche.has('h') ? 1 : 0) - (touche.has('b') ? 1 : 0), a = S.a * rad; if (tx || ty) { G.x = borne(G.x + (C.cos(a) * tx + C.sin(a) * ty) * v, -47, 47); G.z = borne(G.z + (C.sin(a) * tx - C.cos(a) * ty) * v, -47, 47); } if (touche.has('e')) G.a += 50 * dt; if (touche.has('q')) G.a -= 50 * dt;
    const k = 1 - C.exp(-dt * 7); for (const c of 'xzpa') S[c] += (G[c] - S[c]) * k; S.d *= (G.d / S.d) ** k; }
  const vf = E.film >= 0 ? (S.p < 5 ? 1 : 0) : (E.mode === '2d' && S.p < 12 ? 1 : 0); S.f += (vf - S.f) * (1 - C.exp(-dt * 4));
  if (E.eleve) EL.image(dt);
  poseOrbite();
  if (E.mode === 'im' || passage > 0) {
    if (sens) { passage = borne(passage + sens * dt / (calme ? .01 : 3.2), 0, 1); if (passage === 1 || passage === 0) sens = 0; }
    if (E.mode === 'im' && !sens) { let ax = (touche.has('d') ? 1 : 0) - (touche.has('g') ? 1 : 0) + joy.x, av = (touche.has('h') ? 1 : 0) - (touche.has('b') ? 1 : 0) - joy.y; if (ax || av) { if (prom) promenade(0); pasM += dt * (rapide ? 1.8 : 1); } const v = C.max(rapide ? .012 : .0042, I.h * 1.3) * dt, s = C.sin(I.lac), c = C.cos(I.lac), dx = (s * av + c * ax) * v, dz = (-c * av + s * ax) * v, to = actif?.q?.toit || (() => 0); if (to(I.x + dx, I.z) < I.h || to(I.x, I.z) > I.h) I.x = borne(I.x + dx, -47, 47); if (to(I.x, I.z + dz) < I.h || to(I.x, I.z) > I.h) I.z = borne(I.z + dz, -47, 47); if (prom) { const r = actif?.q?.rue, p = r?.promener.pas(dt); if (p) { const k = 1 - C.exp(-dt * 2.2); I.x += (p.x + actif.q.cx - I.x) * k; I.z += (p.z + actif.q.cz - I.z) * k; pasM += dt; if (performance.now() - vuT > 3500 && !pts.size) { let d = (p.lac - IG.lac) % (2 * C.PI); if (d > C.PI) d -= 2 * C.PI; if (d < -C.PI) d += 2 * C.PI; IG.lac += d * (1 - C.exp(-dt * 1.1)); IG.tan += (.02 - IG.tan) * k * .3; } } } S.x = G.x = I.x; S.z = G.z = I.z; const o = to(I.x, I.z) + .0017; if (IG.h < o) IG.h = o; }
    const k = 1 - C.exp(-dt * 9); I.h += (IG.h - I.h) * k; I.lac += (IG.lac - I.lac) * k; I.tan += (IG.tan - I.tan) * k; const w = doux(passage); P1.set(I.x, solI(I.x, I.z) + I.h + (calme || I.h > .003 ? 0 : C.sin(pasM * 9.5) * .000018), I.z); eul.set(I.tan, -I.lac, 0); Q2.setFromEuler(eul); Q1.copy(cam.quaternion);
    const yS = P1.y - I.h, y0 = cam.position.y - yS; cam.position.x = mix(cam.position.x, P1.x, w); cam.position.z = mix(cam.position.z, P1.z, w); cam.position.y = yS + C.exp(mix(C.log(C.max(.0017, y0)), C.log(I.h), w)); cam.quaternion.copy(Q1).slerp(Q2, w); cam.fov = mix(cam.fov, innerWidth < innerHeight ? 66 : 54, w);
  }
  // quartier actif
  let pr = null, m = 99; for (const z of Object.values(ZONES)) { const l = C.hypot(z.x - S.x, z.z - S.z); if (l < m) { m = l; pr = z; } } const near = pr && m < pr.r + 1.2 + S.d * .25 && S.d < 13; if (near && !vol) charge(pr); const cible = near && pr.q ? pr : null;
  for (const z of Object.values(ZONES)) if (z.q) { if (z !== cible) { z.e = C.max(0, z.e - dt * 3); } z.q.G.visible = z === cible || (z === actif && z.e > 0 && !cible); }
  if (cible) { actif = cible; cible.e = C.min(1, cible.e + dt * 1.6); U.tZone.value = cible.q.sol; U.uZone.value.set(cible.q.cx, cible.q.cz, cible.q.r, cible.e); if (S.d < 4 || E.mode === 'im') cible.q.rouler(dt, cam.position.x, cam.position.z); } else U.uZone.value.w = actif ? actif.e : 0;
  // lumière et ambiance
  const ka = 1 - C.exp(-dt * 5); U.uPlat.value += ((E.eleve ? (E.mode === 'im' ? 0 : E.opa) : E.style) - U.uPlat.value) * ka; U.uTh.value = E.th; U.uTeinte.value += ((E.teinte && !E.style ? 1 : 0) - U.uTeinte.value) * ka; U.uLac.value += (E.lacs - U.uLac.value) * ka; const ve = E.mode === 'im' || E.film >= 0 && S.d < 6 ? 1 : S.d < 6 ? mix(1, E.ex, borne((S.d - 1.5) / 4.5, 0, 1)) : E.ex; U.uEx.value += (ve - U.uEx.value) * ka; if (C.abs(ve - U.uEx.value) < .003 || E.mode === 'im' && passage > .6) U.uEx.value = ve;
  { const q = cible?.q, vr = q && E.y > 1988 && !E.style && (E.mode === 'im' ? I.h < .35 : S.d < .4); if (vr && !q.rue) chargeRue(q); for (const z of Object.values(ZONES)) if (z.q?.rue) z.q.rue.G.visible = !!vr && z.q === q; if (vr && q.rue) q.rue.G.scale.y = U.uEx.value; if (vr && q.rue) q.rue.maj(dt, E.mode === 'im' ? I.x : S.x, E.mode === 'im' ? I.z : S.z, E.mode === 'im' && I.h < .1); else U.uRue.value.z = 0; }
  U.uVoile.value = (1 - S.f) * mix(1, .55, U.uPlat.value) * borne(S.p / 30, .0, 1); UC.uPapier.value = S.f; plaine.material.color.copy(U.uBrume.value).lerp(new THREE.Color('#1c2d33'), S.f);
  const ha = C.max(.0004, cam.position.y - solY(cam.position.x, cam.position.z)); cam.near = E.mode === 'im' || passage > 0 ? .0003 : borne(ha * .08, .002, 40); cam.far = 420 * mix(1, 4, S.f) + 60; cam.aspect = innerWidth / innerHeight; { const o = innerWidth < 700 && E.mode !== 'im' && E.film < 0 && $('bas').offsetHeight > 130 ? ($('bas').offsetHeight - 110) / 2 : 0; dec += (o - dec) * ka; const ox = innerWidth > 1000 && E.mode !== 'im' && E.film < 0 && (!$('fiche').hidden || E.pan) ? -240 : 0; decx += (ox - decx) * ka * .6; cam.setViewOffset(innerWidth, innerHeight, decx, dec, innerWidth, innerHeight); } cam.updateProjectionMatrix(); cam.updateMatrixWorld(); dome.position.copy(cam.position); dome.scale.setScalar(S.f > .01 ? 2.2 : 1);
  const om = !!cible && S.d < 7 && E.style === 0 || !!E.eleve && !leger && S.d < 5; soleil.castShadow = om; const w = E.mode === 'im' ? borne(I.h * 5, .075, .9) : borne(S.d * .75, .3, 2.6), fx = E.mode === 'im' ? I.x + C.sin(I.lac) * w * .6 : S.x, fz = E.mode === 'im' ? I.z - C.cos(I.lac) * w * .6 : S.z, fy = solY(fx, fz); soleil.target.position.set(fx, fy, fz); soleil.position.copy(U.uSoleil.value).multiplyScalar(6).add(soleil.target.position); if (om) { const c = soleil.shadow.camera; c.left = c.bottom = -w; c.right = c.top = w; c.near = .5; c.far = 12; c.updateProjectionMatrix(); }
  if (voies) voies.visible = !!E.inf; if (rues) rues.visible = !!E.pri && E.y > 1990;
  for (const [o, k] of [[colonnes, 1], [tours, 2], [nuits, 3]]) if (o) { const w = E.col === k && S.d > 5 && E.y > 2005 ? 1 : 0, c = o.u.uCol; c.value += (w - c.value) * (1 - C.exp(-dt * (w ? 2.2 : 8))); o.M.visible = c.value > .01; }
  terrain.mesh.userData.maj(cam); 
  const mur = ZONES.bosque.q?.mur; if (mur) { mur.visible = S.d < 16 && C.hypot(S.x - ZONES.bosque.x, S.z - ZONES.bosque.z) < 4 && S.d > .5 && E.mode !== 'im' && E.y > 1990 && !passage; if (mur.visible !== !!E.mur) { E.mur = mur.visible; legende(); } }
  for (const v of [...(voies?.visible ? voies.children : []), ...(rues?.visible ? rues.children : []), ...(mur?.visible ? mur.children : [])]) { v.material.uniforms.uPx.value = 2 * C.tan(cam.fov * rad / 2) / innerHeight / 2 * borne(1.5 - S.d / 90, .5, 1.3) ; v.material.uniforms.uA.value = E.style ? 1 : .85; }
  R.render(scene, cam); etiqueter(); $('aig').style.transform = `rotate(${E.mode === 'im' ? -I.lac / rad : -S.a}deg)`;
  const kp = E.mode === 'im' ? 0 : 2 * S.d * C.tan(19 * rad) / innerHeight; if (kp) { let L = 10 ** C.floor(C.log10(kp * 130)); for (const f of [5, 2]) if (L * f < kp * 130) { L *= f; break; } $('ec').lastChild.style.width = L / kp + 'px'; $('ec').firstChild.textContent = L >= 1 ? L + ' km' : L * 1000 + ' m'; } $('ec').hidden = !kp; 
}
function taille() { R.setSize(innerWidth, innerHeight, false); } addEventListener('resize', taille);

// ---------- démarrage
(async () => {
  let n = 0; const suivi = () => $('pr').value = ++n / 9; taille();
  try {
    terrain = await creerTerrain(scene, leger, suivi); surface = await json('surface.json'); suivi(); voies = creerVoies(await json('axes.json')); suivi(); scene.add(voies);
  } catch (e) { console.error(e); $('in').querySelector('p').textContent = 'Les données de l’atlas n’ont pas pu être chargées. Vérifiez la connexion, puis rechargez la page.'; $('pr').hidden = true; return; }
  { const m = surface.at(-1), p = surface.map((s, i) => `${i},${44 - s / m * 42}`).join(' '); $('co').setAttribute('viewBox', '0 0 212 44'); $('co').innerHTML = `<polygon points="0,44 ${p} 212,44" fill="#ffb52e55"/>`; $('ti').innerHTML = [1807, 1850, 1900, 1950, 1985, 2019].map(y => `<span style="left:${mix(1.2, 98.800, (y - 1807) / 212)}%">${y}</span>`).join(''); }
  heure(10); annee(2019); Object.assign(S, vue([-99.02, 19.36, 66, 71, -52])); Object.assign(G, S); $('pr').hidden = true; $('dem').hidden = false; $('in').classList.add('vu'); requestAnimationFrame(image);
  const partir = () => { $('in').classList.add('fin'); setTimeout(() => $('in').hidden = true, 1000); };
  $('d0').onclick = async () => { $('d0').textContent = 'Chargement…'; try { await EL.entrer(); partir(); } catch (e) { console.warn(e); $('d0').textContent = 'Réessayer le mode élève'; } };
  $('d1').onclick = () => { partir(); panneau('parcours'); voler(vue([-99.10, 19.42, 62, 52, -18]), 3.5); aide(tactile ? 'Glissez pour vous déplacer, pincez pour changer d’échelle, deux doigts pour incliner.' : 'Glissez pour vous déplacer, clic droit pour tourner, molette pour changer d’échelle.', 9); }; $('d2').onclick = () => { partir(); film(); };
})();
const EL = creerEleve({ $, B, E, S, G, U, scene, cam, km, voler, mode, entrer, annee, maj, couches, identifier, aide, fermerInfo, json, solY, ruban, calme, leger, tactile, main, terrain: () => terrain, passe: () => passage });
if (local) window.__atlas = { EL,  promenade, zone: () => actif, E, S, G, I, IG, U, ZONES, mode, style, annee, voler, vue, entrer, film, plan, charge, R, maj, heure, etape, fiche, panneau, identifier, moy: () => moy };
