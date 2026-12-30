export const NOMS={AS:'Asie',AF:'Afrique',EU:'Europe',LA:'Amérique latine',NA:'Amérique du Nord',OC:'Océanie'};
export const couleur=k=>getComputedStyle(document.documentElement).getPropertyValue('--'+k).trim();
export const nb=(x,d=0)=>x.toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
export const pop=x=>x>=1000?nb(x/1000,2)+' Md':x<10?nb(x,1)+' M':nb(x)+' M';
export const calme=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
// valeur à une année quelconque, par interpolation linéaire entre deux dates connues
export function val(an,serie,t){let i=0;while(i<an.length-2&&an[i+1]<=t)i++;const f=Math.min(1,Math.max(0,(t-an[i])/(an[i+1]-an[i])));return serie[i]+(serie[i+1]-serie[i])*f}
export const doux=f=>f<.5?4*f**3:1-((2-2*f)**3)/2;
// anime(durée, pas(f), fin) ; renvoie une fonction d’arrêt
export function anime(ms,pas,fin){let id,t0;const b=t=>{t0??=t;const f=Math.min(1,(t-t0)/ms);pas(f);if(f<1)id=requestAnimationFrame(b);else fin?.()};id=requestAnimationFrame(b);return()=>cancelAnimationFrame(id)}
export function toile(c,h){const w=c.clientWidth,r=Math.min(2,devicePixelRatio||1);c.style.height=h+'px';c.width=w*r;c.height=h*r;const x=c.getContext('2d');x.setTransform(r,0,0,r,0,0);return x}
export function bulle(fig){const b=document.createElement('div');b.className='bulle';b.hidden=true;fig.append(b);return{montre(html,x,y){b.innerHTML=html;b.hidden=false;const W=fig.clientWidth;b.style.left=Math.max(0,Math.min(W-b.offsetWidth,x+14))+'px';b.style.top=Math.max(0,y-b.offsetHeight-12)+'px'},cache(){b.hidden=true}}}
// bouton plein écran ; masqué si le navigateur ne le permet pas (iPhone)
export function plein(b,fig){if(!fig.requestFullscreen){b.hidden=true;return}b.onclick=()=>document.fullscreenElement?document.exitFullscreen():fig.requestFullscreen().catch(()=>{});fig.addEventListener('fullscreenchange',()=>b.textContent=document.fullscreenElement==fig?'Quitter le plein écran':'Plein écran')}
// barre de lecture commune : t avance de min à max en « duree » secondes
export function lecteur(el,{min,max,pas,duree,nom,rendu,texte,repere}){const d=document.createElement('div');d.className='cmd';d.innerHTML=`<button class="go">Lecture</button><div class="piste"><input type="range" min="${min}" max="${max}" step="${pas}" aria-label="${nom}"></div>${repere?`<button data-an>2025</button>`:""}<button class="pe">Plein écran</button>`;el.append(d);
 const go=d.querySelector('.go'),rg=d.querySelector('input');let t=repere??max,id=0;plein(d.querySelector('.pe'),el);
 const montre=()=>{rg.value=t;rg.setAttribute('aria-valuetext',texte?texte(t):Math.round(t));rendu(t)},arret=()=>{cancelAnimationFrame(id);id=0;go.textContent='Lecture'};
 go.onclick=()=>{if(id)return arret();if(t>=max)t=min;let p=0;go.textContent='Pause';const f=n=>{if(!el.offsetParent&&!document.fullscreenElement)return arret();if(p)t=Math.min(max,t+(n-p)/1000*(max-min)/(calme()?duree/3:duree));p=n;montre();if(t<max)id=requestAnimationFrame(f);else arret()};id=requestAnimationFrame(f)};
 if(repere)d.querySelector('[data-an]').onclick=()=>{arret();t=repere;montre()};
 rg.oninput=()=>{arret();t=+rg.value;montre()};return{montre,get t(){return t}}}
// ruban entre deux segments verticaux
export const ruban=(x0,a0,b0,x1,a1,b1)=>{const m=(x0+x1)/2;return`M${x0} ${a0}C${m} ${a0} ${m} ${a1} ${x1} ${a1}L${x1} ${b1}C${m} ${b1} ${m} ${b0} ${x0} ${b0}Z`};
