// Terrain : relief réel, satellite, aplats cartographiques et ville datée pixel par pixel.
import * as THREE from 'three';
import { EPOQUES, SOLS, TISSUS, VILLE, DENSITES, NIVEAUX, EMPLOIS, RISQUES, TYPES, GAINS, STATUTS } from './donnees.js';
export const HN = 1024, COTE = 100;           // 1 unité = 1 km, carré de 100 km (UTM 14 N)
export const H = new Float32Array(HN * HN);   // altitude en km
const lin = h => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };

export function altitude(x, z) {               // altitude réelle (km) au point
  const u = Math.min(HN - 1.001, Math.max(0, (x + 50) / COTE * HN - .5)), v = Math.min(HN - 1.001, Math.max(0, (z + 50) / COTE * HN - .5));
  const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * HN + i;
  return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + HN] * (1 - a) + H[k + HN + 1] * a) * b;
}
export const BASE = 2.23;                      // fond du bassin : pivot de l'exagération
// classe d'un quartier et couleur, avec le passage de 2010 à 2020 en onde depuis le centre (uBal : centre, rayon, avancée)
export const SOCF = `uniform vec3 uSoc[7],uDep[7];uniform vec4 uBal;
      int classe(vec3 o){int c=int((uTh==3||uTh==5||uTh==7?o.r:uTh==9?o.b:o.g)*8.5+.02);if(uTh==7){vec2 q=floor(o.rg*255.+.5);float t=mod(q.x,30.)*15.+mod(q.y,30.);if(t>.5&&uY>=1900.+t)c=4;}return c;}
      vec3 socC(int c,vec2 p){if(uBal.w<0.||uTh<8)return uSoc[c];float d=distance(p,uBal.xy)/uBal.z,t=uBal.w*1.12,f=smoothstep(t,t-.05,d),g=step(.02,distance(uDep[c],uSoc[c]));vec3 v=mix(uDep[c],uSoc[c],f);
        return mix(v,vec3(1.),g*(.8*smoothstep(.10,.0,abs(d-t+.05))*step(uBal.w,.999)+.26*f*(.5+.5*sin(uTemps*2.6))));}`;
export const U = {                             // uniforms partagés
  uEx: { value: 1.5 }, uY: { value: 2019 }, uPlat: { value: 0 }, uTh: { value: 0 }, uTeinte: { value: 0 }, uLac: { value: 1 },
  uNuit: { value: 0 }, uBrume: { value: new THREE.Color('#c9d6df') }, uVoile: { value: 1 }, uSoleil: { value: new THREE.Vector3(.4, .7, -.5) },
  uZone: { value: new THREE.Vector4(0, 0, 0, 0) }, tZone: { value: null }, uTemps: { value: 0 }, uRue: { value: new THREE.Vector3(0, 0, 0) }, uOeil: { value: new THREE.Vector3() }, tSoc: { value: null }, uFoc: { value: new THREE.Vector4(0, 0, 1, 0) }, uEpN: { value: lin('#14cfe0') }, uNeuf: { value: 0 }, uFront: { value: 0 }, uDate: { value: 0 }, uEleve: { value: 0 }, uDep: { value: Array.from({ length: 7 }, () => new THREE.Vector3(.4, .4, .4)) }, uBal: { value: new THREE.Vector4(0, 0, 1, -1) }, uSoc: { value: Array.from({ length: 7 }, () => new THREE.Vector3(.24, .26, .28)) }
};
// hauteur exacte du maillage affiché : les objets de la rue y reposent sans flotter
let PASM = 100 / 1024; export const reglerPas = p => { PASM = p; };
export function solVu(x, z) {
  const u = (x + 50) / PASM, v = (z + 50) / PASM, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = (p, q) => altitude(-50 + p * PASM, -50 + q * PASM), B = h(i + 1, j), C = h(i, j + 1);
  if (a + b < 1) { const A = h(i, j); return A + (B - A) * a + (C - A) * b; } const D = h(i + 1, j + 1); return D + (C - D) * (1 - a) + (B - D) * (1 - b);
}
export const solY = (x, z) => (altitude(x, z) - BASE) * U.uEx.value;

