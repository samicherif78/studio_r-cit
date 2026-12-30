// Figure 1. Citadins par continent, avec un lecteur : l'aire se remplit jusqu'à l'année affichée.
import{ANNEES as A,REGIONS,MONDE}from'./donnees.js';
import{NOMS,nb,val,calme,plein}from'./outils.js?v=7';
const K=['OC','EU','NA','LA','AF','AS'],D=1920,F=2050; // de haut en bas
const gros=x=>x>=1000?nb(x/1000,2)+' milliards':nb(x)+' millions';
export function courbe(el){el.classList.add('fig','courbe');
el.innerHTML=`<div class="tete"><div class="an"></div><p></p></div><div class="corps"><div class="cadre"><svg role="img" aria-label="Nombre de citadins par continent, de 1920 à 2050, sous la courbe de la population mondiale. Les valeurs sont dans le tableau en bas de page."></svg></div><ul></ul></div>
<div class="cmd"><button class="go">Lecture</button><div class="piste"><input type="range" min="${D}" max="${F}" step="1" aria-label="Année"></div><button data-an="2025">2025</button><button class="pe">Plein écran</button></div>`;
const q=s=>el.querySelector(s),v=q('svg'),an=q('.an'),tx=q('.tete p'),ul=q('ul'),rg=q('input'),go=q('.go');let t=2025,vu=false,id=0,X,Y,W0=0,H0=0;
plein(q('.pe'),el);
ul.innerHTML=K.map(k=>`<li><i style="background:var(--${k})"></i><span>${NOMS[k]}</span><b data-k="${k}"></b></li>`).join('')+'<li class="tot"><i></i><span>Tous les habitants</span><b data-k="T"></b></li>';
function trace(){const W=v.clientWidth,H=v.clientHeight,et=W<560,g=et?30:44,d=10,h=30,b=30,fs=et?13:15;X=a=>g+(W-g-d)*(a-D)/(F-D);Y=p=>H-b-(H-b-h)*p/10000;v.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const pt=f=>A.map((a,i)=>X(a).toFixed(1)+','+Y(f(i)).toFixed(1));let base=A.map(()=>0),o=`<defs><clipPath id="cv"><rect x="0" y="0" height="${H}" width="0"/></clipPath></defs>`,aires='';
 for(const p of[2000,4000,6000,8000,10000])o+=`<line x1="${g}" x2="${W-d}" y1="${Y(p)}" y2="${Y(p)}" stroke="var(--trait)"/><text x="${g-8}" y="${Y(p)+5}" text-anchor="end" font-size="${fs}" style="fill:var(--doux)">${p/1000}</text>`;
 o+=`<text x="${g}" y="15" font-size="${fs}" style="fill:var(--doux)">Milliards d’habitants</text>`;
 for(const k of[...K].reverse()){const top=base.map((s,i)=>s+REGIONS[k].u[i]);aires+=`<path d="M${pt(i=>top[i]).join('L')}L${pt(i=>base[i]).reverse().join('L')}Z" fill="var(--${k})" stroke="var(--nuit)" stroke-width="${k=='OC'?0:1.5}"/>`;base=top}
 aires+=`<path d="M${pt(i=>MONDE.t[i]).join('L')}" fill="none" stroke="var(--ink)" stroke-width="3"/>`;
 o+=`<g opacity=".13">${aires}</g><g clip-path="url(#cv)">${aires}<rect x="${X(2025)}" y="${h}" width="${X(F)-X(2025)}" height="${Y(0)-h}" fill="#0d191d" opacity=".34"/></g>`;
 o+=`<line x1="${X(2025)}" x2="${X(2025)}" y1="${h}" y2="${Y(0)}" stroke="var(--ink)" stroke-dasharray="3 5"/><text x="${X(2025)+7}" y="${h+12}" font-size="${fs}">${et?'':'Prévisions'}</text>`;
 for(const a of et?[1920,1950,1980,2025]:[1920,1940,1960,1980,2000,2025,2050])o+=`<text x="${X(a)}" y="${H-8}" text-anchor="${a==D?'start':a==F?'end':'middle'}" font-size="${fs}" style="fill:var(--doux)">${a}</text>`;
 const u7=val(A,MONDE.u,2007);o+=`<g class="j7" style="cursor:pointer"><path d="M${X(2007)} ${Y(u7)}V${Y(8100)}" stroke="var(--ink)"/><circle cx="${X(2007)}" cy="${Y(u7)}" r="6" fill="var(--ink)" stroke="var(--nuit)" stroke-width="2"/><text x="${X(2007)}" y="${Y(8100)-26}" text-anchor="end" font-size="${fs+3}" font-weight="700">2007 : que se passe-t-il ?</text><text x="${X(2007)}" y="${Y(8100)-8}" text-anchor="end" font-size="${fs}">${!vu?'Cliquez ici pour la réponse':et?'majorité en ville':'plus de la moitié des habitants vivent en ville'}</text></g><line class="cu" y1="${h}" y2="${Y(0)}" stroke="var(--vif)" stroke-width="3"/>`;
 v.innerHTML=o;pose()}
function pose(){const a=Math.round(t),u=val(A,MONDE.u,t),T=val(A,MONDE.t,t);an.textContent=a;tx.innerHTML=`${a>2025?'Prévision : ':''}<b>${gros(u)}</b> de citadins<br><b>${nb(10*u/T,0)} habitants sur 10</b> ${a>2025?'vivraient':'vivent'} en ville (${nb(100*u/T)} %)`;
 for(const e of ul.querySelectorAll('b')){const k=e.dataset.k;e.textContent=gros(k=='T'?T:val(A,REGIONS[k].u,t))}
 rg.value=a;if(!X)return;v.querySelector('#cv rect').setAttribute('width',X(t));const c=v.querySelector('.cu');c.setAttribute('x1',X(t));c.setAttribute('x2',X(t));v.querySelector('.j7').style.visibility=t>=2007?'visible':'hidden'}
const arret=()=>{cancelAnimationFrame(id);id=0;go.textContent='Lecture'};
go.onclick=()=>{if(id)return arret();if(t>=F)t=D;let p=0;go.textContent='Pause';const pas=n=>{if(!el.offsetParent&&!document.fullscreenElement)return arret();if(p)t=Math.min(F,t+(n-p)/1000*(calme()?20:7));p=n;pose();if(t<F)id=requestAnimationFrame(pas);else arret()};id=requestAnimationFrame(pas)};
q('[data-an]').onclick=()=>{arret();t=2025;pose()};
rg.oninput=()=>{arret();t=+rg.value;pose()};
const vers=e=>{const r=v.getBoundingClientRect();arret();t=Math.max(D,Math.min(F,D+(F-D)*(e.clientX-r.left-X(D))/(X(F)-X(D))));pose()};
v.onpointerdown=e=>{if(e.target.closest('.j7')&&!vu){vu=true;return trace()}if(e.pointerType=='mouse')v.setPointerCapture(e.pointerId);vers(e)};v.onpointermove=e=>{if(e.buttons&&e.pointerType=='mouse')vers(e)};
new ResizeObserver(()=>{if(v.clientWidth&&(v.clientWidth!=W0||v.clientHeight!=H0)){W0=v.clientWidth;H0=v.clientHeight;trace()}}).observe(v);pose()}
