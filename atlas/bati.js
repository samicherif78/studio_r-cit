// Toute la ville en 3D à l'approche du sol : 4,4 millions d'emprises réelles, chargées par tuiles de 5 km.
import * as THREE from 'three';
import { U, BASE, HN, SOCF } from './terrain.js';
import { EPOQUES } from './donnees.js';
const TAILLE = i => i <= 200 ? i * .5 : 100 + (i - 200) * 8, HAUT = i => i <= 200 ? i * .5 : 100 + (i - 200) * 3;

const blocs = new Map(), bloc = k => { if (!blocs.has(k)) blocs.set(k, fetch(`data/blocs/b${k}.json`).then(r => { if (!r.ok) throw new Error(k); return r.json(); }).catch(e => { blocs.delete(k); throw e; })); return blocs.get(k); };
export async function creerBati(leger) {
  const existe = new Set(await fetch('data/blocs/liste.json').then(r => r.json())), G = new THREE.Group(), tuiles = new Map(), MAXI = leger ? 40000 : 120000; G.visible = false;
  // boîte sans fond : x, z dans [-.5, .5], y dans [0, 1]
  const P = [], N = [], I = [], face = (a, b, c, d, n) => { const k = P.length / 3; for (const p of [a, b, c, d]) { P.push(...p); N.push(...n); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, h = .5;
  face([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h], [0, 0, 1]); face([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h], [0, 0, -1]); face([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h], [1, 0, 0]); face([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h], [-1, 0, 0]); face([-h, 1, h], [h, 1, h], [h, 1, -h], [-h, 1, -h], [0, 1, 0]);
  const pos = new THREE.Float32BufferAttribute(P, 3), nor = new THREE.Float32BufferAttribute(N, 3), uL = { value: leger ? 3.4 : 6.5 };
  const tete = `attribute vec4 iP;attribute vec3 iQ;uniform highp sampler2D tH;uniform float uEx,uY,uLim;uniform vec4 uZone;uniform vec3 uCam;varying float vH;
    float alt(vec2 p){vec2 q=clamp((p+50.)/100.*${HN}.-.5,vec2(0.),vec2(${HN - 1}.-.01));ivec2 i=ivec2(floor(q));vec2 f=q-vec2(i);ivec2 k=min(i+1,ivec2(${HN - 1}));return mix(mix(texelFetch(tH,i,0).r,texelFetch(tH,ivec2(k.x,i.y),0).r,f.x),mix(texelFetch(tH,ivec2(i.x,k.y),0).r,texelFetch(tH,k,0).r,f.x),f.y);}`;
  const corps = `float ca=cos(iQ.x),sa=sin(iQ.x);vec2 pl=position.xz*iP.zw;vec3 transformed=vec3(iP.x+pl.x*ca+pl.y*sa,0.,iP.y-pl.x*sa+pl.y*ca);float y0=(alt(iP.xy)-${BASE})*uEx,dq=distance(uCam.xz,iP.xy);
    float cr=uCam.y*smoothstep(uLim,uLim*.7,dq)*clamp((uY-floor(iQ.z))*.6+.6,0.,1.),cd=floor(fract(iQ.z)*256.+.5),ye=1900.+floor(cd*.5);if(cd>.5)cr*=mix(min(1.,.007/iQ.y),1.,smoothstep(ye-3.,ye,uY));if(uZone.w>.5&&max(abs(iP.x-uZone.x),abs(iP.y-uZone.y))<uZone.z-.004)cr=0.;vH=position.y*iQ.y*1000.;transformed.y=cr<.01?-9.:y0+(position.y>.5?iQ.y*cr:-.012);`;
  const uC = { value: new THREE.Vector3() }, lier = s => Object.assign(s.uniforms, U, { uLim: uL, uCam: uC });
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    lier(s); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${tete}varying vec3 vRe,vPl;varying vec4 vF;varying vec2 vM;uniform sampler2D tSol,tCoeur,tSoc;uniform int uTh;uniform float uTemps;${SOCF}uniform vec3 uEp[${EPOQUES.length}],uEpN;uniform float uEpA[${EPOQUES.length}];`)
      .replace('#include <beginnormal_vertex>', 'float cn=cos(iQ.x),sn=sin(iQ.x);vec3 objectNormal=vec3(normal.x*cn+normal.z*sn,normal.y,-normal.x*sn+normal.z*cn);')
      .replace('#include <begin_vertex>', `${corps}vM=iP.xy;vec2 uv0=(iP.xy+50.)/100.,cu=(iP.xy-vec2(-31.,-19.))/40.96;vec3 sa0=min(min(cu.x,cu.y),min(1.-cu.x,1.-cu.y))>.002?textureLod(tCoeur,cu,0.).rgb:textureLod(tSol,uv0,0.).rgb;float al=fract(sin(dot(iP.xy,vec2(127.1,311.7)))*43758.5);
        float gs=dot(sa0,vec3(.33));vec3 mu=al<.3?vec3(.62,.58,.51):al<.5?vec3(.66,.63,.58):al<.62?vec3(.56,.40,.26):al<.74?vec3(.50,.27,.18):al<.86?vec3(.44,.43,.41):vec3(.55,.52,.30);if(iQ.y>.024)mu=vec3(.34,.42,.48);
        vRe=normal.y>.5?mix(vec3(gs),sa0,.8)*1.5+.04:mu*(.8+.3*fract(al*17.));vF=vec4((abs(normal.x)>.5?position.z*iP.w:position.x*iP.z)*1000.,normal.y,al,iQ.y*1000.);
        float aa=cd>.5&&uY>=ye-2.?ye:floor(iQ.z);vPl=uEpN;for(int i=${EPOQUES.length - 1};i>=0;i--)if(aa-1800.<=uEpA[i])vPl=uEp[i];if(aa>2019.5)vPl=uEpN;
        if(uTh>2){vec3 o=vec3(0.);ivec2 b=ivec2(uv0*4096.);for(int k=0;k<5;k++){vec3 q=texelFetch(tSoc,clamp(b+ivec2(k==1?1:k==2?-1:0,k==3?1:k==4?-1:0),ivec2(0),ivec2(4095)),0).rgb;if(o.r+o.g+o.b<.01)o=q;}int kc=classe(o);if(uTh==7){if(cd>.5&&uY>=ye-2.)kc=mod(cd,2.)>.5?4:6;else if(kc==4)kc=int(o.r*8.5+.02);}vPl=socC(kc,iP.xy);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRe,vPl;varying vec4 vF;varying float vH;varying vec2 vM;uniform float uPlat,uNuit;uniform vec4 uFoc;float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.54);}`)
      .replace('#include <map_fragment>', `vec3 c=vRe;float dc=vViewPosition.z,feu=0.;c=mix(c,vPl,uPlat*(vF.y>.5?.96:.86));if(vF.y<.5){vec2 w=vec2(vF.x/3.2,vH/2.95),f=fract(w),fa=fwidth(w);float n=1.-smoothstep(.25,.7,max(fa.x,fa.y));float v=step(.26,f.x)*step(f.x,.74)*step(.32,f.y)*step(f.y,.8)*step(.25,h2(floor(w)+vF.z*90.));if(vF.w>24.)v=step(.08,f.x)*step(.25,f.y);feu=v*step(.6,h2(floor(w)+vF.z*31.));c=mix(c,vec3(.10,.13,.16),v*n*.62);c*=.68+.32*smoothstep(0.,7.,vH);c=mix(c,c*.8,step(.95,f.y)*n);}else c*=.94+.12*vF.z;diffuseColor.rgb=c;`)
      .replace('#include <opaque_fragment>', `outgoingLight+=uNuit*feu*vec3(1.,.66,.32)*.7*(1.-uPlat*.7);if(uFoc.w>0.){float o=smoothstep(uFoc.z*.98,uFoc.z*1.04,distance(vM,uFoc.xy))*uFoc.w;outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.33)))*.42,o*.85);}\n#include <opaque_fragment>`);
  };
  const prof = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); prof.onBeforeCompile = s => { lier(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + tete).replace('#include <begin_vertex>', corps); };

  async function charger(t) {
    const o = { cel: [] }; tuiles.set(t, o); try {
      const j = (await bloc((t / 40 | 0) * 10 + (t % 20 >> 1)))[t], z = Uint8Array.from(atob(j.b), c => c.charCodeAt(0)), b = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), n = b.length / 9; let k = 0;
      for (let c = 0; c < 16; c++) { const q = j.n[c]; if (!q) continue; const to = new Map((j.v || []).map(e => e)); const p = new Float32Array(q * 4), a = new Float32Array(q * 3), ox = -50 + 5 * (t % 20) + 1.25 * (c % 4), oz = -50 + 5 * (t / 20 | 0) + 1.25 * (c >> 2);
        for (let i = 0; i < q; i++, k++) { p[i * 4] = ox + (b[k] + 256 * b[n + k]) / 4000; p[i * 4 + 1] = oz + (b[2 * n + k] + 256 * b[3 * n + k]) / 4000; p[i * 4 + 2] = TAILLE(b[4 * n + k]) / 1000; p[i * 4 + 3] = TAILLE(b[5 * n + k]) / 1000; a[i * 3] = b[6 * n + k] * Math.PI / 180; a[i * 3 + 1] = HAUT(b[7 * n + k]) / 1000; a[i * 3 + 2] = 1800 + b[8 * n + k] + (to.get(k) || 0) / 256; }
        const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setIndex(I); g.setAttribute('iP', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('iQ', new THREE.InstancedBufferAttribute(a, 3)); g.instanceCount = q; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(ox + .625, .4, oz + .625), 1.5);
        const M = new THREE.Mesh(g, m); M.customDepthMaterial = prof; M.castShadow = !leger; M.receiveShadow = true; M.visible = false; G.add(M); o.cel.push({ M, x: ox + .625, z: oz + .625, q }); }
    } catch (e) { console.warn(e); tuiles.delete(t); }
  }
  let der = 0;
  return { G, uL, maj(x, z, haut, portee) {
    G.visible = haut > .001; if (haut < 0) return; uC.value.set(x, haut, z); uL.value += (portee - uL.value) * .15; const now = performance.now(); if (now - der < 160) return; der = now; const L = portee;
    for (let i = Math.max(0, (x + 50 - L) / 5 | 0); i <= Math.min(19, (x + 50 + L) / 5 | 0); i++) for (let j = Math.max(0, (z + 50 - L) / 5 | 0); j <= Math.min(19, (z + 50 + L) / 5 | 0); j++) { const t = j * 20 + i, dx = Math.max(-50 + i * 5 - x, 0, x + 45 - i * 5), dz = Math.max(-50 + j * 5 - z, 0, z + 45 - j * 5); if (existe.has(t) && !tuiles.has(t) && Math.hypot(dx, dz) < L) charger(t); }
    const l = []; for (const [t, o] of tuiles) { for (const c of o.cel) { c.d = Math.hypot(c.x - x, c.z - z); if (c.d < L + .9) l.push(c); else c.M.visible = false; } if (tuiles.size > 14 && o.cel.length && o.cel.every(c => c.d > L + 9)) { for (const c of o.cel) { G.remove(c.M); c.M.geometry.dispose(); } tuiles.delete(t); } }
    l.sort((a, b) => a.d - b.d); let s = 0; for (const c of l) { s += c.q; c.M.visible = s < MAXI; }
  }, infos: () => [tuiles.size, G.children.filter(c => c.visible).length, G.children.reduce((a, c) => a + (c.visible ? c.geometry.instanceCount : 0), 0)] };
}
