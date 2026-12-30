import{duo}from'./duo.js?v=5';
// Vues de rue : Google Street View affiché dans la page. Pour ajouter une rue, copier un bloc de RUES.
const E='https://www.google.com/maps/embed?pb=',P='https://www.google.com/maps/@?api=1&map_action=pano&pano=';
const RUES=[
 {nom:'Paseo de la Reforma',lieu:'Mexico, au centre-ouest',x:21.3,y:39.1,
  vue:E+'!4v1798560912386!6m8!1m7!1sh3T0ddtgjH848qr-UZ3JgA!2m2!1d19.42778791191584!2d-99.16614044464056!3f228!4f8!5f0.6',
  lien:P+'h3T0ddtgjH848qr-UZ3JgA&viewpoint=19.42778791191584,-99.16614044464056&heading=228&pitch=8',
  texte:'La grande avenue des affaires, tracée au XIXe siècle. Des tours de bureaux et des hôtels la bordent aujourd’hui. Au fond, la colonne de l’Ange de l’Indépendance.',
  chiffres:['88 %','58 %','15,0'],question:'Observez la largeur de l’avenue, les arbres, la hauteur des immeubles. À qui ce quartier est-il destiné ?'},
 {nom:'Avenue Emiliano Zapata',lieu:'La Paz',x:73.8,y:63.2,
  vue:E+'!4v1798560991969!6m8!1m7!1sCKC8WcAZEB6sK1_VulyIlA!2m2!1d19.34471787719918!2d-98.93304942621907!3f205.87!4f-17.129999999999995!5f0.5970117501821992',
  lien:P+'CKC8WcAZEB6sK1_VulyIlA&viewpoint=19.34471787719918,-98.93304942621907&heading=205.87&pitch=-17.13',
  texte:'Loin du centre, au sud-est, un quartier récent : l’essentiel est bâti après 1985, un tiers environ depuis 2010.',
  chiffres:['19 %','20 %','8,5'],question:'Comparez avec la première rue. Quels services voyez-vous ? Lesquels semblent manquer ?'},
 {nom:'Avenue Explanada',lieu:'Lomas de Chapultepec',x:11.7,y:40.4,
  vue:E+'!4v1798560912386!6m8!1m7!1s08TJ-5JuGqa2_4Quivg-AQ!2m2!1d19.42293547172852!2d-99.21061803510206!3f160!4f3!5f0.6',
  lien:P+'08TJ-5JuGqa2_4Quivg-AQ&viewpoint=19.42293547172852,-99.21061803510206&heading=160&pitch=3',
  texte:'À l’ouest, un des quartiers les plus riches de la ville. De grandes maisons, cachées derrière des murs et des arbres.',
  chiffres:['80 %','76 %','13,9'],question:'Que voyez-vous des maisons ? Observez les murs, les portails, les arbres, les trottoirs. Qui marche dans cette rue ?'}];
// Le même endroit à deux dates. « date » : à remplir pour l’afficher au-dessus de l’image, par exemple '2009'.
const AVANT={lieu:'Valle de Chalco',x:72.8,y:90.4,vues:[
 {nom:'Avant',date:'',vue:E+'!4v1798561609428!6m8!1m7!1sv93db-t7Vxnu8J0SC0YRZA!2m2!1d19.25135284801618!2d-98.93719038012192!3f173.47886376787386!4f-5.0873328037531!5f0.7820865974627469',lien:P+'v93db-t7Vxnu8J0SC0YRZA&viewpoint=19.25135284801618,-98.93719038012192&heading=173.48&pitch=-5.09'},
 {nom:'Après',date:'',vue:E+'!4v1798561628234!6m8!1m7!1sksYLF9Tbtxqq4ILEae4uOw!2m2!1d19.25132305434425!2d-98.93718178853034!3f173.47886376787386!4f-5.0873328037531!5f0.7820865974627469',lien:P+'ksYLF9Tbtxqq4ILEae4uOw&viewpoint=19.25132305434425,-98.93718178853034&heading=173.48&pitch=-5.09'}],
 bati:[[1985,21],[2000,25],[2010,40],[2015,57],[2019,57],[2023,58]]};
