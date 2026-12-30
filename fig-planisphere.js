// Figure 2. Planisphère : un cercle par grande ville, de surface proportionnelle à sa population.
import{VILLES,PALMARES}from'./donnees.js';
import{HAUT,TERRES,POS}from'./planisphere.js';
import{NOMS,couleur,nb,calme,doux,anime,bulle,plein}from'./outils.js';
// places plus éloignées, reliées par un trait, pour les villes serrées d'Asie du Sud
const LOIN=[['center',0,6],['center',-1.5,8],['center',2,8],['center',0,-6],['center',-2,-8],['center',3,-8],['center',0,-10],['center',4,-10]];
export function planisphere(el){el.classList.add('fig','plani');
const AN=Object.keys(PALMARES).map(Number),N=Object.keys(VILLES);
el.innerHTML=`<div class="corps"><div class="cadre"><canvas role="img" aria-label="Planisphère des plus grandes villes. Le classement est donné à côté."></canvas></div><div class="cote"><div class="an"></div><ol></ol></div></div>
<div class="leg">${['EU','NA','LA','AF','AS'].map(k=>`<span><i style="background:var(--${k})"></i>${NOMS[k]}</span>`).join('')}</div>
<div class="cmd"><button class="go">Lecture</button><div class="piste"><input type="range" min="0" max="${AN.length-1}" step="1" aria-label="Date"></div><button class="pe">Plein écran</button></div>`;
const q=s=>el.querySelector(s),c=q('canvas'),cadre=q('.cadre'),an=q('.an'),ol=q('ol'),rg=q('input'),go=q('.go'),bu=bulle(cadre),terre=new Path2D(TERRES);plein(q('.pe'),el);
let i0=AN.indexOf(2025),h=N.map(()=>0),stop=()=>{},lect=0,mi=0,x,W=0,H=0,s=1,ox=0,oy=0,vis=[];
const pops=i=>{const m=Object.fromEntries(PALMARES[AN[i]].map(a=>[a[0],a[1]]));return N.map(n=>m[n]||0)};
const rang=n=>{const P=PALMARES[AN[i0]],k=P.findIndex(a=>a[0]==n);return k<0?null:P[k].length==3?P[k][2]:k+1};
function trace(){if(!x)return;x.clearRect(0,0,W,H);x.save();x.translate(ox,oy);x.scale(s,s);x.fillStyle='#38545b';x.fill(terre);x.restore();
 vis=N.map((n,j)=>({n,p:h[j],X:ox+POS[n][0]*s,Y:oy+POS[n][1]*s,r:Math.sqrt(h[j])*Math.max(2.7,4.3*s)})).filter(b=>b.p>.05).sort((a,b)=>b.r-a.r);
 for(const b of vis){const co=couleur(VILLES[b.n][2]);x.beginPath();x.arc(b.X,b.Y,b.r,0,7);x.fillStyle=co+'b0';x.fill();x.lineWidth=b.n=='Mexico'?3:1.5;x.strokeStyle=b.n=='Mexico'?couleur('vif'):'#fff';x.stroke()}
 const pris=[],et=W<560,fs=et?12:15,max=et?6:12;x.lineJoin='round';let k=0;
 for(const b of[...vis].sort((a,b)=>(b.n=='Mexico')-(a.n=='Mexico')||b.p-a.p)){if(k>=max)break;const m=b.n=='Mexico';x.font=`${m?700:600} ${fs}px Figtree,sans-serif`;const w=x.measureText(b.n).width;
  for(const[a,X,Y,trait]of[['left',b.X+b.r+5,b.Y+5],['right',b.X-b.r-5,b.Y+5],['center',b.X,b.Y-b.r-6],['center',b.X,b.Y+b.r+fs+1],['left',b.X+b.r*.75+5,b.Y-b.r*.75],['right',b.X-b.r*.75-5,b.Y-b.r*.75],['left',b.X+b.r*.75+5,b.Y+b.r*.75+fs],['right',b.X-b.r*.75-5,b.Y+b.r*.75+fs],...(VILLES[b.n][2]=='AS'?LOIN:[]).map(([a,u,w])=>[a,b.X+u*fs,b.Y+w*fs,1])]){const g=a=='left'?X:a=='right'?X-w:X-w/2,z=[g-2,Y-fs,g+w+2,Y+4];if(g<2||g+w>W-2||z[1]<0||z[3]>H||pris.some(o=>o[0]<z[2]&&o[2]>z[0]&&o[1]<z[3]&&o[3]>z[1])||vis.some(o=>{if(o==b)return false;const dx=o.X-Math.max(z[0],Math.min(z[2],o.X)),dy=o.Y-Math.max(z[1],Math.min(z[3],o.Y));return dx*dx+dy*dy<(o.r-1)**2}))continue;
   pris.push(z);k++;if(trait){x.beginPath();x.moveTo(b.X,b.Y);x.lineTo(X,Y>b.Y?Y-fs:Y+4);x.lineWidth=1.5;x.strokeStyle='#f3f6f1';x.stroke()}x.textAlign=a;x.lineWidth=4;x.strokeStyle='#0d191dd9';x.strokeText(b.n,X,Y);x.fillStyle=m?couleur('vif'):'#f3f6f1';x.fillText(b.n,X,Y);break}}}
function liste(){const P=PALMARES[AN[i0]];an.innerHTML=AN[i0]+(AN[i0]>2025?'<small>prévision</small>':'');const l=P.slice(0,10).map((a,i)=>[i+1,a[0],a[1]]),k=P.findIndex(a=>a[0]=='Mexico');if(k>9)l.push([rang('Mexico')??'–','Mexico',P[k][1]]);
 ol.innerHTML=l.map(([r,n,p])=>`<li class="${n=='Mexico'?'mx':''}"><span>${r}</span><span>${n}</span><i style="width:${Math.max(1,p/52.2*100)}%;background:var(--${VILLES[n][2]})"></i><span>${nb(p,1)}</span></li>`).join('');rg.value=i0;rg.setAttribute('aria-valuetext',AN[i0])}
function va(i,ms,fin){stop();i0=i;liste();bu.cache();const a=[...h],b=pops(i),pas=f=>{const e=doux(f);b.forEach((p,j)=>h[j]=a[j]+(p-a[j])*e);trace()};if(calme()||!ms){pas(1);if(fin)mi=setTimeout(fin,ms)}else stop=anime(ms,pas,fin)}
function arret(){lect=0;clearTimeout(mi);go.textContent='Lecture'}
go.onclick=()=>{if(lect)return arret();lect=1;go.textContent='Pause';const suite=i=>{if(!lect)return;if(!el.offsetParent&&!document.fullscreenElement)return arret();va(i,1100,()=>{if(!lect)return;if(i<AN.length-1)mi=setTimeout(()=>suite(i+1),900);else arret()})};suite(i0==AN.length-1?0:i0+1)};
rg.oninput=()=>{arret();va(+rg.value,600)};
c.onpointermove=c.onpointerdown=e=>{const r=c.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top,b=[...vis].reverse().find(b=>Math.hypot(X-b.X,Y-b.Y)<Math.max(b.r,9));if(!b)return bu.cache();const k=rang(b.n);bu.montre(`<b>${b.n}</b>, ${NOMS[VILLES[b.n][2]]}<br>${nb(b.p,1)} millions d’habitants en ${AN[i0]}${k?`<br>${k==1?'1ʳᵉ':k+'ᵉ'} ville du monde`:''}`,X,Y)};c.onpointerleave=()=>bu.cache();
function taille(){const w=cadre.clientWidth,k=cadre.clientHeight;if(!w||w==W&&k==H)return;W=w;H=k;const r=Math.min(2,devicePixelRatio||1);c.width=W*r;c.height=H*r;x=c.getContext('2d');x.setTransform(r,0,0,r,0,0);s=Math.min(W/1000,H/HAUT);ox=(W-1000*s)/2;oy=(H-HAUT*s)/2;trace()}
new ResizeObserver(taille).observe(cadre);taille();va(i0,0);document.fonts?.ready.then(trace)}
