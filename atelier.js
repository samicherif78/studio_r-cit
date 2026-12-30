// Atelier vidéo : lecture, captures, frise chronologique, annotations et analyse.
// Données : une fiche par capture (captures/<id>) et une par vidéo (videos/<id>) ; les images vont dans les fichiers de la page.
const $=i=>document.getElementById(i),NS='http://www.w3.org/2000/svg';
import{lieu,activeRues}from'./rues.js?v=6';
// Une seule frise : les images des rues et des vidéos s’y suivent dans l’ordre choisi (« rang »). « travail » garde ce qui est commun : consigne, synthèse et conclusion.
const DEPART=[{id:'travail',ordre:-1,maxi:6,consigne:'Choisissez 6 images, dans les rues et dans les vidéos, qui montrent des paysages différents de Mexico. Dans la synthèse, dites quels espaces de la ville vous voyez et ce qui les oppose.'},{id:'v1',yt:'vBcHB47fBBY',titre:'Mexico City live it to believe it',ordre:1},{id:'v2',yt:'RQtI5t8i5Vo',titre:'Hyperia, Mexico City the Hypercity',ordre:2}];
const NOTIONS=['Centre','Périphérie','Quartier d’affaires','Étalement urbain','Densité','Inégalités','Habitat informel','Mobilités'];
const GRILLE=[['decrire','Je vois'],['expliquer','J’explique'],['demander','Je me demande'],['relier','Je relie au cours']],CHAMPS=GRILLE.map(g=>g[0]);
const manques=T=>['decrire','expliquer','demander','conclusion'].filter(n=>!(T[n]||'').trim()).length+((T.notions||[]).length?0:1);
const TEINTES=['#ffb52e','#ff5f5f','#4fc3f7','#ffffff'];
export const mmss=s=>{s=Math.max(0,Math.round(s||0));const h=Math.floor(s/3600),m=Math.floor(s/60)%60,x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`};
export const secondes=t=>{const p=String(t).trim().replace(/[hm' ]+/g,':').replace(/[s"]/g,'').replace(/:$/,'').split(':').map(Number);return p.length>3||p.some(n=>!isFinite(n)||n<0)?null:p.reduce((a,b)=>a*60+b,0)};
const idYT=u=>(String(u).match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([\w-]{11})/)||[])[1];
let db=null,assets=null,peut=true,videos=DEPART.map(v=>({...v})),caps=[],vid='v1',sel=null,outil='fleche',teinte=TEINTES[0],lance=false;
const fichiers={},locales={};           // vidéos ouvertes et images de cette séance
const fiches=new Map(),enCours=new Map();  // enregistrements en attente, un à la fois par fiche

const etat=t=>{$('etat').textContent=t};
const avis=t=>{$('avis').textContent=t;$('avis').hidden=!t};
const video=()=>videos.find(v=>v.id==vid)||(enRue()?{titre:'Vues de rue'}:films()[0]);
const cap=()=>caps.find(c=>c.id==sel);
const travail=()=>videos.find(v=>v.id=='travail');
const rue=c=>c.video=='rues',films=()=>videos.filter(v=>v.yt),place=c=>Math.max(0,videos.findIndex(v=>v.id==c.video));
const siennes=()=>[...caps].sort((a,b)=>(a.rang||0)-(b.rang||0)||place(a)-place(b)||a.t-b.t||(a.id<b.id?-1:1));
const origine=c=>rue(c)?'Vue de rue':(videos.find(v=>v.id==c.video)?.titre||'Vidéo')+', '+mmss(c.t);
const src=c=>locales[c.id]||(c.img?self.atelierLocal.image(c.img):'');
const enRue=()=>vid=='rues';
export function source(q){vid=q=='videos'?(enRue()?films()[0].id:vid):q;if(lance)tout()}
const lienYT=(v,t)=>'https://www.youtube.com/watch?v='+v.yt+(t?'&t='+Math.round(t)+'s':'');
const echec=e=>{console.warn(e);const c=e?.code;etat(c=='quota_exceeded'?'Espace plein : supprimez des captures pour continuer.':'Non enregistré. '+(c=='invalid_argument'?'Vous avez un accès en lecture seule.':'Le navigateur a refusé l’enregistrement. Évitez la navigation privée.'))};

function garde(col,o,delai=600){           // enregistre la dernière version, après une pause de frappe
  const cle=col+'/'+o.id;fiches.get(cle)&&clearTimeout(fiches.get(cle));
  if(!db){etat('Gardé seulement jusqu’à la fermeture de la page.');return}
  etat('Enregistrement…');
  fiches.set(cle,setTimeout(()=>ecrit(col,o,cle),delai));
}
async function ecrit(col,o,cle){
  if(enCours.has(cle)){fiches.set(cle,setTimeout(()=>ecrit(col,o,cle),300));return}
  fiches.delete(cle);const {id,...corps}=o;
  const p=db.doc(cle).set(JSON.parse(JSON.stringify(corps)));enCours.set(cle,p);
  try{await p;if(!fiches.size)etat('Enregistré.')}catch(e){echec(e)}finally{enCours.delete(cle)}
}
const occupe=cle=>fiches.has(cle)||enCours.has(cle);
function fusion(liste,docs,col){            // les fiches en cours de modification ici gardent leur version locale
  const recues=docs.map(d=>({...structuredClone(d.data()),id:d.id}));
  const out=recues.map(r=>{const l=liste.find(x=>x.id==r.id);return l?(occupe(col+'/'+r.id)?l:Object.assign(l,r)):r});
  for(const l of liste)if(!out.includes(l)&&occupe(col+'/'+l.id))out.push(l);
  return out;
}

/* ---------- lecteur : fichier de l’ordinateur ou YouTube ---------- */
let yt=null,ytPret=false,ytVid=null,ytPanne=false,flux=null,vue=null;
const surYT=()=>!enRue()&&!fichiers[vid]&&ytPret&&!ytPanne;
const temps=()=>surYT()?yt.getCurrentTime()||0:$('lecteur').currentTime;
const allerA=t=>surYT()?yt.seekTo(t,true):$('lecteur').currentTime=t;
const pause=()=>{$('lecteur').pause();if(ytPret)yt.pauseVideo()};
const joue=()=>surYT()?yt.playVideo():$('lecteur').play().catch(()=>{});
self.pauseAtelier=pause;
function panne(t){ytPanne=true;$('panne').textContent=t;dessineEcran()}
function chargeYT(){
  self.onYouTubeIframeAPIReady=()=>{const v0=video().yt?video():films()[0];yt=new YT.Player('yt',{videoId:v0.yt,host:'https://www.youtube-nocookie.com',playerVars:{rel:0,playsinline:1,origin:location.origin},events:{
    onReady:()=>{ytPret=true;ytPanne=false;ytVid=v0.id;dessineEcran()},
    onError:e=>panne([101,150].includes(e.data)?'L’auteur de cette vidéo interdit sa lecture sur un autre site.':'YouTube ne peut pas lire cette vidéo ici.')}})};
  const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>panne('YouTube est inaccessible depuis ce réseau.');document.head.append(s);
  setTimeout(()=>{if(!ytPret&&!ytPanne)panne('YouTube ne répond pas depuis ce réseau.')},15000);
}
const image1=v=>Promise.race([new Promise(r=>v.requestVideoFrameCallback?v.requestVideoFrameCallback(r):setTimeout(r,200)),new Promise(r=>setTimeout(r,500))]);
async function captureYT(){                 // l’onglet est partagé une seule fois, puis chaque clic prend l’image du lecteur
  const E=$(enRue()?'vues':'ecran');
  if(!flux?.active){flux=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser'},audio:false,preferCurrentTab:true,selfBrowserSurface:'include'});
    vue=document.createElement('video');vue.muted=true;vue.srcObject=flux;await vue.play();await image1(vue)}
  const q=E.getBoundingClientRect();if(q.top<60||q.bottom>innerHeight){scrollTo({top:scrollY+q.top-70,behavior:'instant'});await new Promise(r=>setTimeout(r,350))}
  const t=temps();await image1(vue);
  const W=vue.videoWidth,H=vue.videoHeight,onglet=flux.getVideoTracks()[0].getSettings().displaySurface=='browser'&&Math.abs(W/H-innerWidth/innerHeight)<.03;
  if(!onglet){etat('Image de tout l’écran : pour n’avoir que la vidéo, partagez cet onglet.');return ajoute(vue,W,H,t)}
  const b=E.getBoundingClientRect(),k=W/innerWidth,c=document.createElement('canvas');c.width=b.width*k;c.height=Math.min(b.height,innerHeight-b.top)*k;
  c.getContext('2d').drawImage(vue,b.left*k,b.top*k,c.width,c.height,0,0,c.width,c.height);await ajoute(c,c.width,c.height,t);
}
function dessineVideos(){
  $('paysages').dataset.mode=enRue()?'rue':'video';activeRues(enRue());
  $('onglets').replaceChildren(...films().map(v=>{const b=document.createElement('button');b.textContent=v.titre;b.setAttribute('aria-pressed',v.id==vid);b.onclick=()=>{vid=v.id;tout()};return b}));
}
function dessineEcran(){
  const v=video(),f=fichiers[v.id],l=$('lecteur'),y=surYT()||(!f&&ytPret&&ytVid!=vid);
  if(y&&v.yt&&ytVid!=vid){ytPanne=false;ytVid=vid;yt.cueVideoById(v.yt)}
  $('ytboite').hidden=!surYT();if((f||enRue())&&ytPret)yt.pauseVideo();
  $('attente').hidden=!!f||surYT();l.hidden=!f;$('capture').disabled=!f&&!((enRue()||surYT())&&navigator.mediaDevices?.getDisplayMedia);$('pas').hidden=!f&&!surYT();
  if(f){if(l.src!=f)l.src=f}else{l.pause();l.removeAttribute('src')}
  $('nomvideo').textContent=v.titre;$('surYT').hidden=!v.yt;$('surYT').href=v.yt?lienYT(v):'#';
  if(document.activeElement!=$('titrevideo'))$('titrevideo').value=v.titre;
}
function ouvre(f){if(!f)return;if(fichiers[vid])URL.revokeObjectURL(fichiers[vid]);fichiers[vid]=URL.createObjectURL(f);dessineEcran()}
/* ---------- consigne ---------- */
const plein=()=>{const m=+travail().maxi||0;if(!m||siennes().length<m)return false;const t=`La consigne demande ${m} image${m>1?'s':''} : supprimez-en une pour en choisir une autre.`;etat(t);$('mcompte').textContent=t;return true};
function dessineMission(){
  const v=travail(),n=siennes().length,m=+v.maxi||0,f=manques(v);
  $('mtexte').textContent=v.consigne||'Pas encore de consigne.';$('mtexte').classList.toggle('sans',!v.consigne);
  $('mcompte').textContent=(m?`${n} image${n>1?'s':''} sur ${m}`:`${n} image${n>1?'s':''}`);
  if(document.activeElement!=$('consigne'))$('consigne').value=v.consigne||'';if(document.activeElement!=$('maxi'))$('maxi').value=m;
  $('bilan').hidden=!n;for(const k of['groupe','conclusion'])if(document.activeElement!=$(k)||$(k).dataset.de!=v.id){$(k).value=v[k]||'';$(k).dataset.de=v.id}
  $('manque').textContent=f?'Synthèse à compléter : la fiche laissera des lignes pour écrire à la main.':'';
}
/* ---------- fiche imprimée ---------- */
async function imprime(){
  const v=travail(),F=$('fiche'),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  const bloc=(titre,texte,n)=>{const d=el('div','bloc');d.append(el('b','',titre));if((texte||'').trim())d.append(el('p','',texte));else for(let i=0;i<n;i++)d.append(el('i'));return d};
  const h=el('header');h.append(el('small','','Chapitre 1. Espaces et paysages de l’urbanisation dans le monde'),el('h1','','Analyser les paysages urbains de Mexico'),el('p','qui',v.groupe?.trim()||'Nom : '));if(v.consigne)h.append(el('p','cons',v.consigne));
  F.replaceChildren(h);
  const V=el('section','planches');siennes().forEach((c,i)=>{const d=el('div'),g=el('div','vue'),m=el('img'),a=document.createElementNS(NS,'svg');m.src=src(c);m.alt='';trace(a,c);g.append(m,a);d.append(g,el('h2','',`${i+1}. ${c.titre||'Image'}`),el('small','',origine(c)));V.append(d)});F.append(V);
  const z=el('section','fin');if(v.notions?.length)z.append(el('p','not','Notions : '+v.notions.join(', ')));for(const[k,n]of GRILLE)if(k!='relier'||v.relier)z.append(bloc(n,v[k],3));z.append(bloc('Conclusion',v.conclusion,4));F.append(z);
  await Promise.all([...F.querySelectorAll('img')].map(m=>m.decode().catch(()=>{})));
  const avant=document.title;document.title='Fiche paysages de Mexico'+(v.groupe?' '+v.groupe:'');addEventListener('afterprint',()=>{document.title=avant},{once:true});print();
}
const jpeg=(s,w,h)=>new Promise((ok,ko)=>{const k=Math.min(1,1600/w),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(s,0,0,c.width,c.height);c.toBlob(b=>b?ok({b,r:c.width/c.height}):ko(Error('image')),'image/jpeg',.86)});

async function ajoute(source,w,h,t){
  if(!peut)return etat('Vous avez un accès en lecture seule.');if(plein())return;
  const vueRue=enRue();if(vueRue)t=0;const {b,r}=await jpeg(source,w,h),o={id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),video:vid,rang:0,t:Math.round(t*10)/10,ratio:r,titre:vueRue?lieu():'',marques:[],img:null};
  locales[o.id]=URL.createObjectURL(b);range(siennes());o.rang=caps.length+1;caps.push(o);sel=o.id;
  if(assets){etat('Enregistrement de l’image…');const cle='captures/'+o.id;enCours.set(cle,1);
    try{o.img=(await assets.upload(b)).id;enCours.delete(cle);garde('captures',o,0)}catch(e){enCours.delete(cle);echec(e)}}
  else etat('Capture gardée seulement jusqu’à la fermeture de la page.');
  tout();
}
async function depuisFichier(f){
  if(!f?.type.startsWith('image/'))return etat('Ce fichier n’est pas une image.');
  const t=enRue()?0:secondes($('moment').value||'0');if(t==null){etat('Écrivez le moment sous la forme 2:35.');$('moment').focus();return}
  const i=new Image(),u=URL.createObjectURL(f);i.src=u;
  try{await i.decode();await ajoute(i,i.naturalWidth,i.naturalHeight,t);$('moment').value=''}catch(e){console.warn(e);etat('Cette image n’a pas pu être lue.')}finally{URL.revokeObjectURL(u)}
}
function capture(){if(plein())return;if(enRue()||surYT())return captureYT().catch(e=>{console.warn(e);etat(e?.name=='NotAllowedError'?'Capture annulée : acceptez le partage de cet onglet, ou collez une image.':'La capture a échoué. Collez plutôt une image.')});const l=$('lecteur');if(!l.videoWidth)return etat('La vidéo n’est pas encore prête.');ajoute(l,l.videoWidth,l.videoHeight,l.currentTime).catch(echec)}
function revoir(){const c=cap();if(!c)return;if(vid!=c.video){vid=c.video;tout()}if(surYT())yt.loadVideoById({videoId:video().yt,startSeconds:c.t});else{allerA(c.t);joue()}$('ecran').scrollIntoView({block:'center'})}

/* ---------- frise ---------- */
function range(l){l.forEach((c,i)=>{if(c.rang!==i+1){c.rang=i+1;garde('captures',c)}})}
function deplace(c,d){const l=siennes(),i=l.indexOf(c),j=i+d;if(!peut||j<0||j>=l.length)return;l.splice(i,1);l.splice(j,0,c);range(l);sel=c.id;tout()}
function dessineFrise(){
  const F=$('frise'),l=siennes();F.querySelectorAll('.pl').forEach(e=>e.remove());
  l.forEach((c,i)=>{
    const p=document.createElement('div'),b=document.createElement('button'),m=document.createElement('img'),n=document.createElement('b'),t=document.createElement('small'),s=document.createElement('span');
    p.className='pl'+(rue(c)?'':' film')+(c.id==sel?' choisi':'');p.dataset.id=c.id;m.src=src(c);m.alt='';n.textContent=i+1;t.textContent=rue(c)?'Rue':'Vidéo, '+mmss(c.t);s.textContent=c.titre||'Sans titre';b.title=origine(c);b.append(m,t,s);p.append(b,n);
    b.onclick=()=>{sel=c.id;tout();F.querySelector('.choisi button')?.focus({preventScroll:true})};
    b.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!d)return;e.preventDefault();deplace(c,d);F.querySelector('.choisi button')?.focus()};
    p.onpointerdown=e=>{if(!peut||e.button||e.pointerType=='touch')return;const x0=e.clientX;let bouge=false;
      const va=e=>{if(!bouge&&Math.abs(e.clientX-x0)<6)return;bouge=true;p.classList.add('bouge');
        const autre=[...F.querySelectorAll('.pl')].filter(o=>o!=p).find(o=>{const r=o.getBoundingClientRect();return e.clientX<r.left+r.width/2});autre?autre.previousElementSibling!=p&&autre.before(p):F.lastElementChild!=p&&F.append(p)};
      const stop=()=>{removeEventListener('pointermove',va);removeEventListener('pointerup',stop);removeEventListener('pointercancel',stop);if(bouge){range([...F.querySelectorAll('.pl')].map(o=>caps.find(c=>c.id==o.dataset.id)));sel=c.id;setTimeout(tout)}};
      addEventListener('pointermove',va);addEventListener('pointerup',stop);addEventListener('pointercancel',stop)};
    F.append(p)});
  $('vide').hidden=l.length>0;$('projeter').disabled=!l.length;
}

/* ---------- annotations ---------- */
export function trace(svg,c){                // coordonnées en fractions de l'image
  const R=c.ratio||16/9,H=1000/R;svg.setAttribute('viewBox',`0 0 1000 ${H}`);svg.replaceChildren();
  const el=(n,a,t)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(t!=null)e.textContent=t;svg.append(e);return e};
  let num=0;for(const m of c.marques||[]){
    const x=m.x*1000,y=m.y*H,X=(m.X??m.x)*1000,Y=(m.Y??m.y)*H,f=TEINTES.includes(m.c)?m.c:TEINTES[0],bord={stroke:'#0d191d','stroke-width':10,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},trait={...bord,stroke:f,'stroke-width':5};
    if(m.o=='fleche'){const a=Math.atan2(Y-y,X-x),p=d=>`${X-26*Math.cos(a+d)} ${Y-26*Math.sin(a+d)}`,d=`M${x} ${y}L${X} ${Y}M${p(.5)}L${X} ${Y}L${p(-.5)}`;el('path',{d,...bord});el('path',{d,...trait})}
    else if(m.o=='cadre'){const a={x:Math.min(x,X),y:Math.min(y,Y),width:Math.abs(X-x),height:Math.abs(Y-y)};el('rect',{...a,...bord});el('rect',{...a,...trait})}
    else if(m.o=='numero'){num++;el('circle',{cx:x,cy:y,r:21,fill:f,stroke:'#0d191d','stroke-width':4});el('text',{x,y:y+9,'text-anchor':'middle','font-size':26,'font-weight':700,fill:'#0d191d','font-family':'Figtree,sans-serif'},num)}
    else if(m.o=='texte')el('text',{x,y,'font-size':30,'font-weight':700,fill:f,stroke:'#0d191d','stroke-width':7,'paint-order':'stroke','stroke-linejoin':'round','font-family':'Figtree,sans-serif'},m.s||'');
  }
}
function dessineAnalyse(){
  const c=cap();$('analyse').hidden=!c;if(!c)return;
  const i=$('image');if(i.getAttribute('src')!=src(c))i.src=src(c);i.style.aspectRatio=c.ratio;trace($('calque'),c);
  const T=travail();$('ancien').hidden=!T.relier&&document.activeElement!=$('relier');document.querySelectorAll('#notions button').forEach(b=>b.setAttribute('aria-pressed',(T.notions||[]).includes(b.textContent)));
  for(const k of CHAMPS)if(document.activeElement!=$(k))$(k).value=T[k]||'';
  if(document.activeElement!=$('titre')||$('titre').dataset.de!=c.id){$('titre').value=c.titre||'';$('titre').dataset.de=c.id}
  if(document.activeElement!=$('instant'))$('instant').value=mmss(c.t);
  const v=videos.find(v=>v.id==c.video),f=!rue(c)&&(!!fichiers[c.video]||ytPret&&!ytPanne&&!!v?.yt),l=siennes();$('binstant').hidden=rue(c);$('revoir').hidden=!f;$('revoirYT').hidden=f||!v?.yt;$('revoirYT').href=v?.yt?lienYT(v,c.t):'#';
  $('avancer').disabled=l[0]==c;$('reculer').disabled=l.at(-1)==c;
  $('defaire').disabled=!(c.marques||[]).length;$('sur').hidden=true;$('suppr').hidden=false;
}
function dessineOutils(){
  document.querySelectorAll('[data-outil]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.outil==outil));
  document.querySelectorAll('.teinte').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c==teinte));$('mot').hidden=outil!='texte';
}
function brancheCalque(){
  const P=$('planche');let m=null;const pt=e=>{const r=P.getBoundingClientRect(),q=v=>Math.round(Math.min(1,Math.max(0,v))*1e4)/1e4;return[q((e.clientX-r.left)/r.width),q((e.clientY-r.top)/r.height)]};
  P.onpointerdown=e=>{const c=cap();if(!c||!peut||e.button)return;const[x,y]=pt(e);
    if(outil=='texte'){const s=$('mot').value.trim();if(!s){e.preventDefault();$('mot').focus();etat('Écrivez d’abord le texte à placer, puis touchez l’image.');return}c.marques=[...(c.marques||[]),{o:'texte',x,y,s,c:teinte}];$('mot').value='';garde('captures',c);dessineAnalyse();return}
    if(outil=='numero'){c.marques=[...(c.marques||[]),{o:'numero',x,y,c:teinte}];garde('captures',c);dessineAnalyse();return}
    m={o:outil,x,y,X:x,Y:y,c:teinte};P.setPointerCapture(e.pointerId)};
  P.onpointermove=e=>{if(!m)return;[m.X,m.Y]=pt(e);trace($('calque'),{...cap(),marques:[...(cap().marques||[]),m]})};
  P.onpointerup=()=>{const c=cap(),n=m;m=null;if(!n||!c)return;if(Math.hypot(n.X-n.x,n.Y-n.y)>.015){c.marques=[...(c.marques||[]),n];garde('captures',c)}dessineAnalyse()};
  P.onpointercancel=()=>{m=null;dessineAnalyse()};
}

/* ---------- projection ---------- */
let k=0,retour=null;
function projette(){
  const l=siennes(),c=l[k];if(!c)return ferme();$('pimg').src=src(c);trace($('pcalque'),c);
  $('pcadre').style.setProperty('--l',`calc((100dvh - 32px)*${c.ratio||1.78})`);
  const T=$('ptexte');T.replaceChildren();const h=document.createElement('h3');h.textContent=c.titre||'Image';const s=document.createElement('small');s.textContent=origine(c);T.append(s,h);
  const S=travail();if(S.notions?.length){const n=document.createElement('div');n.textContent=S.notions.join(', ');n.style.fontWeight=600;T.append(n)}
  for(const[a,b]of GRILLE)if(S[a]){const d=document.createElement('div'),x=document.createElement('small'),p=document.createElement('p');x.textContent=b;p.textContent=S[a];d.append(x,p);T.append(d)}
  $('pnum').textContent=`${k+1} sur ${l.length}`;$('pprec').disabled=k==0;$('psuiv').disabled=k==l.length-1;
}
function ferme(){$('proj').hidden=true;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});retour?.focus()}

// anciennes sauvegardes : la conclusion était écrite par vidéo, et l’analyse par image ; tout est réuni dans la synthèse
function reprend(){const T=travail();if(/Pour chacune, dites quel espace de la ville vous voyez\.$/.test(T.consigne||''))T.consigne=DEPART[0].consigne;for(const k of['groupe','conclusion'])if(T[k]===undefined){const l=videos.filter(v=>v!=T&&(v[k]||'').trim()).map(v=>v[k].trim());if(l.length)T[k]=k=='groupe'?l[0]:l.join('\n\n')}
  for(const k of CHAMPS)if(T[k]===undefined){const l=siennes().filter(c=>(c[k]||'').trim());if(l.length)T[k]=l.map(c=>(l.length>1&&c.titre?c.titre+' : ':'')+c[k].trim()).join('\n')}
  if(!T.notions){const l=[...new Set(caps.flatMap(c=>c.notions||[]))];if(l.length)T.notions=l}}
function tout(){dessineVideos();dessineMission();dessineEcran();dessineFrise();dessineAnalyse()}

/* ---------- mise en route ---------- */
export async function atelier(){
  if(lance)return tout();lance=true;
  const L=$('lecteur');
  $('fvideo').onchange=e=>{ouvre(e.target.files[0]);e.target.value=''};$('fvideo2').onchange=$('fvideo').onchange;
  $('fimage').onchange=async e=>{const l=[...e.target.files];e.target.value='';for(const f of l)await depuisFichier(f)};
  $('capture').onclick=capture;
  L.onerror=()=>{if(L.getAttribute('src'))etat('Ce format vidéo n’est pas lu par le navigateur. Essayez un fichier MP4.')};
  document.querySelectorAll('[data-saut]').forEach(b=>b.onclick=()=>{pause();allerA(Math.max(0,temps()+ +b.dataset.saut))});
  document.addEventListener('paste',e=>{if($('paysages').hidden)return;const f=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));if(f){e.preventDefault();depuisFichier(f)}});
  const Z=$('colle');Z.ondragover=e=>{e.preventDefault();Z.classList.add('sur')};Z.ondragleave=()=>Z.classList.remove('sur');Z.ondrop=async e=>{e.preventDefault();Z.classList.remove('sur');for(const f of[...e.dataTransfer.files])await depuisFichier(f)};
  $('titrevideo').oninput=e=>{const v=video();v.titre=e.target.value.trim()||'Vidéo';garde('videos',v);dessineVideos();$('nomvideo').textContent=v.titre};
  $('ajoutvideo').onsubmit=e=>{e.preventDefault();const y=idYT($('lien').value);if(!y)return etat('Collez un lien YouTube complet.');const v={id:'v'+Date.now().toString(36),yt:y,titre:'Vidéo '+(films().length+1),ordre:Date.now()};videos.push(v);vid=v.id;$('lien').value='';garde('videos',v,0);tout()};
  $('titre').oninput=e=>{const c=cap();if(!c)return;c.titre=e.target.value;garde('captures',c);dessineFrise()};
  for(const n of CHAMPS)$(n).oninput=e=>{travail()[n]=e.target.value;garde('videos',travail());dessineMission()};
  $('notions').replaceChildren(...NOTIONS.map(n=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{if(!peut)return;const T=travail(),l=T.notions||[];T.notions=l.includes(n)?l.filter(x=>x!=n):[...l,n];garde('videos',T);dessineAnalyse();dessineMission()};return b}));
  const modif=o=>{$('mform').hidden=!o;$('mlire').hidden=o;(o?$('consigne'):$('mmodif')).focus()};
  $('mmodif').onclick=()=>modif(true);$('mform').onsubmit=e=>{e.preventDefault();modif(false);dessineMission()};
  $('maxi').oninput=e=>{travail().maxi=Math.min(30,Math.max(0,Math.round(+e.target.value)||0));garde('videos',travail());dessineMission()};
  for(const n of['consigne','groupe','conclusion'])$(n).oninput=e=>{travail()[n]=e.target.value;garde('videos',travail());dessineMission()};
  $('imprimer').onclick=()=>imprime().catch(e=>{console.warn(e);etat('La fiche n’a pas pu être préparée.')});
  $('instant').onchange=e=>{const c=cap(),s=secondes(e.target.value);if(c&&s!=null){c.t=s;garde('captures',c)}tout()};
  $('teintes').replaceChildren(...TEINTES.map((c,i)=>{const b=document.createElement('button');b.className='teinte';b.dataset.c=c;b.style.setProperty('--c',c);b.setAttribute('aria-label',['Ambre','Rouge','Bleu','Blanc'][i]);b.onclick=()=>{teinte=c;dessineOutils()};return b}));
  document.querySelectorAll('[data-outil]').forEach(b=>b.onclick=()=>{outil=b.dataset.outil;dessineOutils();if(outil=='texte')$('mot').focus()});
  $('defaire').onclick=()=>{const c=cap();c.marques=(c.marques||[]).slice(0,-1);garde('captures',c);dessineAnalyse()};
  $('revoir').onclick=revoir;$('avancer').onclick=()=>deplace(cap(),-1);$('reculer').onclick=()=>deplace(cap(),1);$('suppr').onclick=()=>{$('suppr').hidden=true;$('sur').hidden=false;$('oui').focus()};$('non').onclick=dessineAnalyse;
  $('oui').onclick=async()=>{const c=cap(),cle='captures/'+c.id;clearTimeout(fiches.get(cle));fiches.delete(cle);
    try{await enCours.get(cle);if(db){await db.doc(cle).delete();if(c.img&&assets)assets.delete(c.img).catch(console.warn)}caps=caps.filter(x=>x!=c);sel=siennes()[0]?.id||null;etat('Capture supprimée.')}catch(e){echec(e)}tout()};
  $('projeter').onclick=e=>{retour=e.currentTarget;pause();k=Math.max(0,siennes().findIndex(c=>c.id==sel));$('proj').hidden=false;projette();$('proj').requestFullscreen?.().catch(()=>{});$('psuiv').focus()};
  $('pprec').onclick=()=>{if(k){k--;projette()}};$('psuiv').onclick=()=>{if(k<siennes().length-1){k++;projette()}};$('pferme').onclick=ferme;
  addEventListener('keydown',e=>{if($('proj').hidden)return;if(e.key=='Escape')ferme();if(e.key=='ArrowRight')$('psuiv').click();if(e.key=='ArrowLeft')$('pprec').click()});
  brancheCalque();dessineOutils();tout();chargeYT();
  $('exporter').onclick=()=>self.atelierLocal.exporte().then(()=>etat('Fichier atelier.json créé.')).catch(echec);
  $('fimport').onchange=async e=>{const f=e.target.files[0];e.target.value='';try{etat(`Fichier ouvert : ${await self.atelierLocal.importe(f)} éléments mis à jour.`)}catch(x){console.warn(x);etat('Ce fichier n’est pas une sauvegarde de l’atelier.')}};
  const hot=self.claude?.hot;hot?.snapshot?.(()=>({vid,sel}));if(hot?.data?.vid){vid=hot.data.vid;sel=hot.data.sel}

  const use=n=>self.claude?.use?.(n).catch(()=>null)??null;
  const attente=setTimeout(()=>avis('Les captures enregistrées ne répondent pas encore. Attendez avant d’en ajouter.'),10000);
  const[d,a,u]=await Promise.all([use('db'),use('assets'),use('user')]);assets=a;
  if(!d){clearTimeout(attente);avis('L’enregistrement n’est pas disponible ici : vos captures disparaîtront à la fermeture de la page.');return}
  db=d;const edite=await u?.canEdit?.().catch(()=>null);
  if(edite===false||(edite==null&&!assets)){peut=false;document.querySelectorAll('.prof').forEach(e=>e.hidden=true);document.querySelectorAll('#analyse input,#analyse textarea').forEach(e=>e.readOnly=true);$('planche').style.cursor='default'}
  const err=e=>{clearTimeout(attente);console.warn(e);avis('Les captures enregistrées sont inaccessibles pour le moment. Rechargez la page.')};
  db.collection('videos').onSnapshot(s=>{const r=fusion(videos,s.docs,'videos');videos=[...DEPART.filter(x=>!r.some(y=>y.id==x.id)).map(x=>videos.find(v=>v.id==x.id)||{...x}),...r].sort((a,b)=>a.ordre-b.ordre);reprend();tout()},err);
  db.collection('captures').onSnapshot(s=>{if(!s.metadata.fromCache){clearTimeout(attente);avis('')}caps=fusion(caps,s.docs,'captures');if(!cap())sel=siennes()[0]?.id||null;reprend();tout()},err);
}
