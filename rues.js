// Vues de rue : Google Street View affiché dans la page. Pour ajouter une rue, copier un bloc de RUES.
const E='https://www.google.com/maps/embed?pb=',P='https://www.google.com/maps/@?api=1&map_action=pano&pano=';
const RUES=[
 {nom:'Rue Capulín',lieu:'Chimalhuacán',x:67.2,y:48.6,
  vue:E+'!4v1798560912386!6m8!1m7!1s4lcnzK0z5Tgp5seVgVFfqA!2m2!1d19.39497613996078!2d-98.96250284480314!3f232.81!4f-0.9699999999999989!5f0.5970117501821992',
  lien:P+'4lcnzK0z5Tgp5seVgVFfqA&viewpoint=19.39497613996078,-98.96250284480314&heading=232.81&pitch=-0.97',
  texte:'À l’est, au bord de l’ancien lac de Texcoco. Le quartier est bâti surtout entre 1971 et 1985.',
  chiffres:['27 %','25 %','9,2'],question:'Observez le sol, les murs, les étages, les fils électriques. Le quartier semble-t-il terminé ?'},
 {nom:'Avenue Emiliano Zapata',lieu:'La Paz',x:73.8,y:63.2,
  vue:E+'!4v1798560991969!6m8!1m7!1sCKC8WcAZEB6sK1_VulyIlA!2m2!1d19.34471787719918!2d-98.93304942621907!3f205.87!4f-17.129999999999995!5f0.5970117501821992',
  lien:P+'CKC8WcAZEB6sK1_VulyIlA&viewpoint=19.34471787719918,-98.93304942621907&heading=205.87&pitch=-17.13',
  texte:'Plus au sud-est, un quartier bien plus récent : l’essentiel est bâti après 1985, un tiers environ depuis 2010.',
  chiffres:['19 %','20 %','8,5'],question:'Comparez avec la première rue. Quels services voyez-vous ? Lesquels semblent manquer ?'}];
// Le même endroit à deux dates. « date » : à remplir pour l’afficher au-dessus de l’image, par exemple '2009'.
const AVANT={lieu:'Valle de Chalco',x:72.8,y:90.4,vues:[
 {nom:'Avant',date:'',vue:E+'!4v1798561609428!6m8!1m7!1sv93db-t7Vxnu8J0SC0YRZA!2m2!1d19.25135284801618!2d-98.93719038012192!3f173.47886376787386!4f-5.0873328037531!5f0.7820865974627469',lien:P+'v93db-t7Vxnu8J0SC0YRZA&viewpoint=19.25135284801618,-98.93719038012192&heading=173.48&pitch=-5.09'},
 {nom:'Après',date:'',vue:E+'!4v1798561628234!6m8!1m7!1sksYLF9Tbtxqq4ILEae4uOw!2m2!1d19.25132305434425!2d-98.93718178853034!3f173.47886376787386!4f-5.0873328037531!5f0.7820865974627469',lien:P+'ksYLF9Tbtxqq4ILEae4uOw&viewpoint=19.25132305434425,-98.93718178853034&heading=173.48&pitch=-5.09'}],
 bati:[[1985,21],[2000,25],[2010,40],[2015,57],[2019,57],[2023,58]]};
