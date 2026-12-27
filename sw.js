// Cache only the application shell. Personal data and Firebase never enter Cache Storage.
const prefix='lifeos-shell-'+self.registration.scope+'-';
const cacheName=prefix+'daily1';
const home=new URL('index.html',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  const response=await fetch(home,{cache:'reload'});
  if(!response.ok)throw Error('Missing index');
  const html=await response.clone().text();
  const paths=[...html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css)\?v=\w+)"/g)].map(m=>m[1]);
  if(!paths.includes('sync.js?v=daily1'))throw Error('Release mismatch');
  await cache.addAll(paths.map(p=>new Request(new URL(p,home),{cache:'reload'})));
  await cache.put(home,response);
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const r=event.request,url=new URL(r.url);
  if(r.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
  const page=[self.registration.scope,home].includes(url.origin+url.pathname);
  if(!page&&!/\.(css|js)$/.test(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    if(page){
      try{
        const response=await fetch(r,{cache:'no-cache'});
        if(response.ok)return response;
      }catch{}
      return await cache.match(home)||Response.error();
    }
    return await cache.match(r)||fetch(r);
  })());
});
