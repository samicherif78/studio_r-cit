// Dessin de secours du planisphère, sans 3D : cercles de surface proportionnelle à la population.
import{VILLES}from'./donnees.js';
import{HAUT,TERRES,POS}from'./planisphere.js';
import{couleur}from'./outils.js?v=7';
// places plus éloignées, reliées par un trait, pour les villes serrées d'Asie du Sud
const LOIN=[['center',0,6],['center',-1.5,8],['center',2,8],['center',0,-6],['center',-2,-8],['center',3,-8],['center',0,-10],['center',4,-10]];
export function cercles(cadre){const N=Object.keys(VILLES),x=cadre.querySelector('canvas:last-of-type').getContext('2d'),terre=new Path2D(TERRES);let W=0,H=0,s=1,ox=0,oy=0,vis=[];
function trace(h){x.clearRect(0,0,W,H);x.save();x.translate(ox,oy);x.scale(s,s);x.fillStyle='#38545b';x.fill(terre);x.restore();
 vis=N.map((n,j)=>({n,p:h[j],X:ox+POS[n][0]*s,Y:oy+POS[n][1]*s,r:Math.sqrt(h[j])*Math.max(2.7,4.3*s)})).filter(b=>b.p>.05).sort((a,b)=>b.r-a.r);
 for(const b of vis){const co=couleur(VILLES[b.n][2]);x.beginPath();x.arc(b.X,b.Y,b.r,0,7);x.fillStyle=co+'b0';x.fill();x.lineWidth=b.n=='Mexico'?3:1.5;x.strokeStyle=b.n=='Mexico'?couleur('vif'):'#fff';x.stroke()}
 const pris=[],et=W<560,fs=et?12:15,max=et?6:12;x.lineJoin='round';let k=0;
 for(const b of[...vis].sort((a,b)=>(b.n=='Mexico')-(a.n=='Mexico')||b.p-a.p)){if(k>=max)break;const m=b.n=='Mexico';x.font=`${m?700:600} ${fs}px Figtree,sans-serif`;const w=x.measureText(b.n).width;
  for(const[a,X,Y,trait]of[['left',b.X+b.r+5,b.Y+5],['right',b.X-b.r-5,b.Y+5],['center',b.X,b.Y-b.r-6],['center',b.X,b.Y+b.r+fs+1],['left',b.X+b.r*.75+5,b.Y-b.r*.75],['right',b.X-b.r*.75-5,b.Y-b.r*.75],['left',b.X+b.r*.75+5,b.Y+b.r*.75+fs],['right',b.X-b.r*.75-5,b.Y+b.r*.75+fs],...(VILLES[b.n][2]=='AS'?LOIN:[]).map(([a,u,w])=>[a,b.X+u*fs,b.Y+w*fs,1])]){const g=a=='left'?X:a=='right'?X-w:X-w/2,z=[g-2,Y-fs,g+w+2,Y+4];if(g<2||g+w>W-2||z[1]<0||z[3]>H||pris.some(o=>o[0]<z[2]&&o[2]>z[0]&&o[1]<z[3]&&o[3]>z[1])||vis.some(o=>{if(o==b)return false;const dx=o.X-Math.max(z[0],Math.min(z[2],o.X)),dy=o.Y-Math.max(z[1],Math.min(z[3],o.Y));return dx*dx+dy*dy<(o.r-1)**2}))continue;
   pris.push(z);k++;if(trait){x.beginPath();x.moveTo(b.X,b.Y);x.lineTo(X,Y>b.Y?Y-fs:Y+4);x.lineWidth=1.5;x.strokeStyle='#f3f6f1';x.stroke()}x.textAlign=a;x.lineWidth=4;x.strokeStyle='#0d191dd9';x.strokeText(b.n,X,Y);x.fillStyle=m?couleur('vif'):'#f3f6f1';x.fillText(b.n,X,Y);break}}}
return{classe:'cercles',trace,taille(w,k,r){W=w;H=k;x.setTransform(r,0,0,r,0,0);s=Math.min(W/1000,H/HAUT);ox=(W-1000*s)/2;oy=(H-HAUT*s)/2},sous(X,Y){return[...vis].reverse().find(b=>Math.hypot(X-b.X,Y-b.Y)<Math.max(b.r,9))}}}
