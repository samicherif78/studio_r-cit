// Figure 3. Les dix plus grandes villes à cinq dates : une case par ville, la couleur dit le continent.
import{VILLES,PALMARES}from'./donnees.js';
import{NOMS,nb}from'./outils.js';
export function dix(el){el.classList.add('fig','dix');const O=['EU','NA','LA','AF','AS'];
el.innerHTML=`<div class="leg">${O.map(k=>`<span><i style="background:var(--${k})"></i>${NOMS[k]}</span>`).join('')}</div><div class="cols">${[1900,1950,1975,2025,2050].map(a=>{const l=PALMARES[a].slice(0,10),n={};l.forEach(v=>{const k=VILLES[v[0]][2];n[k]=(n[k]||0)+1});
 return`<section><h3>${a}${a>2025?' <small>prévision</small>':''}</h3><ol>${l.map(v=>`<li><button data-v="${v[0]}" style="background:var(--${VILLES[v[0]][2]})"><span>${v[0]}</span><span>${nb(v[1],1)}</span></button></li>`).join('')}</ol><p>${O.filter(k=>n[k]).sort((x,y)=>n[y]-n[x]).map(k=>`<b>${n[k]}</b> ${NOMS[k]}`).join('<br>')}</p></section>`}).join('')}</div><p class="suivi" role="status">Cliquez sur une ville pour la retrouver à chaque date.</p>`;
let choix='';const st=el.querySelector('.suivi');el.onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;choix=choix==b.dataset.v?'':b.dataset.v;el.classList.toggle('tri',!!choix);let d=[];for(const c of el.querySelectorAll('[data-v]')){const o=c.dataset.v==choix;c.setAttribute('aria-pressed',o);if(o)d.push(parseInt(c.closest('section').querySelector('h3').textContent))}
 st.textContent=choix?`${choix} est parmi les dix plus grandes villes en ${d.join(', ').replace(/, (\d+)$/,' et $1')}. Cliquez de nouveau pour tout revoir.`:'Cliquez sur une ville pour la retrouver à chaque date.'}}
