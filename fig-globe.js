// Figure 3. Globe : une colonne par grande ville, hauteur proportionnelle à sa population.
import{VILLES,PALMARES,TERRE}from'./donnees.js';
import{NOMS,couleur,nb,calme,doux,anime,toile,bulle}from'./outils.js';
export function globe(el,{annee=2025}={}){el.classList.add('fig','globe');
const AN=Object.keys(PALMARES).map(Number);
el.innerHTML=`<canvas role="img" aria-label="Globe portant une colonne par grande ville. Le classement est donné à côté."></canvas><div><div class="an"></div><ol></ol></div><div class="cmd"><button class="go">Lecture</button><div class="piste"><input type="range" min="0" max="${AN.length-1}" step="1" aria-label="Date"></div><button class="mx" aria-pressed="false">Centrer sur Mexico</button></div>`;
const c=el.querySelector('canvas'),an=el.querySelector('.an'),ol=el.querySelector('ol'),rg=el.querySelector('input'),go=el.querySelector('.go'),mx=el.querySelector('.mx'),bu=bulle(el),R=Math.PI/180;
const vec=(lo,la)=>[Math.cos(la*R)*Math.sin(lo*R),Math.sin(la*R),Math.cos(la*R)*Math.cos(lo*R)];
const T=[];for(let i=0;i<TERRE.length;i+=2)T.push(vec(TERRE[i],TERRE[i+1]));
const N=Object.keys(VILLES),V=N.map(n=>vec(VILLES[n][1],VILLES[n][0]));
const h=N.map(()=>0);let i0=AN.indexOf(annee),lo=0,la=-8,x,W,H,Q,stop=()=>{},lect=0,fixe=false,vis=[];
const pops=i=>{const m=Object.fromEntries(PALMARES[AN[i]].map(a=>[a[0],a[1]]));return N.map(n=>m[n]||0)};
// longitude du centre de gravité des grandes villes à chaque date
const centre=i=>{let X=0,Z=0;pops(i).forEach((p,j)=>{X+=p*V[j][0];Z+=p*V[j][2]});return[Math.atan2(X,Z)/R,-8]};
function trace(){x.clearRect(0,0,W,H);const cx=W/2,cy=H*.6,cl=Math.cos(lo*R),sl=Math.sin(lo*R),ca=Math.cos(la*R),sa=Math.sin(la*R);const rot=([a,b,d])=>{const X=a*cl-d*sl,Z=a*sl+d*cl;return[X,b*ca-Z*sa,b*sa+Z*ca]};
 let g=x.createRadialGradient(cx,cy,Q*.9,cx,cy,Q*1.12);g.addColorStop(0,'#3d7f8a66');g.addColorStop(1,'#3d7f8a00');x.fillStyle=g;x.fillRect(0,0,W,H);
 g=x.createRadialGradient(cx-Q*.35,cy-Q*.4,Q*.1,cx,cy,Q);g.addColorStop(0,'#1d3a42');g.addColorStop(1,'#0f2127');
 const B=V.map((q,j)=>{const p=rot(q),e=1+h[j]/52*.9;return{j,p,X:cx+p[0]*Q,Y:cy-p[1]*Q,x2:cx+p[0]*Q*e,y2:cy-p[1]*Q*e}}).filter(b=>h[b.j]>.05);
 const col=b=>{const n=N[b.j],m=n=='Mexico',co=couleur(m?'vif':VILLES[n][2]),l=Math.max(4,Q*.034)*(m?1.25:1);const G=x.createLinearGradient(b.X,b.Y,b.x2,b.y2+.01);G.addColorStop(0,co+'55');G.addColorStop(1,co);x.strokeStyle=G;x.lineWidth=l;x.lineCap='butt';x.beginPath();x.moveTo(b.X,b.Y);x.lineTo(b.x2,b.y2);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(b.x2,b.y2,l*.36,0,7);x.fill()};
 B.sort((a,b)=>a.p[2]-b.p[2]);for(const b of B)if(b.p[2]<0)col(b);
 x.fillStyle=g;x.beginPath();x.arc(cx,cy,Q,0,7);x.fill();
 const r=Math.max(1.1,Q*.0082);for(let k=0;k<3;k++){x.fillStyle=['#3f666c','#5d8a8d','#86b0ae'][k];x.beginPath();for(const q of T){const p=rot(q);if(p[2]<=0.02||Math.min(2,Math.floor(p[2]*3))!=k)continue;const X=cx+p[0]*Q,Y=cy-p[1]*Q;x.moveTo(X+r,Y);x.arc(X,Y,r*(.55+.45*p[2]),0,7)}x.fill()}
 vis=B.filter(b=>b.p[2]>=0);for(const b of vis)col(b);
 const pris=[],lab=[...vis].filter(b=>b.p[2]>.05).sort((a,b)=>(N[b.j]=='Mexico')-(N[a.j]=='Mexico')||h[b.j]-h[a.j]);x.lineJoin='round';const fs=W<500?13:15;
 for(const b of lab){const n=N[b.j],m=n=='Mexico';x.font=`${m?700:600} ${m?fs+2:fs}px Figtree,sans-serif`;const w=x.measureText(n).width;for(const[a,X,Y]of[['left',b.x2+9,b.y2+4],['right',b.x2-9,b.y2+4],['center',b.x2,b.y2-10],['left',b.x2+8,b.y2-10],['right',b.x2-8,b.y2-10]]){const q=a=='left'?X:a=='right'?X-w:X-w/2,z=[q-3,Y-fs,q+w+3,Y+5];if(q<2||q+w>W-2||z[1]<0||vis.some(o=>o!=b&&o.x2>z[0]-3&&o.x2<z[2]+3&&o.y2>z[1]-2&&o.y2<z[3]+2)||pris.some(o=>o[0]<z[2]&&o[2]>z[0]&&o[1]<z[3]&&o[3]>z[1]))continue;pris.push(z);x.textAlign=a;x.lineWidth=4;x.strokeStyle='#0d191dcc';x.strokeText(n,X,Y);x.fillStyle=m?couleur('vif'):'#f3f6f1';x.fillText(n,X,Y);break}}}
function liste(){const P=PALMARES[AN[i0]];an.textContent=AN[i0];const l=P.slice(0,10).map((a,i)=>[i+1,...a]);const k=P.findIndex(a=>a[0]=='Mexico');if(k>9)l.push([P[k][2]||(P[k].length==3?'–':k+1),...P[k]]);
 ol.innerHTML=l.map(([r,n,p])=>`<li class="${n=='Mexico'?'mx':''}"><span>${r}</span><span>${n}</span><i style="width:${Math.max(1,p/52.2*100)}%;background:var(--${n=='Mexico'?'vif':VILLES[n][2]})"></i><span>${nb(p,1)}</span></li>`).join('');rg.value=i0;rg.setAttribute('aria-valuetext',AN[i0]);el.style.setProperty('--n',l.length)}
function va(i,ms=1300,fin){stop();i0=i;liste();const a=[...h],b=pops(i),[L,M]=fixe?[-99,-14]:centre(i),l0=lo,a0=la;const d=((L-l0+540)%360)-180;const pas=f=>{const e=doux(f);b.forEach((p,j)=>h[j]=a[j]+(p-a[j])*e);lo=l0+d*e;la=a0+(M-a0)*e;trace()};if(calme()||!ms){pas(1);fin?.()}else stop=anime(ms,pas,fin)}
function arret(){lect=0;stop();go.textContent='Lecture'}
go.onclick=()=>{if(lect){const i=i0;arret();va(i,300);return}lect=1;go.textContent='Pause';const s=i=>{if(!lect)return;va(i,1250,()=>{if(!lect)return;if(i<AN.length-1)setTimeout(()=>s(i+1),450);else arret()})};s(i0==AN.length-1?0:i0+1)};
rg.oninput=()=>{lect=0;go.textContent='Lecture';va(+rg.value,700)};
mx.onclick=()=>{arret();fixe=!fixe;mx.setAttribute('aria-pressed',fixe);va(i0,900)};
let g0=null;c.onpointerdown=e=>{arret();h.splice(0,h.length,...pops(i0));g0=[e.clientX,e.clientY,lo,la];c.setPointerCapture(e.pointerId)};c.onpointerup=c.onpointercancel=()=>g0=null;
c.onpointermove=e=>{const r=c.getBoundingClientRect();if(g0){lo=g0[2]-(e.clientX-g0[0])*.35;la=Math.max(-60,Math.min(75,g0[3]+(e.clientY-g0[1])*.3));bu.cache();return trace()}const X=e.clientX-r.left,Y=e.clientY-r.top;let m=null,dm=13;for(const b of vis){const ux=b.x2-b.X,uy=b.y2-b.Y,f=Math.max(0,Math.min(1,((X-b.X)*ux+(Y-b.Y)*uy)/(ux*ux+uy*uy||1))),d=Math.hypot(X-b.X-f*ux,Y-b.Y-f*uy);if(d<dm){dm=d;m=b}}if(m){const n=N[m.j];bu.montre(`<b>${n}</b>, ${NOMS[VILLES[n][2]]}<br>${nb(h[m.j],1)} millions d’habitants en ${AN[i0]}`,X+c.offsetLeft,Y+c.offsetTop)}else bu.cache()};c.onpointerleave=()=>bu.cache();
let w0=0;const ro=new ResizeObserver(()=>{if(c.clientWidth==w0)return;w0=W=c.clientWidth;H=Math.min(W*.92,680);Q=Math.min(W*.33,H*.355);x=toile(c,H);trace()});ro.observe(c);
W=c.clientWidth;H=Math.min(W*.92,680);Q=Math.min(W*.33,H*.355);w0=W;x=toile(c,H);[lo,la]=centre(i0);va(i0,0);document.fonts?.ready.then(trace);
return{annee(a){va(AN.indexOf(a),0)}}}
