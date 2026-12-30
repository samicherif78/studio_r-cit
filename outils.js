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
