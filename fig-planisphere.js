// Figure 3. Planisphère des grandes villes, avec lecteur. En relief si l'ordinateur le permet, sinon avec des cercles.
import{VILLES,PALMARES}from'./donnees.js';
import{NOMS,couleur,nb,calme,doux,anime,bulle,plein}from'./outils.js?v=7';
export function planisphere(el){el.classList.add('fig','plani');
const AN=Object.keys(PALMARES).map(Number),N=Object.keys(VILLES);
el.innerHTML=`<div class="corps"><div class="cadre"><canvas role="img" aria-label="Planisphère des plus grandes villes. Le classement est donné à côté."></canvas></div><div class="cote"><div class="an"></div><ol></ol></div></div>
<div class="leg">${['EU','NA','LA','AF','AS'].map(k=>`<span><i style="background:var(--${k})"></i>${NOMS[k]}</span>`).join('')}</div>
<div class="cmd"><button class="go">Lecture</button><div class="piste"><input type="range" min="0" max="${AN.length-1}" step="1" aria-label="Date"></div><button class="pe">Plein écran</button></div>`;
const q=s=>el.querySelector(s),c=q('canvas'),cadre=q('.cadre'),an=q('.an'),ol=q('ol'),rg=q('input'),go=q('.go'),bu=bulle(cadre);plein(q('.pe'),el);
let i0=AN.indexOf(2025),h=N.map(()=>0),stop=()=>{},lect=0,mi=0,D=null,W=0,H=0;const trace=()=>D?.trace(h);
const pops=i=>{const m=Object.fromEntries(PALMARES[AN[i]].map(a=>[a[0],a[1]]));return N.map(n=>m[n]||0)};
const rang=n=>{const P=PALMARES[AN[i0]],k=P.findIndex(a=>a[0]==n);return k<0?null:P[k].length==3?P[k][2]:k+1};
function liste(){const P=PALMARES[AN[i0]];an.innerHTML=AN[i0]+(AN[i0]>2025?'<small>prévision</small>':'');const l=P.slice(0,10).map((a,i)=>[i+1,a[0],a[1]]),k=P.findIndex(a=>a[0]=='Mexico');if(k>9)l.push([rang('Mexico')??'–','Mexico',P[k][1]]);
 ol.innerHTML=l.map(([r,n,p])=>`<li class="${n=='Mexico'?'mx':''}"><span>${r}</span><span>${n}</span><i style="width:${Math.max(1,p/52.2*100)}%;background:var(--${VILLES[n][2]})"></i><span>${nb(p,1)}</span></li>`).join('');rg.value=i0;rg.setAttribute('aria-valuetext',AN[i0])}
function va(i,ms,fin){stop();i0=i;liste();bu.cache();const a=[...h],b=pops(i),pas=f=>{const e=doux(f);b.forEach((p,j)=>h[j]=a[j]+(p-a[j])*e);trace()};if(calme()||!ms){pas(1);if(fin)mi=setTimeout(fin,ms)}else stop=anime(ms,pas,fin)}
function arret(){lect=0;clearTimeout(mi);go.textContent='Lecture'}
go.onclick=()=>{if(lect)return arret();lect=1;go.textContent='Pause';const suite=i=>{if(!lect)return;if(!el.offsetParent&&!document.fullscreenElement)return arret();va(i,1100,()=>{if(!lect)return;if(i<AN.length-1)mi=setTimeout(()=>suite(i+1),900);else arret()})};suite(i0==AN.length-1?0:i0+1)};
rg.oninput=()=>{arret();va(+rg.value,600)};
c.onpointermove=e=>{const r=c.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top,b=D?.sous(X,Y);if(!b||D.glisse)return bu.cache();const k=rang(b.n);bu.montre(`<b>${b.n}</b>, ${NOMS[VILLES[b.n][2]]}<br>${nb(b.p,1)} millions d’habitants en ${AN[i0]}${k?`<br>${k==1?'1ʳᵉ':k+'ᵉ'} ville du monde`:''}`,X,Y)};c.onpointerleave=()=>bu.cache();
function taille(){const w=cadre.clientWidth,k=cadre.clientHeight;if(!D||!w||w==W&&k==H)return;W=w;H=k;const r=Math.min(2,devicePixelRatio||1);c.width=W*r;c.height=H*r;D.taille(W,H,r);trace()}
new ResizeObserver(taille).observe(cadre);va(i0,0);
(async()=>{try{D=(await import('./fig-relief.js')).relief(cadre)}catch(e){console.warn('relief indisponible',e);D=(await import('./fig-cercles.js')).cercles(cadre);const p=el.previousElementSibling;if(p?.className=='intro')p.textContent='Plus le cercle est grand, plus la ville est peuplée. Valeurs en millions d’habitants.'}el.classList.add(D.classe);taille();document.fonts?.ready.then(trace)})()}
