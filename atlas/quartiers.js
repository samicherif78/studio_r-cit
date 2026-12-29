// Quartiers détaillés : bâtiments extrudés, arbres, circulation, voies.
import * as THREE from 'three';
import { U, BASE, altitude, charger, tex, solVu, recensement, SOCF } from './terrain.js';
import { voiture, minibus, matiere } from './rue.js';
import { EPOQUES, NIVEAUX } from './donnees.js';
const i16 = b => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Int16Array(a.buffer); };
const alea = g => () => (g = Math.imul(g ^ g >>> 15, 1 | g) + 0x6D2B79F5 | 0, ((g ^ g >>> 14) >>> 0) / 4294967296);
export const CENTRES = {};
let dates = null; export const datesTours = () => dates ||= fetch('data/tours.json').then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => { dates = null; return { z: {}, lab: [], n: null }; });

export async function creerQuartier(nom, coeur, leger) {
  const [dt, z, im, recens] = await Promise.all([datesTours(), fetch(`data/zone_${nom}.json`).then(r => { if (!r.ok) throw new Error(nom); return r.json(); }), charger(`data/sol_${nom}.jpg`), recensement()]);
  const cx = z.E / 1000 - 500, cz = -(z.N - 2149500) / 1000, r = z.r / 1000, G = new THREE.Group(); G.position.set(cx, 0, cz);
  const rnd = alea(7); let B = i16(z.b);
  // murs relevés sur la limite entre deux communes : tronçons de 12 m, 3,2 m de haut
  if (z.m) { const M = []; for (const a of z.m) for (let i = 2; i < a.length; i += 2) { const x = a[i - 2], y = a[i - 1], dx = a[i] - x, dy = a[i + 1] - y, L = Math.hypot(dx, dy); if (L < 1) continue; const n = Math.ceil(L / 120), ex = -dy / L * 3, ey = dx / L * 3; for (let k = 0; k < n; k++) { const p = x + dx * k / n, q = y + dy * k / n, u = x + dx * (k + 1) / n, v = y + dy * (k + 1) / n; M.push(4, 32, 1990, 1, p - ex, q - ey, u - ex, v - ey, u + ex, v + ey, p + ex, q + ey); } } const T = new Int16Array(B.length + M.length); T.set(B); T.set(M, B.length); B = T; }
  // couleur réelle des toits, lue sur l'image satellite
  const T = Math.round(z.r * 2 / 10), cv = document.createElement('canvas'); cv.width = cv.height = T; const c2 = cv.getContext('2d', { willReadFrequently: true });
  c2.drawImage(coeur, (cx + 31) * 100 - z.r / 10, (cz + 19) * 100 - z.r / 10, T, T, 0, 0, T, T); const ton = c2.getImageData(0, 0, T, T).data;
  // grille de hauteurs (2 m) pour les collisions
  const HG = Math.ceil(z.r), hg = document.createElement('canvas'); hg.width = hg.height = HG; const hc = hg.getContext('2d', { willReadFrequently: true }); hc.fillStyle = '#000'; hc.fillRect(0, 0, HG, HG);
  // niveau social de l'îlot : décide de la part de murs laissés bruts
  const KN = 96, nc0 = document.createElement('canvas'); nc0.width = nc0.height = KN; const nx0 = nc0.getContext('2d', { willReadFrequently: true }); nx0.imageSmoothingEnabled = false; if (recens) { const f = recens.width / 100; nx0.drawImage(recens, (cx - r + 50) * f, (cz - r + 50) * f, 2 * r * f, 2 * r * f, 0, 0, KN, KN); } const np = nx0.getImageData(0, 0, KN, KN).data;
  const niveau = (x, y) => Math.round(np[(Math.min(KN - 1, Math.max(0, (y + r) / (2 * r) * KN | 0)) * KN + Math.min(KN - 1, Math.max(0, (x + r) / (2 * r) * KN | 0))) * 4 + 1] / 30), toitures = [];
  let nv = 0, ni = 0; for (let i = 0; i < B.length;) { const n = B[i]; nv += n * 5; ni += n * 6 + (n - 2) * 3; i += 4 + n * 2; }
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), A = new Float32Array(nv * 4), F = new Float32Array(nv * 2), I = new Uint32Array(ni);
  const murs = ['#d9d2c5', '#c9c2b6', '#e6e0d3', '#b9b2a8', '#d6b48c', '#c98f6b', '#cf9c93', '#a9b7bd', '#d8c48f', '#bcae9d', '#e9e4da', '#a7a29b'].map(h => new THREE.Color(h));
  const verre = ['#8fa4b2', '#a9b8c2', '#7d919e', '#c3c8ca', '#b5aa9b', '#93a3a6'].map(h => new THREE.Color(h)), col = new THREE.Color(), blanc = new THREE.Color('#d8cfbd');
  let v = 0, k = 0, V2 = [], rang = 0; const dz = dt.z[nom] || {};
  const put = (x, y, zz, nx, ny, nzz, c, b, yr, s, ty, u, h) => { P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = zz; N[v * 4] = nx * 127; N[v * 4 + 1] = ny * 127; N[v * 4 + 2] = nzz * 127; C[v * 4] = c.r * 255; C[v * 4 + 1] = c.g * 255; C[v * 4 + 2] = c.b * 255; C[v * 4 + 3] = 255; A[v * 4] = b; A[v * 4 + 1] = yr; A[v * 4 + 2] = s; A[v * 4 + 3] = ty; F[v * 2] = u; F[v * 2 + 1] = h; return v++; };
  for (let i = 0; i < B.length;) {
    const n = B[i], h = B[i + 1] / 10, to = dz[rang++], an = B[i + 2] + (to ? ((to[0] - 1900) * 2 + to[1]) / 256 : 0), aire = B[i + 3]; i += 4; V2.length = 0; let mx = 0, my = 0;
    for (let q = 0; q < n; q++, i += 2) { const p = new THREE.Vector2(B[i] / 1e4, -B[i + 1] / 1e4); V2.push(p); mx += p.x; my += p.y; } mx /= n; my /= n;
    let base = 9; for (const p of V2) base = Math.min(base, solVu(cx + p.x, cz + p.y));
    const s = rnd(), nis = niveau(mx, my), ty = aire === 1 ? 8 : h > 24 ? 2 : aire > 900 ? 1 : nis > 0 && nis < 4 && s * 7.13 % 1 < [0, .5, .34, .14][nis] ? .25 : 0; if (ty < 1 && h < 15 && aire > 38) toitures.push(mx, my, base - BASE + h / 1000, s * 3.77 % 1); const mur = ty === 8 ? blanc : ty === 2 ? verre[s * verre.length | 0] : murs[s * murs.length | 0];
    const ti = (Math.min(T - 1, Math.max(0, (my + r) * 100 | 0)) * T + Math.min(T - 1, Math.max(0, (mx + r) * 100 | 0))) * 4, va = .86 + rnd() * .28;
    col.setRGB(Math.min(1, ton[ti] / 255 * va), Math.min(1, ton[ti + 1] / 255 * va), Math.min(1, ton[ti + 2] / 255 * va)); // en sRGB, converti dans le shader
    let u = 0; const H = h / 1000;
    for (let q = 0; q < n; q++) {
      const a = V2[q], b = V2[(q + 1) % n], dx = b.x - a.x, dz = b.y - a.y, l = Math.hypot(dx, dz) || 1e-6, nx = -dz / l, nz = dx / l, e = v, L = l * 1000;
      const m2 = { r: mur.r ** (1 / 2.2), g: mur.g ** (1 / 2.2), b: mur.b ** (1 / 2.2) };
      put(a.x, 0, a.y, nx, 0, nz, m2, base, an, s, ty, u, 0); put(b.x, 0, b.y, nx, 0, nz, m2, base, an, s, ty, u + L, 0); put(b.x, H, b.y, nx, 0, nz, m2, base, an, s, ty, u + L, h); put(a.x, H, a.y, nx, 0, nz, m2, base, an, s, ty, u, h);
      I[k++] = e; I[k++] = e + 1; I[k++] = e + 2; I[k++] = e; I[k++] = e + 2; I[k++] = e + 3; u += L;
    }
    const e = v; for (const p of V2) put(p.x, H, p.y, 0, 1, 0, ty === 8 ? blanc : col, base, an, s, ty === 8 ? 8 : 9, p.x * 1000, h);
    for (const t of THREE.ShapeUtils.triangulateShape(V2, [])) { I[k++] = e + t[0]; I[k++] = e + t[1]; I[k++] = e + t[2]; }
    hc.fillStyle = `rgb(${Math.min(255, Math.max(1, h))},0,0)`; hc.beginPath(); V2.forEach((p, q) => hc[q ? 'lineTo' : 'moveTo']((p.x + r) / (2 * r) * HG, (p.y + r) / (2 * r) * HG)); hc.fill(); if (ty === 8) { hc.strokeStyle = 'rgb(3,0,0)'; hc.lineWidth = 1.6; hc.stroke(); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('teinte', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aB', new THREE.BufferAttribute(A, 4)); g.setAttribute('aF', new THREE.BufferAttribute(F, 2)); g.setIndex(new THREE.BufferAttribute(I.subarray(0, k), 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5, 0), r * 1.6);
  const vertex = `float an=floor(aB.y),cd=floor(fract(aB.y)*256.+.5)*uEleve,ye=1900.+floor(cd*.5),po=cd>.5?mix(min(1.,.007/max(position.y,.001)),1.,smoothstep(ye-3.,ye,uY)):1.;transformed.y=(aB.x-${BASE})*uEx+(position.y>0.?position.y*po*clamp((uY-an)*.6+.6,0.,1.):-.012);if(uY<an-1.)transformed.y-=.02;`;
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'bat' + nom; // les coordonnées du quartier sont dans le programme
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 teinte,aB;attribute vec2 aF;uniform float uEx,uY,uEleve;flat varying vec4 vB;flat varying float vTo;varying vec3 vT,vN2;varying vec2 vF,vM;').replace('#include <begin_vertex>', `vec3 transformed=position;${vertex}vB=vec4(aB.x,cd>.5&&uY>=ye-2.?min(ye,uY):an,aB.zw);vTo=cd>.5&&uY>=ye-2.?(mod(cd,2.)>.5?4.:6.):0.;vF=aF;vT=pow(teinte.rgb,vec3(2.2));vN2=normal;vM=position.xz+vec2(${cx.toFixed(5)},${cz.toFixed(5)});`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      flat varying vec4 vB;flat varying float vTo;varying vec3 vT,vN2;varying vec2 vF,vM;uniform float uY,uPlat,uNuit,uTeinte,uVoile,uTemps;uniform vec3 uBrume,uEp[${EPOQUES.length}],uTi[6],uVille;uniform float uEpA[${EPOQUES.length}];uniform int uTh;uniform sampler2D tTis,tSoc;
      ${SOCF}
      float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.54);}float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}`)
      .replace('#include <map_fragment>', `if(uY<vB.y-1.)discard;vec3 c=vT;float feu=0.,vi=0.;float dc=vViewPosition.z;
        if(vB.w>7.5&&vB.w<8.5){c*=.86+.14*step(.03,fract(vF.x/3.))*step(.05,fract(vF.y/1.1));}else if(vB.w<8.5){float et=vB.w>1.5?3.5:2.9,pas=vB.w>1.5?2.4:3.1;vec2 w=vec2(vF.x/pas,vF.y/et),fw=fract(w),id=floor(w);float net=smoothstep(1.6,.5,dc),pres=smoothstep(.30,.06,dc);
          vec2 fa=fwidth(w)*.8+.004;float bx=vB.w>1.5?.08:.28,bas=vB.w>1.5?.22:.30;float fen=smoothstep(bx-fa.x,bx+fa.x,fw.x)*(1.-smoothstep(1.-bx-fa.x,1.-bx+fa.x,fw.x))*smoothstep(bas-fa.y,bas+fa.y,fw.y)*(1.-smoothstep(.82-fa.y,.82+fa.y,fw.y));
          float brut=step(.15,vB.w)*step(vB.w,.35),plein=1.;if(vB.w<.5)plein=step(.30,h1(id+vB.z*91.));if(vB.w>.5&&vB.w<1.5)plein=step(.55,h1(id+vB.z*37.));fen*=plein;
          if(brut>.5){vec2 b=vec2(vF.x/.4+.5*mod(floor(vF.y/.2),2.),vF.y/.2),k=abs(fract(b)-.5);float jo=max(smoothstep(.45-fwidth(b.x),.49,k.x),smoothstep(.41-fwidth(b.y),.47,k.y));c=vec3(.31,.30,.285)*(1.+.28*(h1(floor(b)+vB.z)-.5)*pres);c*=1.-.32*jo*smoothstep(.09,.02,dc);c=mix(c,vec3(.40,.39,.365),max(step(.92,fw.y),step(.94,fract(vF.x/3.1+.03))));}
          else if(vB.w<1.5){float so=step(vF.y,1.02)*step(h1(vec2(vB.z*77.,3.)),.55);c=mix(c,c*c*.9+.02,so);c=mix(c,vec3(.72,.70,.66)*dot(c,vec3(.6))+c*.4,step(.955,fw.y)*step(h1(vec2(vB.z*19.,8.)),.5));}
          {float co=br(vec2(vF.x*1.1+vB.z*90.,vF.y*.22))*.6+br(vec2(vF.x*4.3,vF.y*.7+vB.z*50.))*.4;c*=1.-(vB.w>1.5?.06:.26)*co*mix(.35,1.,pres);c*=1.+.10*(h1(floor(vF*38.))-.5)*smoothstep(.05,.01,dc);}
          vec3 vit=mix(vec3(.10,.13,.16),vec3(.32,.42,.50),vB.w>1.5?.55+.3*h1(id):.15+.2*h1(id));vec2 wq=clamp(vec2((fw.x-bx)/(1.-2.*bx),(fw.y-bas)/(.82-bas)),0.,1.);
          if(vB.w<1.5){float ri=step(h1(id*3.1+vB.z*5.),.55);vit=mix(vit,vec3(.40,.38,.33)*(.85+.15*sin(wq.x*70.)),ri*pres*.6*step(h1(id+2.7)*.5,wq.y));}vit*=1.-.6*pres*max(smoothstep(.86,1.,wq.y),smoothstep(.10,0.,wq.x));
          c=mix(c,vit,fen*mix(.45,.94,net));vi=fen;feu=fen*step(.52,h1(id*1.7+vB.z*13.));c*=.72+.28*smoothstep(0.,4.,vF.y);
          if(pres>0.){float cad=(step(abs(fw.x-.5),.5-bx+.022)*step(bas-.03,fw.y)*step(fw.y,.838)-step(abs(fw.x-.5),.5-bx)*step(bas,fw.y)*step(fw.y,.82))*plein;c=mix(c,brut>.5?vec3(.30):vB.w>1.5?vec3(.2):vec3(.60),max(cad,0.)*pres);
            c=mix(c,vec3(.50),smoothstep(.016,.008,abs(fw.x-.5))*fen*pres*.8);if(vB.w<.5&&id.y<1.5&&h1(id+vB.z*7.)<.75)c=mix(c,vec3(.05),fen*smoothstep(.10,.04,dc)*max(step(abs(fract(vF.x/.13)-.5),.08),step(abs(fract(vF.y/.62)-.5),.018)));}
          if(vF.y<3.15&&vB.w<1.5||vF.y<2.75){float tr=floor(vF.x/3.8),q=fract(vF.x/3.8),r=h1(vec2(tr,vB.z*57.)),g2=smoothstep(.55,.2,dc);vec3 rc=r<.25?vec3(.30,.33,.36):r<.4?vec3(.30,.09,.07):r<.52?vec3(.07,.20,.30):r<.62?vec3(.42,.38,.28):vec3(.36,.37,.37);float bout=step(.12,q)*step(q,.88);
            if(vF.y<2.75){float por=bout*step(vF.y,2.45)*step(r,.72);rc*=.82+.25*mix(.5,step(.5,fract(vF.y*9.)),smoothstep(.12,.04,dc));rc*=1.-.5*smoothstep(2.25,2.45,vF.y)*pres;
              if(r<.17&&vB.w<1.5){vec2 et2=vec2(vF.x/.21,vF.y/.42);float ha2=h1(floor(et2)+vB.z*31.);vec3 pr2=.10+.34*vec3(h1(floor(et2)+1.3),h1(floor(et2)+5.1)*.8,h1(floor(et2)+9.7)*.55);pr2*=step(.12,fract(et2.y))*step(.08,fract(et2.x))*step(.25,ha2);rc=mix(vec3(.035,.032,.03),pr2,smoothstep(.12,.03,dc)*.8)*(.45+.55*smoothstep(0.,1.4,vF.y));feu=max(feu,por);}
              if(vB.w>1.5)rc=vec3(.10,.14,.17);c=mix(c,rc,por*smoothstep(1.2,.4,dc));vi*=1.-por;if(r>.17)feu*=1.-por*.6;}
            else if(r<.4&&brut<.5){float en=step(.06,q)*step(q,.94);vec3 fo=r<.08?vec3(.55,.06,.05):r<.16?vec3(.04,.14,.36):r<.24?vec3(.62,.42,.05):r<.32?vec3(.05,.26,.14):vec3(.62,.60,.55);vec2 lt=vec2(q*3.8/.19,(vF.y-2.84)/.2);float le=step(0.,lt.y)*step(lt.y,1.)*step(.22,q)*step(q,.78)*step(.2,fract(lt.x))*step(.18,h1(floor(lt)+tr+r))*step(.28,h1(floor(vec2(lt.x*3.,lt.y*3.))+r*9.));fo=mix(fo,r<.32?vec3(.75):vec3(.10),le*smoothstep(.09,.03,dc)*.9);c=mix(c,fo,en*g2);vi*=1.-en;}}}
        else{c=mix(vec3(dot(c,vec3(.33))),c,.8)*1.75+.025;c*=.94+.1*h1(floor(vM*700.));}
        vec3 ep=uEp[${EPOQUES.length - 1}];for(int i=${EPOQUES.length - 1};i>=0;i--)if(vB.y-1800.<=uEpA[i])ep=uEp[i];
        vec3 pl=ep;if(uTh==1)pl=uVille;if(uTh==2){vec2 tu=(vM-vec2(-31.,-19.))/40.96;float q=floor(texelFetch(tTis,clamp(ivec2(tu*1280.),ivec2(0),ivec2(1279)),0).r*255./40.+.5);pl=q<.5?vec3(.62):uTi[int(q)];}
        if(uTh>2){vec3 o=texelFetch(tSoc,ivec2((vM+50.)/100.*vec2(textureSize(tSoc,0))),0).rgb;int kc=classe(o);if(uTh==7&&vTo>.5)kc=int(vTo+.5);pl=socC(kc,vM);}
        if(vB.w>7.5&&vB.w<8.5)pl=vec3(.012);else c=mix(c,pl*(vB.w<8.5?.8:1.),uTeinte*.52);diffuseColor.rgb=c;`)
      .replace('#include <opaque_fragment>', `        if(vi>0.){float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);outgoingLight=mix(outgoingLight,uBrume*.85,vi*(vB.w>1.5?.16+.55*fr:.05+.4*fr)*(1.-uNuit*.5));}
        outgoingLight=mix(outgoingLight,pl*(vB.w>8.5?1.06:.62+.22*vN2.x+.12*vN2.z),uPlat);
        outgoingLight+=uNuit*(1.-uPlat)*diffuseColor.rgb*vec3(.62,.44,.25)*exp(-vF.y/5.)*smoothstep(.6,.2,dc);
        outgoingLight+=uNuit*feu*(1.-uPlat)*mix(vec3(1.,.66,.32),vec3(.9,.93,1.),step(1.5,vB.w)*.6)*.85;
        outgoingLight=mix(outgoingLight,uBrume,clamp((1.-exp(-pow(dc/175.,2.2)))*uVoile,0.,1.));
        #include <opaque_fragment>`);
  };
  const bat = new THREE.Mesh(g, m); bat.castShadow = bat.receiveShadow = true;
  bat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  bat.customDepthMaterial.onBeforeCompile = s => { Object.assign(s.uniforms, { uEx: U.uEx, uY: U.uY, uEleve: U.uEleve }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aB;uniform float uEx,uY,uEleve;').replace('#include <begin_vertex>', `vec3 transformed=position;${vertex}`); };
  G.add(bat);
  // arbres
  const A3 = i16(z.t), na = A3.length / 3 | 0; let nt = leger ? Math.min(na, 5000) : na;
  const ico = new THREE.IcosahedronGeometry(1, leger ? 0 : 1), ip = ico.attributes.position, tp = [], tc = [];
  for (let i = 0; i < ip.count; i++) { const x = ip.getX(i), y = ip.getY(i), q = ip.getZ(i), f = .82 + .3 * Math.abs(Math.sin(x * 7.1 + y * 4.3) * Math.cos(q * 6.7 + y * 3.1)); tp.push(x * .42 * f, .63 + y * .37 * f, q * .42 * f); const o = .62 + .45 * (y * .5 + .5); tc.push(o, o, o); }
  const cy = new THREE.CylinderGeometry(.035, .055, .4, 5, 1, true).toNonIndexed(), cp = cy.attributes.position; for (let i = 0; i < cp.count; i++) { tp.push(cp.getX(i), cp.getY(i) + .19, cp.getZ(i)); tc.push(1.5, .85, .75); }
  const ga = new THREE.BufferGeometry(); ga.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); ga.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); ga.computeVertexNormals();{const q=ga.attributes.position,m=ga.attributes.normal;for(let i=0;i<ip.count;i++){const x=q.getX(i)/.42,y=(q.getY(i)-.63)/.37,w=q.getZ(i)/.42,l=Math.hypot(x,y,w)||1;m.setXYZ(i,m.getX(i)*.3+x/l*.7,m.getY(i)*.3+y/l*.7,m.getZ(i)*.3+w/l*.7);}}
  const ma = new THREE.MeshLambertMaterial({ vertexColors: true }); ma.customProgramCacheKey = () => 'arb' + nom;
  ma.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uEx,uTemps;uniform vec3 uRue;varying float vD;').replace('#include <project_vertex>', `if(uRue.z>0.&&distance(instanceMatrix[3].xz+vec2(${cx.toFixed(5)},${cz.toFixed(5)}),uRue.xy)<uRue.z)transformed*=0.;
      vec4 mvPosition=instanceMatrix*vec4(transformed,1.);mvPosition.y+=(instanceMatrix[3].y-${BASE})*uEx-instanceMatrix[3].y;mvPosition.x+=sin(uTemps*1.3+instanceMatrix[3].x*900.)*transformed.y*transformed.y*.00022;
      mvPosition=modelViewMatrix*mvPosition;vD=-mvPosition.z;gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD;uniform float uPlat,uVoile;uniform vec3 uBrume;').replace('#include <opaque_fragment>', `outgoingLight=mix(outgoingLight,vec3(.10,.36,.17),uPlat*.8);outgoingLight=mix(outgoingLight,uBrume,clamp((1.-exp(-pow(vD/175.,2.2)))*uVoile,0.,1.));\n#include <opaque_fragment>`);
  };
  const arbres = [], arb = new THREE.InstancedMesh(ga, ma, nt), O = new THREE.Object3D(), verts = ['#4f6b35', '#5d7a3c', '#6d8244', '#43602f', '#7b8c4a', '#58733f'].map(h => new THREE.Color(h));
  for (let i = 0; i < nt; i++) { const x = A3[i * 3] / 1e4, q = -A3[i * 3 + 1] / 1e4, h = A3[i * 3 + 2] / 1e4; const pied = solVu(cx + x, cz + q); arbres.push(x, q, h, rnd()); O.position.set(x, pied, q); O.rotation.y = rnd() * 6.3; O.scale.set(h * (.85 + rnd() * .5), h, h * (.85 + rnd() * .5)); O.updateMatrix(); arb.setMatrixAt(i, O.matrix); arb.setColorAt(i, verts[rnd() * verts.length | 0]); }
  arb.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); arb.customDepthMaterial.onBeforeCompile = s => { s.uniforms.uEx = U.uEx; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uEx;').replace('#include <project_vertex>', `vec4 mvPosition=instanceMatrix*vec4(transformed,1.);mvPosition.y+=(instanceMatrix[3].y-${BASE})*uEx-instanceMatrix[3].y;mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`); };
  arb.frustumCulled = false; arb.castShadow = !leger; arb.receiveShadow = true; G.add(arb);
  // circulation
  const ax = z.a.map(a => { const p = []; let L = 0; for (let i = 1; i < a.length; i += 2) { const q = [a[i] / 1e4, -a[i + 1] / 1e4, 0]; if (p.length) L += Math.hypot(q[0] - p[p.length - 1][0], q[1] - p[p.length - 1][1]); q[2] = L; p.push(q); } return { p, L, w: a[0] }; }).filter(a => a.L > .06);
  const nc = Math.min(leger ? 250 : 900, ax.length * 5), mc = matiere(0, { reflet: 1 }), flotte = [voiture(0), voiture(1), minibus()].map(g => { const m = new THREE.InstancedMesh(g, mc, Math.max(1, nc)); m.frustumCulled = false; m.castShadow = true; m.count = 0; m.setColorAt(0, new THREE.Color(1, 1, 1)); G.add(m); return m; }), etat = [], pe = ['#eceeed', '#c9cccd', '#2a2d31', '#8c1d1f', '#4c5a68', '#3f6f86', '#eceeed', '#9a9c9e'].map(h => new THREE.Color(h));
  const poids = ax.map(a => a.L * a.w), tot = poids.reduce((a, b) => a + b, 0);
  for (let i = 0; i < nc; i++) { let t = rnd() * tot, j = 0; while (t > poids[j] && j < ax.length - 1) t -= poids[j++]; const k = rnd(); etat.push({ a: ax[j], d: rnd() * ax[j].L, s: (ax[j].w > 15 ? .016 : .009) * (.7 + rnd() * .6), o: 1.8 + (ax[j].w > 13 ? rnd() * 2 | 0 : 0) * 3.4, v: rnd() < .5 ? -1 : 1, m: k < .66 ? 0 : k < .92 ? 1 : 2, c: pe[rnd() * pe.length | 0] }); }
  O.rotation.order = 'YXZ';
  const rouler = (dt, ox, oz) => {
    for (const m of flotte) { m.count = 0; m.visible = U.uY.value >= 1950; } if (!nc || U.uY.value < 1950) return; const ex = U.uEx.value, y = (a, b) => (solVu(cx + a, cz + b) - BASE) * ex;
    for (const e of etat) { e.d += e.s * dt * e.v; if (e.d > e.a.L) e.d -= e.a.L; if (e.d < 0) e.d += e.a.L; const p = e.a.p; let q = 1; while (q < p.length - 1 && p[q][2] < e.d) q++; const a = p[q - 1], b = p[q], l = b[2] - a[2] || 1e-6, t = (e.d - a[2]) / l, dx = (b[0] - a[0]) / l * e.v, dz = (b[1] - a[1]) / l * e.v, o = e.o / 1000, x = a[0] + (b[0] - a[0]) * t - dz * o, w = a[1] + (b[1] - a[1]) * t + dx * o;
      const loin = Math.hypot(cx + x - ox, cz + w - oz); if (loin < .0026 || loin > 1.6 || toit(cx + x, cz + w) > .001) continue; const h = y(x, w); O.position.set(x, h + .00006, w); O.rotation.set(loin < .3 ? -Math.atan2(y(x + dx * .002, w + dz * .002) - h, .002) : 0, Math.atan2(dx, dz), 0); O.scale.setScalar(.001); O.updateMatrix(); const m = flotte[e.m]; m.setColorAt(m.count, e.c); m.setMatrixAt(m.count++, O.matrix); }
    for (const m of flotte) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  };
  const toits = hc.getImageData(0, 0, HG, HG).data;
  const toit = (x, y) => { const i = ((x - cx + r) / (2 * r) * HG) | 0, j = ((y - cz + r) / (2 * r) * HG) | 0; return i < 0 || j < 0 || i >= HG || j >= HG ? 0 : toits[(j * HG + i) * 4] / 1000; };
  const sol = tex(im, true); G.visible = false; let mur = null;
  if (z.m) { mur = new THREE.Group(); const L = z.m.map(a => a.map((v, i) => v / 10 + (i % 2 ? z.N - 2149500 : z.E - 500000))); ruban(mur, L, '#0d191d', 1, 5.2, .0012).renderOrder = 30; ruban(mur, L, '#ffd23f', 1, 3, .0014).renderOrder = 31; mur.visible = false; for (const q of mur.children) q.material.depthTest = false; }
  return { nom, mur, G, cx, cz, r, sol, rouler, toit, ax, arbres, toitures, nb: z.nb, rue: null };
}

