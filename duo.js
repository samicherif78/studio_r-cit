// Deux vues Google Street View qui tournent ensemble.
// Google ne dit pas à la page où regarde une vue : c’est donc la page qui commande. Un calque reçoit la souris ou le doigt,
// une vue très large, cachée derrière, tourne aussitôt (même rotation calculée pour les deux), puis une vue neuve, nette, la remplace.
const rad=Math.PI/180,borne=(v,a,b)=>Math.min(b,Math.max(a,v));
const LARGE=4,HAUT=2,focale=(c,z,k=1,l=1)=>Math.max(l*c.clientHeight/2,k*c.clientWidth*2**z/4)||1;      // angle de vue des cartes intégrées, mesuré sur les images
const repere=({h,p})=>{const H=h*rad,P=p*rad,s=Math.sin,c=Math.cos;return[[c(H),0,-s(H)],[s(H)*s(P),c(P),c(H)*s(P)],[s(H)*c(P),-s(P),c(H)*c(P)]]};
function rotation(c,de,a,k,l){
  const A=repere(de),B=repere(a),f=focale(c,de.z,k,l),g=focale(c,a.z),m=(i,j)=>B[i][0]*A[j][0]+B[i][1]*A[j][1]+B[i][2]*A[j][2];
  return`matrix3d(${[g*m(0,0)/f,g*m(1,0)/f,0,m(2,0)/f,g*m(0,1)/f,g*m(1,1)/f,0,m(2,1)/f,0,0,1,0,g*m(0,2),g*m(1,2),0,m(2,2)].map(v=>+v.toFixed(8)).join()})`}
export function duo(cadres,vues,depart){          // cadres : éléments vides ; vues : [{pano,lat,lon,nom}]
  const zmin=+borne(Math.log2(2.5*cadres[0].clientHeight/cadres[0].clientWidth)||.8,.4,2).toFixed(2);   // assez serré pour que la vue large dépasse toujours un peu
  const pov={...depart,z:zmin};let montre=null,occupe=false,attend=0,avant=[],fonds=[],fond=null,fin=false;
  const url=(v,p)=>`https://www.google.com/maps/embed?pb=!4v1798561609428!6m8!1m7!1s${v.pano}!2m2!1d${v.lat}!2d${v.lon}!3f${p.h.toFixed(2)}!4f${p.p.toFixed(2)}!5f${p.z}`;
  const cree=(p,large)=>vues.map((v,i)=>{const f=document.createElement('iframe');f.title='Google Street View : '+v.nom;f.tabIndex=-1;f.referrerPolicy='strict-origin-when-cross-origin';if(large){f.className='fond';f.setAttribute('aria-hidden','true')}f.pret=new Promise(r=>{f.onload=r;setTimeout(r,8000)});f.src=url(v,p);cadres[i].prepend(f);return f});
  const suit=()=>{const net=pareil(montre,pov);avant.forEach((f,i)=>{f.style.transform=net?'':rotation(cadres[i],montre,pov);f.style.opacity=net||!fond?1:0});if(fond)fonds.forEach((f,i)=>f.style.transform=rotation(cadres[i],fond,pov,LARGE,HAUT))};
  async function elargit(){                     // renouvelle la vue large quand on s’en est éloigné
    if(fond&&Math.abs((pov.h-fond.h+540)%360-180)<20&&Math.abs(pov.p-fond.p)<12)return;
    const p={h:pov.h,p:pov.p,z:0},neufs=cree(p,true);await Promise.all(neufs.map(f=>f.pret));await new Promise(r=>setTimeout(r,1500));
    if(fin)return;fonds.forEach(f=>f.remove());fonds=neufs;fond=p;suit()}
  const pareil=(a,b)=>a&&a.h==b.h&&a.p==b.p&&a.z==b.z;
  const demande=()=>{suit();clearTimeout(attend);attend=setTimeout(charge,140)};
  async function charge(){
    if(occupe||fin||pareil(montre,pov))return;occupe=true;const p={...pov};
    const neuves=cree(p);
    await Promise.all(neuves.map(f=>f.pret));await new Promise(r=>setTimeout(r,montre?1300:0));   // le temps que Google dessine l’image
    if(fin)return neuves.forEach(f=>f.remove());
    avant.forEach(f=>f.remove());avant=neuves;avant.forEach(f=>f.style.zIndex=2);montre=p;suit();if(pareil(p,pov))await elargit();occupe=false;if(!fin&&!pareil(p,pov))demande();
  }
  const tourne=(dh,dp=0,dz=0)=>{pov.h=(pov.h+dh+360)%360;pov.p=borne(pov.p+dp,-60,60);pov.z=borne(+(pov.z+dz).toFixed(2),zmin,3);demande()};
  const calques=cadres.map(c=>{
    const k=document.createElement('div');k.className='calque';let q=null;
    k.onpointerdown=e=>{if(e.button)return;q=[e.clientX,e.clientY];k.setPointerCapture(e.pointerId)};
    k.onpointermove=e=>{if(!q)return;const f=focale(c,pov.z)*rad;tourne(-(e.clientX-q[0])/f,e.pointerType=='touch'?0:(e.clientY-q[1])/f);q=[e.clientX,e.clientY]};
    k.onpointerup=k.onpointercancel=()=>{q=null};
    const b=document.createElement('div');b.className='gouverne';
    for(const[t,n,a]of[['◀','Tourner à gauche',[-25]],['▶','Tourner à droite',[25]],['+','Agrandir les deux vues',[0,0,.5]],['−','Réduire les deux vues',[0,0,-.5]]]){const x=document.createElement('button');x.textContent=t;x.title=n;x.setAttribute('aria-label',n);x.onclick=()=>tourne(...a);b.append(x)}
    c.append(k,b);return[k,b]});
  charge();
  return{pov,arrete(){fin=true;clearTimeout(attend);cadres.forEach(c=>c.replaceChildren())}};
}
