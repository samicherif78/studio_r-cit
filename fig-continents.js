// Figure 1. Un point = un million d’habitants. Au centre de chaque disque, les citadins ; autour, les ruraux.
import{ANNEES,REGIONS,MONDE}from'./donnees.js';
import{NOMS,couleur,nb,pop,calme,val,doux,anime,toile,bulle}from'./outils.js';
export function continents(el,{auto=true,annee=2025}={}){
el.classList.add('fig');
el.innerHTML=`<div class="tete"><div class="an"></div><p></p></div><canvas role="img" aria-label="Disques de points, un par continent. Un point vaut un million d’habitants, les citadins sont allumés au centre. Les valeurs figurent dans le tableau en fin de page."></canvas><div class="leg" hidden></div>
<div class="cmd"><button class="go">Lecture</button><div class="piste"><input type="range" min="1920" max="2050" step="1" aria-label="Année"></div><button data-m="0" aria-pressed="true">Par continent</button><button data-m="1" aria-pressed="false">Monde entier</button></div>`;
const c=el.querySelector('canvas'),an=el.querySelector('.an'),tx=el.querySelector('p'),rg=el.querySelector('input'),go=el.querySelector('.go'),bu=bulle(el),K=['AS','AF','EU','LA','NA','OC'];
const lg=el.querySelector('.leg');lg.innerHTML=K.map(k=>`<span><i style="background:var(--${k})"></i>${NOMS[k]}</span>`).join('')+'<span>Du centre vers le bord : les citadins, dans l’ordre de leur arrivée en ville</span>';
const OR=Math.PI*(3-Math.sqrt(5));
// chaque citadin garde son identité : continent, rang local, date d’arrivée en ville
const P=[];for(const k of K){const S=REGIONS[k].u,m=Math.ceil(S.at(-1));for(let i=0;i<m;i++){let a=1920;if(i>=S[0]){let j=1;while(j<S.length-1&&S[j]<=i)j++;a=ANNEES[j-1]+(ANNEES[j]-ANNEES[j-1])*Math.max(0,Math.min(1,(i-S[j-1])/((S[j]-S[j-1])||1)))}P.push({k,i,a,h:Math.abs(Math.sin(i*12.9898+k.charCodeAt(0)*78.233)*43758.5)%1})}}
P.sort((a,b)=>a.a-b.a||a.h-b.h);P.forEach((p,g)=>p.g=g);
let t=auto&&!calme()?1920:annee,m=0,mm=0,x,W,H,L,s,sW,stop=()=>{},st2=()=>{},sp={};
function place(){W=c.clientWidth;const l=W>620;
 if(l){s=Math.min(W/322,4);H=s*170+20;const o=(W-s*318)/2;L={NA:[o+s*30,s*36],LA:[o+s*30,s*112],EU:[o+s*113,s*37],AF:[o+s*113,s*121],AS:[o+s*239,s*88],OC:[o+s*166,s*160]}}
 else{s=W/152;H=s*322;L={AS:[W/2,s*90],AF:[s*51,s*246],EU:[s*124,s*194],LA:[s*124,s*265],NA:[s*24,s*173],OC:[s*88,s*311]}}
 sW=Math.min(W/2-6,H/2-14)/98.6;x=toile(c,H);
 for(const k of[...K,'rural']){const q=document.createElement('canvas');q.width=q.height=32;const g=q.getContext('2d'),co=couleur(k);if(k!='rural'){const d=g.createRadialGradient(16,16,3,16,16,16);d.addColorStop(0,co+'88');d.addColorStop(1,co+'00');g.fillStyle=d;g.fillRect(0,0,32,32)}g.fillStyle=co;g.beginPath();g.arc(16,16,7,0,7);g.fill();if(k!='rural'){g.fillStyle='#ffffff99';g.beginPath();g.arc(16,16,3,0,7);g.fill()}sp[k]=q}
 trace()}
const pos=(ox,oy,e,i)=>{const r=e*Math.sqrt(i+.5),a=i*OR;return[ox+r*Math.cos(a),oy+r*Math.sin(a)]};
function trace(){x.clearRect(0,0,W,H);const U={},T={},cx=W/2,cy=H/2;let ru=0,uT=0;for(const k of K){U[k]=val(ANNEES,REGIONS[k].u,t);T[k]=val(ANNEES,REGIONS[k].t,t);uT+=U[k]}
 const e=s+(sW-s)*mm,dR=e*1.5,dU=e*3.9;
 let g=Math.round(uT);for(const k of K){const n=Math.round(T[k]-U[k]),u=Math.round(U[k]);for(let i=0;i<n;i++,g++){const a=pos(...L[k],s,u+i);let X=a[0],Y=a[1];if(mm){const b=pos(cx,cy,sW,g);X+=(b[0]-X)*mm;Y+=(b[1]-Y)*mm}x.drawImage(sp.rural,X-dR,Y-dR,dR*2,dR*2)}}
 let n=0;for(const p of P){if(p.a>t||p.i>=U[p.k])continue;const a=pos(...L[p.k],s,p.i);let X=a[0],Y=a[1];if(mm){const b=pos(cx,cy,sW,n);X+=(b[0]-X)*mm;Y+=(b[1]-Y)*mm}n++;const neuf=Math.max(0,1-(t-p.a)/4)*(p.a>1920),d=dU/2*(1+neuf*.4);x.globalAlpha=p.a>2025?.78:1;x.drawImage(sp[p.k],X-d,Y-d,d*2,d*2)}x.globalAlpha=1;
 // cerne de 1920
 x.lineWidth=1.5;x.strokeStyle='#f3f6f1';x.textAlign='center';
 const cerne=(X,Y,r)=>{x.beginPath();x.arc(X,Y,r,0,7);x.stroke()};
 x.globalAlpha=Math.max(0,1-mm*2);for(const k of K)if(k!='OC')cerne(...L[k],s*Math.sqrt(REGIONS[k].u[0]));
 const f=W>620;for(const k of K){const y=L[k][1]-s*Math.sqrt(T[k])-(f?24:20);x.lineJoin='round';const ec=(txt,yy,font,co)=>{x.font=font;const w=x.measureText(txt).width/2+3,lx=Math.max(w,Math.min(W-w,L[k][0]));x.strokeStyle=couleur('nuit');x.lineWidth=5;x.strokeText(txt,lx,yy);x.fillStyle=co;x.fillText(txt,lx,yy)};ec(NOMS[k],y,`700 ${f?17:14}px Figtree,sans-serif`,'#f3f6f1');ec(pop(U[k])+' · '+nb(100*U[k]/T[k])+' %',y+(f?18:15),`500 ${f?14:13}px Figtree,sans-serif`,'#b4c4c4')}
 x.globalAlpha=Math.max(0,mm*2-1);if(mm>.5){x.strokeStyle='#f3f6f1';x.lineWidth=2;const r=sW*Math.sqrt(360);cerne(cx,cy,r);x.font='700 14px Figtree,sans-serif';x.lineWidth=5;x.strokeStyle=couleur('nuit');x.strokeText('1920',cx,cy-r-7);x.fillStyle='#f3f6f1';x.fillText('1920',cx,cy-r-7)}x.globalAlpha=1;
 const u=val(ANNEES,MONDE.u,t),to=val(ANNEES,MONDE.t,t);an.textContent=Math.round(t);tx.innerHTML=`<b>${pop(u)}</b> de citadins sur <b>${pop(to)}</b> d’habitants, soit <b>${nb(100*u/to)} %</b>${t>2025.5?' (projection)':''}. Un point vaut un million d’habitants. Points allumés : citadins. Points éteints : ruraux. Cercle blanc : les citadins de 1920.${t>2025.5?' Couronne plus sombre : citadins à venir après 2025.':''}`;rg.value=Math.round(t);lg.hidden=mm<.5}
function joue(de,a){stop();go.textContent='Pause';stop=anime(Math.max(600,(a-de)*85),f=>{t=de+(a-de)*f;trace()},()=>{go.textContent='Lecture';stop=()=>{}})}
go.onclick=()=>{if(go.textContent=='Pause'){stop();go.textContent='Lecture'}else joue(t>=2050?1920:t,2050)};
rg.oninput=()=>{stop();go.textContent='Lecture';t=+rg.value;trace()};
el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{m=+b.dataset.m;el.querySelectorAll('[data-m]').forEach(q=>q.setAttribute('aria-pressed',q==b));st2();const d=mm;bu.cache();if(calme()){mm=m;trace()}else st2=anime(1500,f=>{mm=d+(m-d)*doux(f);trace()})});
c.onpointermove=ev=>{if(mm>.1)return bu.cache();const r=c.getBoundingClientRect(),X=ev.clientX-r.left,Y=ev.clientY-r.top;for(const k of K){const T=val(ANNEES,REGIONS[k].t,t),U=val(ANNEES,REGIONS[k].u,t);if(Math.hypot(X-L[k][0],Y-L[k][1])<Math.max(16,s*Math.sqrt(T))){const u0=REGIONS[k].u[0];return bu.montre(`<b>${NOMS[k]}, ${Math.round(t)}</b><br>Citadins : ${pop(U)}<br>Ruraux : ${pop(T-U)}<br>${t>1921?'Citadins multipliés par '+nb(U/u0,U/u0<10?1:0)+' depuis 1920':''}`,X,Y+c.offsetTop)}}bu.cache()};c.onpointerleave=()=>bu.cache();
let w0=0;const ro=new ResizeObserver(()=>{if(c.clientWidth!=w0){w0=c.clientWidth;place()}});ro.observe(c);document.fonts?.ready.then(()=>x&&trace());
if(auto&&!calme())setTimeout(()=>{if(t==1920&&go.textContent=='Lecture')joue(1920,annee)},900);
return{annee(v){stop();t=v;trace()},mode(v){mm=m=v;trace()}}}