const charger = (u, suivi) => new Promise((ok, non) => {
  const im = new Image(); im.onload = () => { suivi?.(); ok(im); }; im.onerror = () => non(new Error(u)); im.src = u;
});
export { charger };
const tex = (im, srgb, near) => {
  const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (near) { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; } else { t.anisotropy = 8; }
  t.needsUpdate = true; return t;
};
export { tex };
// densité et conditions de vie : image chargée à la première demande
const PAL = [DENSITES, NIVEAUX, EMPLOIS, RISQUES, TYPES, GAINS, STATUTS].map(p => Array.from({ length: 7 }, (_, i) => p[i] ? lin(p[i][0]) : lin('#8b9093')));
const soc = [null, null, null], imSoc = [null, null, null], tSo = [null, null, null]; export const imageSociale = i => imSoc[i];
export function donneesSociales(th) { // 3 et 4 : recensement ; 5 et 6 : emplois et risques
  const k = th > 6 ? 2 : th > 4 ? 1 : 0, poser = () => { U.uSoc.value = PAL[th - 3]; U.tSoc.value = tSo[k]; }; if (tSo[k]) { poser(); return Promise.resolve(); } voulu = th; return prendre(k);
}
export const recensement = () => prendre(0).then(() => imSoc[0]).catch(() => null);
function prendre(k) {
  return soc[k] ||= charger(['data/social.png', 'data/enjeux.png', 'data/evol.png'][k]).then(im => { imSoc[k] = im; tSo[k] = tex(im, false, true); const w = voulu; if ((w > 6 ? 2 : w > 4 ? 1 : 0) === k) donneesSociales(w); }).catch(e => { soc[k] = null; throw e; });
}
let voulu = 3;

export async function creerTerrain(scene, leger, suivi) {
  const D = 'data/', noms = ['relief.png', leger ? 'sol_2k.jpg' : 'sol.jpg', 'coeur.jpg', 'campagne.jpg', 'annees.png', 'occup.png', 'tissu.png'];
  const [rel, sol, coeur, camp, ann, occ, tis] = await Promise.all(noms.map(n => charger(D + n, suivi)));
  const cv = document.createElement('canvas'); cv.width = cv.height = HN; const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(rel, 0, 0); const px = cx.getImageData(0, 0, HN, HN).data;
  for (let i = 0; i < HN * HN; i++) H[i] = (1600 + (px[i * 4] * 256 + px[i * 4 + 1]) / 10) / 1000;
  const tH = new THREE.DataTexture(H, HN, HN, THREE.RedFormat, THREE.FloatType); tH.needsUpdate = true;
  const pas = COTE / HN, P = new Uint16Array(HN * HN * 2);
  for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) {
    const a = H[j * HN + Math.max(0, i - 1)], b = H[j * HN + Math.min(HN - 1, i + 1)], c = H[Math.max(0, j - 1) * HN + i], d = H[Math.min(HN - 1, j + 1) * HN + i];
    P[(j * HN + i) * 2] = THREE.DataUtils.toHalfFloat((b - a) / (2 * pas)); P[(j * HN + i) * 2 + 1] = THREE.DataUtils.toHalfFloat((d - c) / (2 * pas));
  }
  const tP = new THREE.DataTexture(P, HN, HN, THREE.RGFormat, THREE.HalfFloatType); tP.minFilter = tP.magFilter = THREE.LinearFilter; tP.needsUpdate = true;
  const vide = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); vide.needsUpdate = true; U.tZone.value = vide; U.tSoc.value ||= new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); U.tSoc.value.needsUpdate = true;
  Object.assign(U, {
    tH: { value: tH }, tP: { value: tP }, tSol: { value: tex(sol, true) }, tCoeur: { value: tex(coeur, true) }, tCamp: { value: tex(camp, true) },
    tAn: { value: tex(ann, false, true) }, tOcc: { value: tex(occ, false, true) }, tTis: { value: tex(tis, false, true) },
    uEp: { value: EPOQUES.map(e => lin(e[1])) }, uEpA: { value: EPOQUES.map(e => e[0] - 1800) }, uSols: { value: SOLS.map(s => lin(s[0])) },
    uTi: { value: [lin('#cccccc'), ...TISSUS.slice(1).map(s => lin(s[0]))] }, uVille: { value: lin(VILLE) }
  });
  // grille instanciée + jupe
  const N = leger ? 16 : 32, pos = [], idx = [], g = new THREE.InstancedBufferGeometry();
  for (let j = -1; j <= N + 1; j++) for (let i = -1; i <= N + 1; i++) { const bord = i < 0 || j < 0 || i > N || j > N; pos.push(Math.min(N, Math.max(0, i)) / N, bord ? -1 : 0, Math.min(N, Math.max(0, j)) / N); }
  const W = N + 3; for (let j = 0; j < W - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
  const MAX = 1400, off = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); off.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iO', off); g.instanceCount = 0;
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 iO; uniform highp sampler2D tH; uniform float uEx; varying vec2 vM; varying vec3 vW;
      float alt(vec2 p){vec2 q=clamp((p+50.)/100.*${HN}.-.5,vec2(0.),vec2(${HN - 1}.001-.01));ivec2 i=ivec2(floor(q));vec2 f=q-vec2(i);ivec2 k=min(i+1,ivec2(${HN - 1}));
        return mix(mix(texelFetch(tH,i,0).r,texelFetch(tH,ivec2(k.x,i.y),0).r,f.x),mix(texelFetch(tH,ivec2(i.x,k.y),0).r,texelFetch(tH,k,0).r,f.x),f.y);}`)
      .replace('#include <begin_vertex>', `vec3 transformed=vec3(iO.x+position.x*iO.z,0.,iO.y+position.z*iO.z);
        transformed.y=(alt(transformed.xz)-${BASE})*uEx+position.y*iO.z*.06;vM=transformed.xz;vW=transformed;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
