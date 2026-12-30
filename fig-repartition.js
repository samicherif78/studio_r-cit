// Figure 2. Où vivent les habitants : monde, puis ville ou campagne, puis continents. D'après le document « Flux urbains ».
import{ANNEES as A,REGIONS,MONDE}from'./donnees.js';
import{NOMS,nb,val,lecteur,ruban}from'./outils.js?v=7';import{carte}from'./questions.js?v=7';
const K=['AS','AF','EU','LA','NA','OC'],MAX=9665;
const gros=(x,et)=>x>=1000?nb(x/1000,2)+(et?' Md':' milliards'):nb(x)+(et?' M':' millions');
// échelle fixe : la plus grande qui fasse tenir 2050, chaque continent gardant la place de son nom
const echelle=(h,slot)=>{let e=h/MAX;for(let i=0;i<30;i++){const s=K.reduce((s,k)=>s+Math.max(slot,REGIONS[k].t.at(-1)*e),0);if(s<=h)break;e*=.97}return e};
export function repartition(el){el.classList.add('fig','flux');
el.innerHTML=`<div class="tete"><div class="an"></div><p></p><div class="qcarte">${carte(1)}</div></div><div class="cadre"><svg role="img" aria-label="Répartition des habitants du monde entre villes et campagnes, puis par continent. Les valeurs sont dans le tableau en bas de page."></svg></div>`;
const q=s=>el.querySelector(s),v=q('svg'),an=q('.an'),tx=q('.tete>p');let W=0,H=0,choix='',t=2025;
function rendu(a){t=a;if(!W)return;const et=W<620,n=Math.round(t),R=Object.fromEntries(K.map(k=>{const T=val(A,REGIONS[k].t,t),u=val(A,REGIONS[k].u,t);return[k,{T,u,r:T-u}]}));
 const T=K.reduce((s,k)=>s+R[k].T,0),U=K.reduce((s,k)=>s+R[k].u,0);
 an.textContent=n;tx.innerHTML=choix?`<b>${NOMS[choix]}</b> : ${nb(R[choix].u/R[choix].T*100)} % des habitants ${n>2025?'vivraient':'vivent'} en ville.<br><b>${nb(R[choix].u/U*100)} citadins du monde sur 100</b> y ${n>2025?'habiteraient':'habitent'}.`:`${n>2025?'Prévision : ':''}<b>${nb(U/T*100)} habitants sur 100</b> ${n>2025?'vivraient':'vivent'} en ville.<br>${U>T/2?'Les citadins sont les plus nombreux.':'Les ruraux sont les plus nombreux.'}`;
 const haut=30,l=et?14:26,md=et?122:232,fs=et?13:16,X=[0,(W-md-l)*.46,W-md-l],slot=et?38:42,g=6,e=echelle(H-haut-g*5-4,slot),mil=h=>haut+(H-haut-h)/2;
 let o='<defs>',y,r='',n2='';const deg=(id,c1,c2)=>o+=`<linearGradient id="${id}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;deg('gu','var(--ink)','var(--vif)');deg('gr','var(--ink)','#6f8f95');for(const k of K){deg('g'+k,'var(--vif)',`var(--${k})`);deg('h'+k,'#6f8f95',`color-mix(in srgb,var(--${k}) 35%,#4d6a70)`)}o+='</defs>';
 const saut=44,y0=mil(T*e),yu=mil(T*e+saut),yr=yu+U*e+saut;
 const slots=K.map(k=>Math.max(slot,R[k].T*e));y=mil(slots.reduce((s,h)=>s+h,0)+g*5);const P={};K.forEach((k,i)=>{const h=R[k].T*e;P[k]={y:y+(slots[i]-h)/2,h,c:y+slots[i]/2};y+=slots[i]+g});
 const op=(k,b)=>choix&&choix!=k?.08:b;
 r+=`<path d="${ruban(X[0]+l,y0,y0+U*e,X[1],yu,yu+U*e)}" fill="url(#gu)" opacity="${choix?.2:.55}"/><path d="${ruban(X[0]+l,y0+U*e,y0+T*e,X[1],yr,yr+(T-U)*e)}" fill="url(#gr)" opacity="${choix?.15:.4}"/>`;
 let cu=yu,cr=yr;for(const k of K){const a=R[k].u*e,b=R[k].r*e,p=P[k];r+=`<g data-k="${k}"><path d="${ruban(X[1]+l,cu,cu+a,X[2],p.y,p.y+a)}" fill="url(#g${k})" opacity="${op(k,.75)}"/><path d="${ruban(X[1]+l,cr,cr+b,X[2],p.y+a,p.y+p.h)}" fill="url(#h${k})" opacity="${op(k,.5)}"/></g>`;cu+=a;cr+=b;
  n2+=`<g data-k="${k}" opacity="${choix&&choix!=k?.35:1}"><rect x="${X[2]}" y="${p.c-slot/2}" width="${md+l}" height="${slot}" fill="transparent"/><rect x="${X[2]}" y="${p.y}" width="${l}" height="${Math.max(2,p.h)}" rx="${Math.min(5,p.h/2)}" fill="var(--${k})"/><text x="${X[2]+l+10}" y="${p.c-3}" font-size="${fs}" font-weight="700">${NOMS[k]}</text><text x="${X[2]+l+10}" y="${p.c+fs}" font-size="${fs-1}" style="fill:var(--doux)">${gros(R[k].T,1)} · <tspan style="fill:var(--ink)" font-weight="600">${nb(R[k].u/R[k].T*100)} %${et?'':' en ville'}</tspan></text></g>`}
 const bloc=(x,y,h,c,nom,x2,anc)=>`<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="5" fill="${c}"/><text x="${x2}" y="${y-12}" text-anchor="${anc}" font-size="${fs}" font-weight="700">${nom}</text>`,cx=X[1]+l/2;
 v.setAttribute('viewBox',`0 0 ${W} ${H}`);
 v.innerHTML=o+r+bloc(0,y0,T*e,'var(--ink)',`Monde${et?'':' : '+gros(T)}`,0,'start')+bloc(X[1],yu,U*e,'var(--vif)',`En ville : ${gros(U,et)}`,cx,'middle')+bloc(X[1],yr,(T-U)*e,'#6f8f95',`À la campagne : ${gros(T-U,et)}`,cx,'middle')+n2}
v.onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k||'';choix=choix==k?'':k;rendu(t)};
const L=lecteur(el,{min:1920,max:2050,pas:1,duree:18,nom:'Année',rendu,repere:2025});
new ResizeObserver(()=>{if(v.clientWidth&&(v.clientWidth!=W||v.clientHeight!=H)){W=v.clientWidth;H=v.clientHeight;rendu(t)}}).observe(v);L.montre()}