const LIGNES=['Logements avec ordinateur','Logements avec voiture','Années d’études'],MEXICO=['52 %','44 %','10,8'];
const $=i=>document.getElementById(i);let choix='0',lance=false,actif=false,libre=false,paire=null;     // numéro de la rue, 'toutes' ou 'avant'
const CADRES=[...RUES.map((r,i)=>({vue:r.vue,nom:`${i+1}. ${r.nom}`})),...AVANT.vues.map(v=>({vue:v.vue,nom:v.nom+(v.date?' : '+v.date:'')}))];
const N=RUES.length,TOUTES=RUES.map((r,i)=>i),VISIBLES={...TOUTES.map(i=>[i]),toutes:TOUTES,avant:[N,N+1]};   // les deux vues « avant et après » suivent les rues
const lien=(r,n)=>`<p><a href="${r.lien}" target="_blank" rel="noopener">${n}</a></p>`;
function texteRues(l){const deux=l.length>1;
  return(deux?'<h2>Comparer les trois rues</h2>':`<h2>${l[0].nom}</h2><p>${l[0].lieu}. ${l[0].texte}</p>`)+
   `<table><thead><tr><th></th>${l.map((r,i)=>`<th scope="col">${deux?'Rue '+(i+1):'Ici'}</th>`).join('')}<th scope="col">Mexico</th></tr></thead><tbody>${LIGNES.map((n,k)=>`<tr><th scope="row">${n}</th>${l.map(r=>`<td>${r.chiffres[k]}</td>`).join('')}<td>${MEXICO[k]}</td></tr>`).join('')}</tbody></table>`+
   `<p class="q">${deux?'Quelles différences voyez-vous ? Qu’est-ce qui sépare le quartier d’affaires, la périphérie populaire et le quartier aisé ?':l[0].question}</p>`+l.map(r=>lien(r,`Ouvrir ${deux?r.nom:'cette vue'} dans Google Maps`)).join('')+
   '<p class="note">« Ici » : habitants à moins de 900 m environ, recensement de 2020.</p>'}
function texteAvant(){
  return`<h2>La ville avance</h2><p>${AVANT.lieu}, au sud-est de la mégapole, sur la route de Chalco à Tláhuac. Les deux images sont prises du même point, dans la même direction. ${libre?'Chaque vue bouge seule.':'<b>Elles bougent ensemble</b> : glissez dans l’une, l’autre suit.'}</p>
   <p class="q">Qu’est-ce qui a disparu ? Qu’est-ce qui est apparu ? Qui utilise ce lieu aujourd’hui ?</p>
   <h3>Part du sol bâti à moins de 500 m</h3><div class="bati">${AVANT.bati.map(([a,p])=>`<span>${a}</span><i><b style="width:${p}%"></b></i><span>${p} %</span>`).join('')}</div>`+
   AVANT.vues.map(v=>lien(v,`Ouvrir la vue « ${v.nom.toLowerCase()} » et sa date dans Google Maps`)).join('')+'<p class="note">Bâti estimé d’après les images satellite de l’atlas 3D.</p>'}
function montre(){
  const vus=VISIBLES[choix];CADRES.forEach((r,i)=>{const f=$('sv'+i),vu=vus.includes(i),c=f.querySelector('.vue');f.hidden=!vu;if(vu&&actif&&!c.firstChild&&(i<N||libre))c.innerHTML=`<iframe title="Google Street View : ${r.nom}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="${r.vue}"></iframe>`});
  const lies=choix=='avant'&&!libre;$('libre').hidden=choix!='avant';$('libre').textContent=libre?'Lier les deux vues':'Séparer les deux vues';$('raide').hidden=lies;
  if(lies&&actif&&!paire)paire=duo([$('sv'+N),$('sv'+(N+1))].map(f=>f.querySelector('.vue')),AVANT.vues.map(v=>{const m=v.vue.match(/1s([\w-]+)!2m2!1d([\d.-]+)!2d([\d.-]+)/);return{pano:m[1],lat:m[2],lon:m[3],nom:v.nom}}),{h:173.48,p:-5.09});
  $('vues').classList.toggle('duo',vus.length>1);$('vues').classList.toggle('trio',vus.length>2);
  document.querySelectorAll('[data-rue]').forEach(b=>b.setAttribute('aria-pressed',actif&&(b.dataset.rue==choix||choix=='toutes'&&!!b.closest('#rcarte')&&b.dataset.rue!='avant')));
  $('rtexte').innerHTML=choix=='avant'?texteAvant():texteRues(choix=='toutes'?RUES:[RUES[choix]]);
}
// nom du lieu affiché, pour titrer les captures ; et mise en veille des boutons quand une vidéo est choisie
export const lieu=()=>RUES[choix]?.nom||{toutes:'Trois rues à comparer',avant:'Valle de Chalco, avant et après'}[choix];
export const activeRues=o=>{if(lance&&o!=actif){actif=o;montre()}};
export function rues(ouvre){
  if(lance)return;lance=true;
  $('vues').innerHTML=CADRES.map((r,i)=>`<figure id="sv${i}" hidden><figcaption>${r.nom}</figcaption><div class="vue"></div></figure>`).join('');
  $('rboutons').innerHTML=RUES.map((r,i)=>`<button data-rue="${i}"><b>${i+1}</b>${r.nom}</button>`).join('')+'<button data-rue="toutes">Comparer les trois rues</button><button data-rue="avant"><b>'+(N+1)+'</b>Avant et après</button>';
  $('rcarte').insertAdjacentHTML('beforeend',[...RUES,AVANT].map((r,i)=>`<button data-rue="${i<N?i:'avant'}" style="left:${r.x}%;top:${r.y}%" aria-label="${r.nom||'Avant et après'}, ${r.lieu}">${i+1}</button>`).join(''));
  $('paysages').addEventListener('click',e=>{const b=e.target.closest('[data-rue]');if(b){choix=b.dataset.rue;montre();ouvre()}});
  $('libre').onclick=()=>{libre=!libre;if(paire){paire.arrete();paire=null}for(const i of[N,N+1])$('sv'+i).querySelector('.vue').replaceChildren();montre()};montre();
}
