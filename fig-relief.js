// Dessin du planisphère en relief : une colonne par grande ville, hauteur proportionnelle à sa population.
import*as T from'./atlas/lib/three.module.js';
import{VILLES}from'./donnees.js';
import{HAUT,TERRES,POS}from'./planisphere.js';
import{couleur,nb,doux,anime,calme}from'./outils.js?v=7';
const R=6.4,ECH=3.7,N=Object.keys(VILLES);
export function relief(cadre){
const g=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});g.shadowMap.enabled=true;g.shadowMap.type=T.PCFShadowMap;cadre.prepend(g.domElement);g.domElement.setAttribute('aria-hidden','true');
const c2=cadre.querySelector('canvas:last-of-type'),x=c2.getContext('2d'),s=new T.Scene(),cam=new T.PerspectiveCamera(17,1,10,6000);
s.add(new T.HemisphereLight('#e8f4f5','#2b454c',2.3));const so=new T.DirectionalLight('#fff3dc',2.3);so.position.set(-330,760,240);so.castShadow=true;so.shadow.mapSize.set(2048,2048);Object.assign(so.shadow.camera,{left:-620,right:620,top:460,bottom:-460,near:50,far:1700});so.shadow.normalBias=1.2;s.add(so);
// socle et continents découpés
const mer=new T.Mesh(new T.BoxGeometry(1050,10,HAUT+46),new T.MeshStandardMaterial({color:'#17343d',roughness:.85}));mer.position.y=-5;mer.receiveShadow=true;s.add(mer);
const L=TERRES.split('M').filter(Boolean).map(p=>p.replace('Z','').split('L').map(q=>q.split(',').map(Number)).map(([a,b])=>new T.Vector2(a-500,HAUT/2-b))).filter(p=>p.length>3);
const dans=(q,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(a.y>q.y!=b.y>q.y&&q.x<(b.x-a.x)*(q.y-a.y)/(b.y-a.y)+a.x)o=!o}return o};
const F=[],trous=[];for(const p of L)(L.some(q=>q!=p&&dans(p[0],q))?trous:F).push(p);
const terre=new T.Mesh(new T.ExtrudeGeometry(F.map(p=>{const f=new T.Shape(p);f.holes=trous.filter(h=>dans(h[0],p)).map(h=>new T.Path(h));return f}),{depth:7,bevelEnabled:false}).rotateX(-Math.PI/2),[new T.MeshStandardMaterial({color:'#4d757d',roughness:.9}),new T.MeshStandardMaterial({color:'#83aab0',roughness:.9})]);terre.receiveShadow=terre.castShadow=true;s.add(terre);
// les villes trop proches sont un peu écartées pour que chaque colonne reste visible
const P=N.map(n=>({x:POS[n][0]-500,z:POS[n][1]-HAUT/2}));for(let k=0;k<60;k++)for(let i=0;i<P.length;i++)for(let j=0;j<i;j++){const a=P[i],b=P[j],dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz)||1,m=(R*2+1.2-d)/2;if(m>0){a.x+=dx/d*m;a.z+=dz/d*m;b.x-=dx/d*m;b.z-=dz/d*m}}
const geo=new T.CylinderGeometry(R,R,1,40).translate(0,.5,0),C=N.map((n,i)=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:couleur(n=='Mexico'?'vif':VILLES[n][2]),roughness:.42,metalness:.05}));m.position.set(P[i].x,6.5,P[i].z);m.castShadow=m.receiveShadow=true;s.add(m);return m});
const VUES={Monde:[8,-28,985],Europe:[POS.Berlin[0]-500,POS.Berlin[1]-HAUT/2-4,270],Asie:[POS.Canton[0]-512,POS.Canton[1]-HAUT/2-8,560],Amériques:[POS.Mexico[0]-440,POS.Mexico[1]-HAUT/2+15,560]};
let W=0,H=0,h=N.map(()=>0),vue=[...VUES.Monde],az=0,el=.92,stop=()=>{},vis=[],nom='Monde';
const pt=new T.Vector3(),proj=(a,b,c)=>{pt.set(a,b,c).project(cam);return[(pt.x+1)/2*W,(1-pt.y)/2*H]};
function rendre(){if(!W)return;const[cx,cz,l]=vue,tv=Math.tan(cam.fov*Math.PI/360),d=Math.max(l/2/(tv*cam.aspect),l*.29/tv);cam.position.set(cx+Math.sin(az)*Math.cos(el)*d,Math.sin(el)*d+20,cz+Math.cos(az)*Math.cos(el)*d);cam.lookAt(cx,20,cz);cam.updateMatrixWorld();g.render(s,cam);noms()}
function noms(){x.clearRect(0,0,W,H);const et=W<560,fs=et?12:15;vis=N.map((n,i)=>{if(h[i]<=.05)return;const y=6.5+h[i]*ECH,[X,Y]=proj(P[i].x,y,P[i].z),[X0,Y0]=proj(P[i].x,6.5,P[i].z),[Xr]=proj(P[i].x+R*Math.cos(az),y,P[i].z-R*Math.sin(az));return{n,p:h[i],X,Y,X0,Y0,r:Math.abs(Xr-X)}}).filter(b=>b&&b.X>0&&b.X<W&&b.Y>-20&&b.Y<H);
 const pris=[],max=nom=='Monde'?et?5:11:16;let k=0;x.lineJoin='round';
 for(const b of[...vis].sort((a,b)=>(b.n=='Mexico')-(a.n=='Mexico')||b.p-a.p)){if(k>=max)break;const m=b.n=='Mexico',v=et||nom=='Monde'?'':' '+nb(b.p,1);x.font=`700 ${fs}px Figtree,sans-serif`;const w1=x.measureText(b.n).width,w=w1+x.measureText(v).width;
  const c=[[-w/2,-b.r*.5-7],[b.r+5,4],[-w-b.r-5,4],[b.r+4,fs*1.1],[-w-b.r-4,fs*1.1],[-w/2,-b.r*.5-7-fs*1.5],[-w/2,-b.r*.5-7-fs*3],[-w*.9,-b.r*.5-7-fs*1.6],[-w*.1,-b.r*.5-7-fs*1.6],[-w*.9,-b.r*.5-7-fs*3],[-w*.1,-b.r*.5-7-fs*3],[-w/2,-b.r*.5-7-fs*4.5],[-w/2,-b.r*.5-7-fs*6],[-w*1.1,-b.r*.5-7-fs*4.5],[w*.1,-b.r*.5-7-fs*4.5]];
  for(const[dx,dy]of c){const X=b.X+dx,Y=b.Y+dy,z=[X-3,Y-fs,X+w+3,Y+4];if(X<4||X+w>W-4||z[1]<2||pris.some(o=>o[0]<z[2]&&o[2]>z[0]&&o[1]<z[3]&&o[3]>z[1])||vis.some(o=>o!=b&&o.X+o.r>z[0]&&o.X-o.r<z[2]&&o.Y-o.r*.5<z[3]&&Math.min(o.Y+16,o.Y0)>z[1]))continue;
   pris.push(z);k++;if(dy<-b.r*.5-8-fs){x.beginPath();x.moveTo(b.X,b.Y-2);x.lineTo(Math.max(X+4,Math.min(X+w-4,b.X)),Y+5);x.lineWidth=1.5;x.strokeStyle='#f3f6f1cc';x.stroke()}
   x.lineWidth=4;x.strokeStyle='#0d191de0';x.fillStyle=m?couleur('vif'):'#f3f6f1';x.strokeText(b.n,X,Y);x.fillText(b.n,X,Y);if(v){x.font=`500 ${fs}px Figtree,sans-serif`;x.strokeText(v,X+w1,Y);x.fillText(v,X+w1,Y)}break}}}
