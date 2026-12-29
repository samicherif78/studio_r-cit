// Version hébergée hors de claude.ai : les données restent dans le navigateur (IndexedDB).
// Un fichier atelier.json placé à côté de index.html est chargé pour tous les visiteurs.
{
const ouverte=new Promise((ok,ko)=>{const r=indexedDB.open('atelier-video',1);r.onupgradeneeded=()=>{r.result.createObjectStore('fiches');r.result.createObjectStore('images')};r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
const op=async(s,mode,f)=>{const b=await ouverte;return new Promise((ok,ko)=>{const t=b.transaction(s,mode),r=f(t.objectStore(s));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>ko(t.error?.name=='QuotaExceededError'?{code:'quota_exceeded'}:t.error)})};
const met=(s,k,v)=>op(s,'readwrite',o=>o.put(v,k)),tout=async s=>{const b=await ouverte;return new Promise((ok,ko)=>{const l=new Map(),r=b.transaction(s).objectStore(s).openCursor();r.onsuccess=()=>{const c=r.result;if(c){l.set(c.key,c.value);c.continue()}else ok(l)};r.onerror=()=>ko(r.error)})};
const urls=new Map(),ecoute=[],image=(id,b)=>{if(!urls.has(id))urls.set(id,URL.createObjectURL(b))};
const lit=async c=>({metadata:{fromCache:false},docs:[...await tout('fiches')].filter(([k,v])=>k.startsWith(c+'/')&&!v.mort).map(([k,v])=>({id:k.split('/')[1],data:()=>v}))});
const previent=async()=>{for(const[c,f]of ecoute)f(await lit(c))};
const db={doc:k=>({set:async v=>{await met('fiches',k,{...v,maj:Date.now()});await previent()},delete:async()=>{await met('fiches',k,{mort:true,maj:Date.now()});await previent()}}),
  collection:c=>({onSnapshot(f,err){pret.then(()=>lit(c)).then(s=>{f(s);ecoute.push([c,f])}).catch(err)}})};
const assets={upload:async b=>{const id='i'+crypto.randomUUID();await met('images',id,b);image(id,b);return{id}},delete:async id=>op('images','readwrite',o=>o.delete(id))};
const enTexte=b=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ko;r.readAsDataURL(b)});
async function importe(j){
  if(j?.format!='atelier-video'||!j.fiches)throw Error('format');const ici=await tout('fiches');let n=0;
  for(const[id,u]of Object.entries(j.images||{})){const m=/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(u);if(!m||urls.has(id))continue;const b=new Blob([Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))],{type:m[1]});await met('images',id,b);image(id,b)}
  for(const[k,v]of Object.entries(j.fiches))if(/^(captures|videos)\/[\w-]+$/.test(k)&&!((ici.get(k)?.maj||0)>=(v.maj||0))){await met('fiches',k,v);n++}
  return n}
const pret=(async()=>{for(const[id,b]of await tout('images'))image(id,b);
  try{const r=await fetch('atelier.json',{cache:'no-cache'});if(r.ok)await importe(await r.json())}catch(e){console.warn('atelier.json',e)}})();
self.atelierLocal={image:id=>urls.get(id)||'',importe:async f=>{const n=await importe(JSON.parse(await f.text()));await previent();return n},
  exporte:async()=>{const fiches=Object.fromEntries(await tout('fiches')),images={},gardees=new Set(Object.values(fiches).map(f=>f.img));for(const[id,b]of await tout('images'))if(gardees.has(id))images[id]=await enTexte(b);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'atelier-video',date:new Date().toISOString(),fiches,images})],{type:'application/json'}));a.download='atelier.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}};
self.claude={use:async n=>({db,assets,user:{canEdit:async()=>true}})[n]??null};
}