const LIGNES=['Logements avec ordinateur','Logements avec voiture','Années d’études'],MEXICO=['52 %','44 %','10,8'];
const $=i=>document.getElementById(i);let choix='0',lance=false,actif=true;     // '0', '1', 'deux' ou 'avant'
const CADRES=[...RUES.map((r,i)=>({vue:r.vue,nom:`${i+1}. ${r.nom}, ${r.lieu}`})),...AVANT.vues.map(v=>({vue:v.vue,nom:v.nom+(v.date?' : '+v.date:'')}))];
const VISIBLES={0:[0],1:[1],deux:[0,1],avant:[2,3]};
const lien=(r,n)=>`<p><a href="${r.lien}" target="_blank" rel="noopener">${n}</a></p>`;
function texteRues(l){const deux=l.length>1;
  return(deux?'<h2>Comparer les deux rues</h2>':`<h2>${l[0].nom}</h2><p>${l[0].lieu}. ${l[0].texte}</p>`)+
   `<table><thead><tr><th></th>${l.map((r,i)=>`<th scope="col">${deux?'Rue '+(i+1):'Ici'}</th>`).join('')}<th scope="col">Mexico</th></tr></thead><tbody>${LIGNES.map((n,k)=>`<tr><th scope="row">${n}</th>${l.map(r=>`<td>${r.chiffres[k]}</td>`).join('')}<td>${MEXICO[k]}</td></tr>`).join('')}</tbody></table>`+
   `<p class="q">${deux?'Quels points communs voyez-vous ? Quelle rue vous paraît la mieux équipée, et pourquoi ?':l[0].question}</p>`+l.map(r=>lien(r,`Ouvrir ${deux?r.nom:'cette vue'} dans Google Maps`)).join('')+
   '<p class="note">« Ici » : habitants à moins de 900 m environ, recensement de 2020.</p>'}
function texteAvant(){
  return`<h2>La ville avance</h2><p>${AVANT.lieu}, au sud-est de la mégapole, sur la route de Chalco à Tláhuac. Les deux images sont prises du même point, dans la même direction.</p>
   <p class="q">Qu’est-ce qui a disparu ? Qu’est-ce qui est apparu ? Qui utilise ce lieu aujourd’hui ?</p>
   <h3>Part du sol bâti à moins de 500 m</h3><div class="bati">${AVANT.bati.map(([a,p])=>`<span>${a}</span><i><b style="width:${p}%"></b></i><span>${p} %</span>`).join('')}</div>`+
   AVANT.vues.map(v=>lien(v,`Ouvrir la vue « ${v.nom.toLowerCase()} » et sa date dans Google Maps`)).join('')+'<p class="note">Bâti estimé d’après les images satellite de l’atlas 3D.</p>'}
function montre(){
  const vus=VISIBLES[choix];CADRES.forEach((r,i)=>{const f=$('sv'+i),vu=vus.includes(i),c=f.querySelector('iframe');f.hidden=!vu;if(vu&&!c.src)c.src=r.vue});
  $('vues').classList.toggle('duo',vus.length>1);
  document.querySelectorAll('[data-rue]').forEach(b=>b.setAttribute('aria-pressed',actif&&(b.dataset.rue==choix||choix=='deux'&&!!b.closest('#rcarte')&&b.dataset.rue!='avant')));
  $('rtexte').innerHTML=choix=='avant'?texteAvant():texteRues(choix=='deux'?RUES:[RUES[choix]]);
}
// nom du lieu affiché, pour titrer les captures ; et mise en veille des boutons quand une vidéo est choisie
export const lieu=()=>({0:RUES[0].nom,1:RUES[1].nom,deux:'Deux rues à comparer',avant:'Valle de Chalco, avant et après'})[choix];
export const activeRues=o=>{if(lance&&o!=actif){actif=o;montre()}};
export function rues(ouvre){
  if(lance)return;lance=true;
  $('vues').innerHTML=CADRES.map((r,i)=>`<figure id="sv${i}" hidden><figcaption>${r.nom}</figcaption><iframe title="Google Street View : ${r.nom}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></figure>`).join('');
  $('rboutons').innerHTML=RUES.map((r,i)=>`<button data-rue="${i}"><b>${i+1}</b>${r.nom}</button>`).join('')+'<button data-rue="deux">Comparer les deux rues</button><button data-rue="avant"><b>3</b>Avant et après : Valle de Chalco</button>';
  $('rcarte').insertAdjacentHTML('beforeend',[...RUES,AVANT].map((r,i)=>`<button data-rue="${i<2?i:'avant'}" style="left:${r.x}%;top:${r.y}%" aria-label="${r.nom||'Avant et après'}, ${r.lieu}">${i+1}</button>`).join(''));
  $('paysages').addEventListener('click',e=>{const b=e.target.closest('[data-rue]');if(b){choix=b.dataset.rue;montre();ouvre()}});montre();
}
