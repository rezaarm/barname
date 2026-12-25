const C='gymlogx-v119',P='gymlogx-';
const F=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./data/exercises_app.json','./images/avatars/male.png','./images/avatars/female.png'];
const SCOPE=new URL('./',self.location).pathname;
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const timeout=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),ms))]);
const mine=u=>{const p=new URL(u).pathname;return p===SCOPE||p===SCOPE+'index.html'};
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  if(req.mode==='navigate'){
    if(!mine(req.url))return;
    e.respondWith(timeout(fetch(req,{cache:'no-store'}),3500).then(r=>{
      if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put('./index.html',cp))}
      return r;
    }).catch(()=>caches.match('./index.html',{cacheName:C})));
    return;
  }
  const p=new URL(req.url).pathname;if(!p.startsWith(SCOPE))return;
  const rel=p.slice(SCOPE.length);
  // images: cache-first (they never change for a given name)
  if(rel.startsWith('images/')){
    e.respondWith(caches.open(C).then(async c=>{
      const hit=await c.match(req,{ignoreSearch:true});if(hit)return hit;
      const r=await fetch(req);if(r.ok)c.put(req,r.clone());return r;
    }));
    return;
  }
  if(rel.includes('/')&&!rel.startsWith('data/'))return;
  // everything else in this app: stale-while-revalidate, no HTML fallback for sub-resources
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(req,{ignoreSearch:true});
    const net=fetch(req).then(r=>{if(r.ok)c.put(req,r.clone());return r}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    const r=await net;return r||new Response('',{status:504});
  }));
});
