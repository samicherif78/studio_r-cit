// Figure 4. Les dix plus grandes villes à six dates, reliées par des rubans. D'après le document « Flux urbains ».
import{VILLES,PALMARES}from'./donnees.js';
import{NOMS,nb,lecteur,ruban}from'./outils.js?v=7';import{carte}from'./questions.js?v=7';
const D=[1900,1950,1975,2000,2025,2050],O=['EU','NA','LA','AF','AS'],TOP=D.map(a=>PALMARES[a].slice(0,10).map(([n,p])=>({n,p,k:VILLES[n][2]})));
export function bascule(el){el.classList.add('fig','bascule');
el.innerHTML=`<div class="qdeux"><div class="qcarte">${carte(2)}</div><div class="qcarte">${carte(3)}</div></div><div class="modes"><button data-m="c" aria-pressed="true">Par continent</button><button data-m="v" aria-pressed="false">Par ville</button><p role="status"></p></div><div class="rail"><div class="cadre"><svg role="img" aria-label="Les dix plus grandes villes du monde à six dates, de 1900 à 2050. Les valeurs sont dans le tableau en bas de page."></svg></div></div>`;
const v=el.querySelector('svg'),st=el.querySelector('.modes p');let mode='c',choix='',t=5,W=0,H=0;
const phrase=()=>{if(!choix)return mode=='c'?'Sur les dix plus grandes villes, combien par continent ? Cliquez sur un continent.':'Chaque ruban suit une ville. Cliquez sur une ville pour la suivre.';
 if(mode=='c')return`${NOMS[choix]} : ${TOP.map((l,i)=>`${l.filter(x=>x.k==choix).length} en ${D[i]}`).join(', ')}.`;
 const l=TOP.map((l,i)=>[D[i],l.findIndex(x=>x.n==choix)]).filter(x=>x[1]>=0);return`${choix} : ${l.map(([a,r])=>`${r?r+1+'ᵉ':'1ʳᵉ'} en ${a}`).join(', ')}.`};
function trace(){const cw=Math.min(158,W*.128),dx=(W-cw)/5,haut=44,X=i=>i*dx,u=(H-haut-2)/10;let r='',b='';
 // cases de chaque colonne : [clé, continent, haut, bas, contenu]
 const col=TOP.map(l=>{if(mode=='v')return l.map((x,i)=>({id:x.n,k:x.k,y:haut+i*u,h:u-5,a:x.n,b:nb(x.p,1)+(u>47?' millions':'')}));let y=haut;return O.map(k=>{const n=l.filter(x=>x.k==k).length;if(!n)return;const c={id:k,k,y,h:n*u-5,n,a:NOMS[k]};y+=n*u;return c}).filter(Boolean)});
 col.forEach((c,i)=>{b+=`<g class="d" data-i="${i}"><text x="${X(i)+cw/2}" y="24" text-anchor="middle" font-size="25" font-weight="700">${D[i]}</text>${D[i]>2025?`<text x="${X(i)+cw/2}" y="38" text-anchor="middle" font-size="12.5" font-weight="600" style="fill:var(--vif)">prévision</text>`:''}`;
  for(const s of c){const pale=choix&&choix!=s.id;b+=`<g data-id="${s.id}" opacity="${pale?.18:1}"><rect x="${X(i)}" y="${s.y}" width="${cw}" height="${s.h}" rx="8" fill="var(--${s.k})"/>`;
   if(mode=='v')b+=u>47?`<text class="n" x="${X(i)+11}" y="${s.y+s.h/2-1}" font-size="15" font-weight="700">${s.a}</text><text class="n" x="${X(i)+11}" y="${s.y+s.h/2+15}" font-size="13">${s.b}</text>`:`<text class="n" x="${X(i)+9}" y="${s.y+s.h/2+5}" font-size="14" font-weight="700">${s.a}</text><text class="n" x="${X(i)+cw-8}" y="${s.y+s.h/2+5}" text-anchor="end" font-size="13">${s.b}</text>`;
   else b+=s.h>70?`<text class="n" x="${X(i)+cw/2}" y="${s.y+s.h/2+4}" text-anchor="middle" font-size="38" font-weight="700">${s.n}</text><text class="n" x="${X(i)+cw/2}" y="${s.y+s.h/2+25}" text-anchor="middle" font-size="15" font-weight="600">${s.a}</text>`:`<text class="n" x="${X(i)+10}" y="${s.y+s.h/2+7}" font-size="21" font-weight="700">${s.n}</text><text class="n" x="${X(i)+29}" y="${s.y+s.h/2+5}" font-size="${cw<140?13:14.5}" font-weight="600">${s.a}</text>`;b+='</g>'}b+='</g>';
  if(i<5)for(const s of c){const z=col[i+1].find(q=>q.id==s.id),op=choix?(choix==s.id?.85:.05):.42;
   if(z)r+=`<path data-id="${s.id}" d="${ruban(X(i)+cw-3,s.y+2,s.y+s.h-2,X(i+1)+3,z.y+2,z.y+z.h-2)}" fill="var(--${s.k})" opacity="${op}"/>`;
   else if(mode=='c'){const m=s.y+s.h/2;r+=`<path data-id="${s.id}" d="${ruban(X(i)+cw-3,s.y+2,s.y+s.h-2,X(i)+cw+(dx-cw)*.75,m-1,m+1)}" fill="var(--${s.k})" opacity="${op*.8}"/>`}}
  if(i&&mode=='c')for(const s of c)if(!col[i-1].some(q=>q.id==s.id)){const m=s.y+s.h/2;r+=`<path data-id="${s.id}" d="${ruban(X(i)-(dx-cw)*.75,m-1,m+1,X(i)+3,s.y+2,s.y+s.h-2)}" fill="var(--${s.k})" opacity="${(choix?(choix==s.id?.85:.05):.42)*.8}"/>`}});
 v.setAttribute('viewBox',`0 0 ${W} ${H}`);v.innerHTML=`<defs><clipPath id="cb"><rect x="0" y="0" height="${H}"/></clipPath></defs><g clip-path="url(#cb)">${r}</g>${b}`;st.textContent=phrase();
 v.querySelector('#cb rect').setAttribute('width',W);pose()}
function pose(){if(!W)return;const cw=Math.min(158,W*.128),dx=(W-cw)/5;v.querySelector('#cb rect')?.setAttribute('width',t>=5?W:cw+t*dx-cw*Math.min(1,Math.max(0,0)));for(const g of v.querySelectorAll('.d'))g.style.opacity=Math.max(.0,Math.min(1,(t-g.dataset.i)*8+1))}
el.addEventListener('click',e=>{const m=e.target.closest('[data-m]')?.dataset.m,d=e.target.closest('[data-id]')?.dataset.id;if(m){mode=m;choix='';for(const b of el.querySelectorAll('[data-m]'))b.setAttribute('aria-pressed',b.dataset.m==m);trace()}else if(d||v.contains(e.target)){choix=choix==d?'':d||'';trace()}});
const L=lecteur(el,{min:0,max:5,pas:.05,duree:11,nom:'Date',rendu:x=>{t=x;pose()},texte:x=>D[Math.floor(x+.01)]});
new ResizeObserver(()=>{if(v.clientWidth&&(v.clientWidth!=W||v.clientHeight!=H)){W=v.clientWidth;H=v.clientHeight;trace()}}).observe(v);L.montre()}
