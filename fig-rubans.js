// Figure 4. Classement des 12 plus grandes villes ; épaisseur du ruban proportionnelle à la population ; Mexico suivie en continu.
import{VILLES,PALMARES}from'./donnees.js';
import{NOMS,nb,bulle}from'./outils.js';
export function rubans(el){el.classList.add('fig');el.innerHTML='<div class="defile" tabindex="0" role="region" aria-label="Classement des villes, défilement horizontal"><svg role="img" aria-label="Rubans du classement des douze plus grandes villes du monde de 1900 à 2050"></svg></div>';
const v=el.querySelector('svg'),bu=bulle(el),A=[1900,1920,1940,1960,1975,2000,2025,2050],S=52,h=44,e=p=>Math.max(2,p*.86);let w0=0;
function trace(){const W=v.clientWidth,H=h+S*12+100,g=12,d=142,X=i=>g+(W-g-d)*i/7,Y=r=>h+S*(r+.5),yM=h+S*12+54;v.setAttribute('viewBox',`0 0 ${W} ${H}`);v.style.height=H+'px';
 const P={};A.forEach((a,i)=>PALMARES[a].forEach((q,r)=>{if(r<12||q[0]=='Mexico')(P[q[0]]??=[])[i]={r,p:q[1],rang:q[2]??(q.length==3?null:r+1),y:r<12?Y(r):yM}}));
 const nom=Object.keys(P).sort((a,b)=>(a=='Mexico')-(b=='Mexico'));let o='<defs>'+Object.keys(NOMS).map(k=>`<linearGradient id="e${k}"><stop offset="0" stop-color="var(--${k})" stop-opacity="0"/><stop offset="1" stop-color="var(--${k})"/></linearGradient><linearGradient id="s${k}"><stop offset="0" stop-color="var(--${k})"/><stop offset="1" stop-color="var(--${k})" stop-opacity="0"/></linearGradient>`).join('')+'</defs>',tx='';
 A.forEach((a,i)=>o+=`<line x1="${X(i)+4}" x2="${X(i)+4}" y1="${h-6}" y2="${H-20}" stroke="var(--trait)"/><text x="${X(i)}" y="24" font-size="22" font-weight="700">${a}</text>`);
 o+=`<line x1="0" x2="${W}" y1="${h+S*12+10}" y2="${h+S*12+10}" stroke="var(--trait)" stroke-dasharray="3 5"/><text x="${g}" y="${H-4}" font-size="13" style="fill:var(--doux)">Sous le pointillé : Mexico quand elle est hors des douze premières</text>`;
 for(const n of nom){const k=VILLES[n][2],m=n=='Mexico',q=P[n],co=m?'var(--vif)':`var(--${k})`;let s=`<g data-n="${n}" opacity="${m?1:.8}">`;
  A.forEach((a,i)=>{const b=q[i],c=q[i+1];if(!b)return;const x1=X(i)+8,E=e(b.p)/2;
   if(c){const x2=X(i+1),F=e(c.p)/2,mi=(x1+x2)/2;s+=`<path d="M${x1} ${b.y-E}C${mi} ${b.y-E} ${mi} ${c.y-F} ${x2} ${c.y-F}V${c.y+F}C${mi} ${c.y+F} ${mi} ${b.y+E} ${x1} ${b.y+E}Z" fill="${co}" fill-opacity="${m?.8:.5}"/>`}
   else if(i<7)s+=`<path d="M${x1} ${b.y-E}h46v${2*E}h-46Z" fill="url(#s${k})" opacity=".5"/>`;
   if(i&&!q[i-1])s+=`<path d="M${X(i)-34} ${b.y-E}h34v${2*E}h-34Z" fill="url(#e${k})" opacity=".5"/>`;
   s+=`<rect x="${X(i)}" y="${b.y-E}" width="8" height="${2*E}" rx="${Math.min(3,E)}" fill="${co}"/>`;
   tx+=`<text data-n="${n}" x="${X(i)+14}" y="${m?b.y-E-6:b.y+5-(E<7?9:0)}" font-size="${m?15:14}" font-weight="${m?700:600}" stroke="#0d191d" stroke-width="4" stroke-opacity=".8" paint-order="stroke" stroke-linejoin="round" ${m?'style="fill:var(--vif)"':''}>${n} <tspan font-weight="500">${nb(b.p,1)}</tspan>${m&&b.rang?`<tspan font-weight="500"> · ${b.rang}ᵉ</tspan>`:''}</text>`});o+=s+'</g>'}
 v.innerHTML=o+tx;
 v.onpointermove=ev=>{const n=ev.target.closest?.('[data-n]')?.dataset.n;v.querySelectorAll('g[data-n]').forEach(q=>q.setAttribute('opacity',n?(q.dataset.n==n?1:.15):q.dataset.n=='Mexico'?1:.8));if(!n)return bu.cache();const r=el.getBoundingClientRect();bu.montre(`<b>${n}</b>, ${NOMS[VILLES[n][2]]}<div class="rg">${A.map((a,i)=>P[n][i]?`<span>${a}${P[n][i].rang?', '+P[n][i].rang+(P[n][i].rang==1?'ʳᵉ':'ᵉ'):''}</span><span>${nb(P[n][i].p,1)} M</span>`:'').join('')}</div>`,ev.clientX-r.left,ev.clientY-r.top)};v.onpointerleave=()=>{bu.cache();v.querySelectorAll('g[data-n]').forEach(q=>q.setAttribute('opacity',q.dataset.n=='Mexico'?1:.8))}}
const ro=new ResizeObserver(()=>{if(v.clientWidth!=w0){w0=v.clientWidth;trace()}});ro.observe(v)}
