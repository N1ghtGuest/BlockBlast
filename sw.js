'use strict';
const VERSION='v009.2';
const PREFIX='blockblast:'+self.registration.scope+':';
const CACHE=PREFIX+VERSION;
const base=self.registration.scope;
const assets=['index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
const urls=assets.map(x=>new URL(x,base).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const responses=await Promise.all(urls.map(url=>fetch(url,{cache:'reload'})));
  if(responses.some(r=>!r.ok)) throw Error('Incomplete release');
  if(!(await responses[0].clone().text()).includes('name="app-version" content="'+VERSION+'"')) throw Error('Release mismatch');
  const cache=await caches.open(CACHE);
  await Promise.all(responses.map((r,i)=>cache.put(urls[i],r)));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()) if(name.startsWith(PREFIX)&&name!==CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{
  if(event.data==='ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(!url.href.startsWith(base))return;
  const path=url.origin+url.pathname;
  const isEntry=path===base||path===urls[0];
  if(!isEntry&&!urls.includes(path))return;
  const key=isEntry?urls[0]:path;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(key);
    return cached||fetch(event.request);
  })());
});
