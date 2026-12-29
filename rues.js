// Vues de rue : Google Street View affiché dans la page. Pour ajouter une rue, copier un bloc de RUES.
const E='https://www.google.com/maps/embed?pb=',P='https://www.google.com/maps/@?api=1&map_action=pano&pano=';
const RUES=[
 {nom:'Rue Capulín',lieu:'Chimalhuacán',x:71.3,y:56.5,
  vue:E+'!4v1798560912386!6m8!1m7!1s4lcnzK0z5Tgp5seVgVFfqA!2m2!1d19.39497613996078!2d-98.96250284480314!3f232.81!4f-0.9699999999999989!5f0.5970117501821992',
  lien:P+'4lcnzK0z5Tgp5seVgVFfqA&viewpoint=19.39497613996078,-98.96250284480314&heading=232.81&pitch=-0.97',
  texte:'À l’est, au bord de l’ancien lac de Texcoco. Le quartier est bâti surtout entre 1971 et 1985.',
  chiffres:['27 %','25 %','9,2'],question:'Observez le sol, les murs, les étages, les fils électriques. Le quartier semble-t-il terminé ?'},
 {nom:'Avenue Emiliano Zapata',lieu:'La Paz',x:78.6,y:73.0,
  vue:E+'!4v1798560991969!6m8!1m7!1sCKC8WcAZEB6sK1_VulyIlA!2m2!1d19.34471787719918!2d-98.93304942621907!3f205.87!4f-17.129999999999995!5f0.5970117501821992',
  lien:P+'CKC8WcAZEB6sK1_VulyIlA&viewpoint=19.34471787719918,-98.93304942621907&heading=205.87&pitch=-17.13',
  texte:'Plus au sud-est, un quartier bien plus récent : l’essentiel est bâti après 1985, un tiers environ depuis 2010.',
  chiffres:['19 %','20 %','8,5'],question:'Comparez avec la première rue. Quels services voyez-vous ? Lesquels semblent manquer ?'}];
const LIGNES=['Logements avec ordinateur','Logements avec voiture','Années d’études'],MEXICO=['52 %','44 %','10,8'];
const $=i=>document.getElementById(i);let choix=0,deux=false,lance=false;
function montre(){
  RUES.forEach((r,i)=>{const f=$('sv'+i),vu=deux||i==choix;f.hidden=!vu;const c=f.querySelector('iframe');if(vu&&!c.src)c.src=r.vue});
  $('vues').classList.toggle('duo',deux);
  document.querySelectorAll('[data-rue]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rue==choix&&!deux||deux&&b.closest('#rcarte')!=null));$('lesdeux').setAttribute('aria-pressed',deux);
  const l=deux?RUES:[RUES[choix]];
  $('rtexte').innerHTML=(deux?'<h2>Comparer les deux rues</h2>':`<h2>${l[0].nom}</h2><p>${l[0].lieu}. ${l[0].texte}</p>`)+
   `<table><thead><tr><th></th>${l.map((r,i)=>`<th scope="col">${deux?'Rue '+(i+1):'Ici'}</th>`).join('')}<th scope="col">Mexico</th></tr></thead><tbody>${LIGNES.map((n,k)=>`<tr><th scope="row">${n}</th>${l.map(r=>`<td>${r.chiffres[k]}</td>`).join('')}<td>${MEXICO[k]}</td></tr>`).join('')}</tbody></table>`+
   `<p class="q">${deux?'Quels points communs voyez-vous ? Quelle rue vous paraît la mieux équipée, et pourquoi ?':l[0].question}</p>`+
   l.map(r=>`<p><a href="${r.lien}" target="_blank" rel="noopener">Ouvrir ${deux?r.nom:'cette vue'} dans Google Maps</a></p>`).join('');
}
export function rues(){
  if(lance)return;lance=true;
  $('vues').innerHTML=RUES.map((r,i)=>`<figure id="sv${i}" hidden><iframe title="Google Street View : ${r.nom}, ${r.lieu}" allowfullscreen loading="eager" referrerpolicy="no-referrer-when-downgrade"></iframe><figcaption>${i+1}. ${r.nom}, ${r.lieu}</figcaption></figure>`).join('');
  $('rboutons').innerHTML=RUES.map((r,i)=>`<button data-rue="${i}"><b>${i+1}</b>${r.nom}</button>`).join('')+'<button id="lesdeux">Comparer les deux</button>';
  $('rcarte').insertAdjacentHTML('beforeend',RUES.map((r,i)=>`<button data-rue="${i}" style="left:${r.x}%;top:${r.y}%" aria-label="${r.nom}, ${r.lieu}">${i+1}</button>`).join(''));
  $('rues').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id=='lesdeux')deux=true;else{deux=false;choix=+b.dataset.rue}montre()});montre();
}