// ruban drapé sur le relief, avec une largeur minimale à l'écran
export function ruban(G, L, coul, w, px, haut, tirets) {
    const P = [], S = [], D = [], I = []; let n = 0;
    for (const a of L) { let dist = 0; const pts = []; for (let i = 0; i < a.length; i += 2) { const x = a[i] / 1000, z = -a[i + 1] / 1000; if (pts.length) { const [u, v] = pts[pts.length - 1], l = Math.hypot(x - u, z - v), k = Math.ceil(l / .15); for (let q = 1; q < k; q++) pts.push([u + (x - u) * q / k, v + (z - v) * q / k]); } pts.push([x, z]); }
      pts.forEach((p, i) => { const a0 = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a0[0], dz = b[1] - a0[1], l = Math.hypot(dx, dz) || 1; if (i) dist += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); const h = altitude(p[0], p[1]); for (const s of [-1, 1]) { P.push(p[0], h, p[1]); S.push(-dz / l * s, dx / l * s); D.push(dist); } if (i) I.push(n - 2, n - 1, n, n, n - 1, n + 1); n += 2; }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 2)); g.setAttribute('d', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { uEx: U.uEx, uBrume: U.uBrume, uVoile: U.uVoile, uC: { value: new THREE.Color(coul) }, uPx: { value: 1 }, uA: { value: 1 } },
      vertexShader: `attribute vec2 s;attribute float d;uniform float uEx,uPx;varying float vD,vL,vK;void main(){vec3 p=position;p.y=(p.y-${BASE})*uEx+.004;float c=length((viewMatrix*vec4(p,1.)).xyz);float w=max(${(w / 2000).toFixed(5)},c*uPx*${px.toFixed(2)});p.xz+=s*w;p.y+=${haut}*c;vD=c;vL=d;vK=w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform vec3 uC,uBrume;uniform float uVoile,uA;varying float vD,vL,vK;void main(){${tirets ? 'if(fract(vL/(vK*10.))>.62)discard;' : ''}float b=1.-exp(-pow(vD/175.,2.2));gl_FragColor=vec4(mix(uC,uBrume,b*uVoile),uA);\n#include <colorspace_fragment>\n}` });
    const q = new THREE.Mesh(g, m); q.frustumCulled = false; G.add(q); return q;
  }
