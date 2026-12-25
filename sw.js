const CACHE_PREFIX='iron-coach-shell-';
const CACHE_VERSION='v51';
const CACHE_NAME=CACHE_PREFIX+CACHE_VERSION;
const APP_SHELL=[
 './','./index.html','./manifest.webmanifest','./coach-engine.js',
 './exercise-media.js','./icons/iron-coach-mark.svg','./icons/iron-coach-192.png',
 './icons/iron-coach-512.png','./icons/iron-coach-maskable-512.png'
];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  // Install atomically: a partially cached shell must never replace a working offline version.
  await cache.addAll(APP_SHELL.map(path=>new Request(path,{cache:'reload'})));
 })());
});
self.addEventListener('message',event=>{
 if(event.data==='SKIP_WAITING')self.skipWaiting();
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  if(request.mode==='navigate'){
   try{
    const response=await fetch(request);
    if(response.ok)cache.put('./index.html',response.clone());
    return response;
   }catch(error){return (await cache.match('./index.html'))||Response.error()}
  }
  try{
   const response=await fetch(request);
   if(response.ok&&url.pathname.startsWith(self.location.pathname.replace(/[^/]*$/,'')))cache.put(request,response.clone());
   return response;
  }catch(error){return (await cache.match(request))||Response.error()}
 })());
});