function va(n){stop();nom=n;const a=[...vue],b=VUES[n],a0=az,e0=el;const pas=f=>{const e=doux(f);vue=a.map((q,i)=>q+(b[i]-q)*e);az=a0*(1-e);el=e0+(.92-e0)*e;rendre()};if(calme())pas(1);else stop=anime(1100,pas)}
const bt=document.createElement('div');bt.className='vues';bt.innerHTML=Object.keys(VUES).map(n=>`<button data-vue="${n}" aria-pressed="${n=='Monde'}">${n}</button>`).join('');cadre.append(bt);
bt.onclick=e=>{const n=e.target.dataset.vue;if(!n)return;for(const b of bt.children)b.setAttribute('aria-pressed',b==e.target);va(n)};
let g0=null;c2.addEventListener('pointerdown',e=>{stop();g0=[e.clientX,e.clientY,az,el];c2.setPointerCapture(e.pointerId)});for(const n of['pointerup','pointercancel'])c2.addEventListener(n,()=>g0=null);
c2.addEventListener('pointermove',e=>{if(!g0)return;az=Math.max(-.9,Math.min(.9,g0[2]-(e.clientX-g0[0])*.005));if(e.pointerType=='mouse')el=Math.max(.35,Math.min(1.45,g0[3]+(e.clientY-g0[1])*.004));rendre()});
return{classe:'relief',get glisse(){return!!g0},
 taille(w,k,r){W=w;H=k;g.setPixelRatio(r);g.setSize(W,H,false);x.setTransform(r,0,0,r,0,0);cam.aspect=W/H;cam.updateProjectionMatrix()},
 trace(q){h=[...q];q.forEach((p,i)=>{C[i].visible=p>.05;C[i].scale.y=Math.max(.01,p*ECH)});rendre()},
 sous(X,Y){return[...vis].sort((a,b)=>b.Y0-a.Y0).find(b=>Math.abs(X-b.X)<b.r+3&&Y>b.Y-b.r&&Y<b.Y0+b.r)}}}