export function creerVoies(d) {
  const G = new THREE.Group(), st = { m: ['#ffffff', 34, 3.1, '#1a1420'], t: ['#ffffff', 28, 2.4, '#1a1420'], p: ['#ffffff', 18, 1.2, '#4a4150'], r: ['#111111', 9, 1.3, null], l: ['#1d6fd1', 12, 1.8, null] };
  const bande = (...a) => ruban(G, ...a);
  let o = 1; for (const k of ['p', 't', 'm', 'r', 'l']) { const [c, w, px, b] = st[k]; if (b) bande(d[k], b, w * 1.5, px * 1.5, .00012).renderOrder = o++; else if (k === 'r') bande(d[k], '#ffffff', w * 1.6, px * 1.7, .00012).renderOrder = o++; bande(d[k], c, w, k === 'r' ? px * .9 : px, .0002, k === 'r').renderOrder = o++; }
  G.visible = false; return G;
}

export function creerRues(d) { // rues dont l'accès est privé
  const G = new THREE.Group(); ruban(G, d, '#ffffff', 9, 2.1, .00012).renderOrder = 20; ruban(G, d, '#2b1a7a', 6, 1.25, .0002).renderOrder = 21; G.visible = false; return G;
}
export function creerColonnes(d, ech = .0004, teinte = '#ffd58a') { // population : un hexagone de 500 m, hauteur proportionnelle
  const n = d.length / 4, g = new THREE.CylinderGeometry(.24, .24, 1, 6, 1).translate(0, .5, 0), u = { uCol: { value: 0 } }, clairs = NIVEAUX.map(c => new THREE.Color(c ? c[0] : '#8b9093')), une = new THREE.Color(teinte);
  const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uEx: U.uEx, uBrume: U.uBrume, uVoile: U.uVoile }, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uEx,uCol;varying float vD,vY;').replace('#include <project_vertex>', `vec4 mvPosition=instanceMatrix*vec4(transformed.x,0.,transformed.z,1.);float hc=length(instanceMatrix[1].xyz);mvPosition.y=(instanceMatrix[3].y-${BASE})*uEx-.03+transformed.y*hc*uCol;vY=transformed.y;mvPosition=modelViewMatrix*mvPosition;vD=-mvPosition.z;gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD,vY;uniform vec3 uBrume;uniform float uVoile;').replace('#include <opaque_fragment>', 'outgoingLight*=.62+.45*vY;outgoingLight=mix(outgoingLight,uBrume,clamp((1.-exp(-pow(vD/175.,2.2)))*uVoile,0.,1.));\n#include <opaque_fragment>'); };
  const M = new THREE.InstancedMesh(g, m, n), O = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const x = d[i * 4] / 100, z = -d[i * 4 + 1] / 100; O.position.set(x, altitude(x, z), z); O.scale.set(1, Math.max(.01, d[i * 4 + 2] * ech), 1); O.updateMatrix(); M.setMatrixAt(i, O.matrix); M.setColorAt(i, une); }
  M.frustumCulled = false; M.visible = false;
  return { M, u, peindre: niveau => { for (let i = 0; i < n; i++) M.setColorAt(i, niveau ? clairs[d[i * 4 + 3]] || clairs[0] : une); M.instanceColor.needsUpdate = true; } };
}
