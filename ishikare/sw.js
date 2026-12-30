// Only the public list is available offline. Do not cache image requests,
// search terms, other paths on the same host or external sources.
const catalogue = 'ishikare-catalogue-v1';
const assets = new Set(['./','index.html','data.json'].map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(catalogue);
  await cache.addAll([...assets]);
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  const address=new URL(req.url);address.hash='';
  if(req.method!=='GET'||!assets.has(address.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(catalogue).catch(()=>null);
    try{
      const response=await fetch(req);
      if(cache&&response.ok&&!response.redirected)
        await cache.put(req,response.clone()).catch(()=>{});
      return response;
    }catch(error){
      const copy=cache&&await cache.match(req);
      if(copy)return copy;
      throw error;
    }
  })());
});