float gh(vec2 p){p=mod(p,4096.);return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.545);}float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1.,0.)),f.x),mix(gh(i+vec2(0.,1.)),gh(i+1.),f.x),f.y);}

      varying vec2 vM; varying vec3 vW; uniform float uEx,uY,uPlat,uTeinte,uNuit,uVoile,uTemps,uLac; uniform int uTh; uniform vec3 uBrume,uSoleil; uniform vec4 uZone,uFoc;uniform vec3 uEpN;uniform float uNeuf,uDate;
      uniform sampler2D tP,tSol,tCoeur,tCamp,tAn,tOcc,tTis,tZone,tSoc; uniform vec3 uEp[${EPOQUES.length}],uSols[6],uTi[6],uVille; uniform float uEpA[${EPOQUES.length}];
      ${SOCF}
      vec3 coulEp(float a){if(a>219.5&&a<253.)return uEpN;for(int i=0;i<${EPOQUES.length};i++)if(a<=uEpA[i])return uEp[i];return uEp[${EPOQUES.length - 1}];}
      float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      vec3 gA,gE;`)
      .replace('#include <map_fragment>', `
        vec2 uv=(vM+50.)/100.;float cam=length(cameraPosition-vW);
        // ville datée : 4 voisins, transition douce
        vec2 q=uv*4096.-.5;ivec2 i0=ivec2(floor(q));vec2 f=q-vec2(i0);float bati=0.,neuf=0.,bt=0.;vec3 ep=vec3(0.);
        for(int j=0;j<2;j++)for(int i=0;i<2;i++){float w=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y);float a=floor(texelFetch(tAn,clamp(i0+ivec2(i,j),ivec2(0),ivec2(4095)),0).r*255.+.5);
          float o=a<254.?clamp((uY-1800.-a)*.9+1.,0.,1.):0.;bati+=w*o;ep+=w*o*coulEp(a);neuf+=w*o*clamp(1.-(uY-1800.-a)/7.,0.,1.);bt+=w*step(a,254.);}
        ep/=max(bati,1e-3);
        // occupation et lacs
        vec2 r=uv*2048.-.5;ivec2 k0=ivec2(floor(r));vec2 g=r-vec2(k0);vec3 so=vec3(0.);float lac=0.;
        for(int j=0;j<2;j++)for(int i=0;i<2;i++){float w=(i==0?1.-g.x:g.x)*(j==0?1.-g.y:g.y);vec2 o=floor(texelFetch(tOcc,clamp(k0+ivec2(i,j),ivec2(0),ivec2(2047)),0).rg*255.+.5);
          so+=w*uSols[int(o.r/40.+.5)];lac+=w*uLac*step(1.,o.g)*clamp((o.g+1800.-uY)*.25,0.,1.);}
        lac=smoothstep(.35,.65,lac)*(1.-smoothstep(.2,.6,bati));
        vec3 ville=ep;if(uTh==1)ville=uVille;if(uTh==2){vec2 tu=(vM-vec2(-31.,-19.))/40.96;ville=vec3(.62);
          if(min(tu.x,tu.y)>0.&&max(tu.x,tu.y)<1.){vec2 tq=tu*1280.-.5;ivec2 t0=ivec2(floor(tq+.5));float c=floor(texelFetch(tTis,clamp(t0,ivec2(0),ivec2(1279)),0).r*255./40.+.5);ville=c<.5?vec3(.62):uTi[int(c)];}}
        float cov=smoothstep(.35,.6,bati);
        if(uTh>2){ivec2 ts=textureSize(tSoc,0);vec2 sq=uv*vec2(ts)-.5;ivec2 s0=ivec2(floor(sq));vec2 sf=sq-vec2(s0);vec3 cs=vec3(0.);float ws=0.;
          for(int j=0;j<2;j++)for(int i=0;i<2;i++){float w=(i==0?1.-sf.x:sf.x)*(j==0?1.-sf.y:sf.y);vec3 o=texelFetch(tSoc,clamp(s0+ivec2(i,j),ivec2(0),ts-1),0).rgb;int c=classe(o);if(c>0){cs+=w*socC(c,vM);ws+=w;}}
          ville=mix(uSoc[0],cs/max(ws,1e-3),smoothstep(.3,.6,ws));if(uDate<.5)cov=max(cov,smoothstep(.3,.6,ws));}
        // réaliste
        vec3 sat=texture2D(tSol,uv).rgb;vec2 cu=(vM-vec2(-31.,-19.))/40.96;float ci=min(min(cu.x,cu.y),min(1.-cu.x,1.-cu.y));
        if(ci>0.)sat=mix(sat,texture2D(tCoeur,cu).rgb,smoothstep(0.,.02,ci)*(1.-smoothstep(28.,60.,cam)));
        float zi=0.;if(uZone.w>0.){vec2 zu=(vM-uZone.xy)/uZone.z*.5+.5;float zb=min(min(zu.x,zu.y),min(1.-zu.x,1.-zu.y));
          if(zb>0.){zi=smoothstep(0.,.05,zb)*uZone.w;sat=mix(sat,texture2D(tZone,zu).rgb,zi);}}
        vec3 champ=texture2D(tCamp,uv).rgb;champ*=.86+.28*hh(floor(vM*5.+vec2(hh(floor(vM.yy*5.)),0.)))*smoothstep(60.,10.,cam)+.05;
        float efface=(1.-smoothstep(.25,.65,bati))*smoothstep(.02,.3,bt);vec3 reel=mix(sat,champ,efface);
        reel=mix(reel,mix(vec3(.10,.17,.19),vec3(.16,.27,.30),.5+.5*sin(vM.x*3.+vM.y*2.)*.3*smoothstep(30.,8.,cam)),lac);
        reel=mix(reel,ville,uTeinte*cov*.52);reel+=vec3(1.,.42,.12)*neuf*.55*(1.-smoothstep(2014.,2019.,uY)*.9)*smoothstep(2.,14.,cam);
        if(zi<.99){float gr=(hh(floor(vM*900.))-.5)*.10*smoothstep(3.,.3,cam);reel*=1.+gr*(1.-zi);}
        // aplats
        vec3 plat=mix(so,uSols[4],lac);plat=mix(plat,ville,cov);plat=mix(plat,vec3(1.,.97,.82),uNeuf*neuf*cov*.6*(1.-smoothstep(1978.,1986.,uY)));
        // après 1985, la ville avance par petites taches : un halo de la couleur de la période les signale pendant 4 ans, vu de loin
        if(uTh==0&&uNeuf>.01&&uY>1985.5){float ha=0.,ra=clamp(cam*.0035,.05,.32);for(int n=0;n<12;n++){float an=float(n)*2.39996;vec2 p=(vM+vec2(cos(an),sin(an))*ra*sqrt((float(n)+.5)/12.)+50.)/100.*4096.;
          float a=floor(texelFetch(tAn,clamp(ivec2(floor(p)),ivec2(0),ivec2(4095)),0).r*255.+.5),d=uY-1800.-a;if(a>185.5&&a<254.&&d>=0.)ha=max(ha,1.-d/4.);}
          plat=mix(plat,coulEp(uY-1800.),clamp(ha,0.,1.)*uNeuf*smoothstep(12.,35.,cam)*.9);}
        {float pr=1.-smoothstep(.02,.16,vViewPosition.z);if(pr>0.){vec2 g=vM*1000.;float a=gr(g*22.)*.5+gr(g*7.)*.3+gr(g*1.7)*.4;reel*=mix(1.,.72+.46*a,pr);}}float lu=dot(reel,vec3(.3,.59,.11));reel=max(mix(vec3(lu),reel,1.16),0.);reel=pow(reel*1.12,vec3(1.18));diffuseColor.rgb=reel;gA=plat;`)
      .replace('#include <normal_fragment_begin>', `vec2 pe=texture2D(tP,(vM+50.)/100.).rg*uEx;vec3 nW=normalize(vec3(-pe.x,1.,-pe.y));vec3 normal=normalize((viewMatrix*vec4(nW,0.)).xyz);vec3 nonPerturbedNormal=normal;`)
      .replace('#include <opaque_fragment>', `
        float om=dot(nW,normalize(vec3(-.55,.75,-.45)))/.75;outgoingLight=mix(outgoingLight,gA*clamp(.35+.65*om,.45,1.12),uPlat);
        if(uNuit>0.){vec2 c=floor(vM*22.);float l=hh(c)*hh(c+7.);outgoingLight+=uNuit*bati*(1.-uPlat)*mix(.07,1.,smoothstep(1.,9.,vViewPosition.z))*(vec3(1.,.62,.28)*(.10+.75*l*l)+vec3(1.,.85,.6)*step(.985,hh(floor(vM*70.)))*.8);}
        if(uFoc.w>0.){float o=smoothstep(uFoc.z*.98,uFoc.z*1.04,distance(vM,uFoc.xy))*uFoc.w;outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.33)))*.42,o*.85);}
        float br=1.-exp(-pow(cam/175.,2.2));float bx=max(abs(vM.x),abs(vM.y));br=max(br*uVoile,smoothstep(44.,49.9,bx)*uVoile);
        outgoingLight=mix(outgoingLight,uBrume,clamp(br,0.,1.));
        #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh);
  // quadtree
  const fr = new THREE.Frustum(), M = new THREE.Matrix4(), box = new THREE.Box3(), minT = 100 / 32; reglerPas(minT / N);
  mesh.userData.maj = cam => {
    M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(M); let n = 0; const ex = U.uEx.value, zoom = 38 / cam.fov;
    const rec = (x, z, t) => {
      box.min.set(x, -.7 * ex, z); box.max.set(x + t, 3.3 * ex, z + t); if (!fr.intersectsBox(box)) return;
      const dx = Math.max(x - cam.position.x, 0, cam.position.x - x - t), dz = Math.max(z - cam.position.z, 0, cam.position.z - z - t), d = Math.hypot(dx, dz, cam.position.y) / zoom;
      if (t > minT && d < t * 2.1) { const h = t / 2; rec(x, z, h); rec(x + h, z, h); rec(x, z + h, h); rec(x + h, z + h, h); return; }
      if (n < MAX) off.setXYZ(n++, x, z, t);
    };
    rec(-50, -50, 100); g.instanceCount = n; off.needsUpdate = true;
  };
  return { mesh, coeur, vide, ann, occ };
}
