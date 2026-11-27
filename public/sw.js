/* Offline bundles are explicit, complete and immutable. No API responses,
   cookies or personal progress enter Cache Storage. */
'use strict';
const META='quest-offline-meta-v1',POINTER='/__quest_offline_bundle__',PREFIX='quest-offline-bundle-';
let preparing=null;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
async function bundle(){const response=await(await caches.open(META)).match(POINTER);return response?response.json():null}
async function status(){
 const data=await bundle();if(!data)return {ready:false};
 const cache=await caches.open(data.cache),keys=await cache.keys(),paths=new Set(keys.map(k=>new URL(k.url).pathname));
 return {...data,ready:data.assets.every(a=>paths.has(a.url))};
}
async function prepare(port){
 const response=await fetch('/offline-manifest',{cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('Не удалось получить список файлов.');
 const manifest=await response.json();
 if(!/^[a-f0-9]{64}$/.test(manifest.version)||!Array.isArray(manifest.assets)||manifest.assets.length<10)throw Error('Некорректный список файлов.');
 const previous=await status();
 if(previous.ready&&previous.version===manifest.version)return previous;
 const name=PREFIX+manifest.version+'-'+crypto.randomUUID(),cache=await caches.open(name);
 let completed=0,bytes=0;
 try{
  for(const asset of manifest.assets){
   if(!/^\/(?!\/|api\/)[a-zA-Z0-9./_-]*$/.test(asset.url))throw Error('Некорректный адрес файла.');
   const file=await fetch(asset.url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(90000)});
   if(!file.ok||file.headers.get('X-Quest-Build')!==manifest.version)throw Error('Загрузка прервалась или игра обновилась. Попробуй ещё раз.');
   const data=await file.arrayBuffer();
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
   if(data.byteLength!==asset.bytes||hash!==asset.sha256)throw Error('Файл загружен не полностью. Попробуй ещё раз.');
   // fetch has already decompressed the body. Do not retain transport headers.
   const headers=new Headers(file.headers);headers.delete('Content-Encoding');headers.delete('Content-Length');headers.delete('Set-Cookie');
   await cache.put(asset.url,new Response(data,{headers}));bytes+=data.byteLength;completed++;
   port.postMessage({progress:true,completed,total:manifest.assets.length,bytes,totalBytes:manifest.bytes});
  }
  const data={...manifest,cache:name,downloadedAt:Date.now(),ready:true};
  // Commit the pointer only after every response is verified and persisted.
  await(await caches.open(META)).put(POINTER,Response.json(data));
  // The previous usable bundle remains available until this commit succeeds.
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==name)await caches.delete(key);
  return data;
 }catch(error){await caches.delete(name);throw error}
}
self.addEventListener('message',event=>{
 const port=event.ports[0];if(!port)return;
 event.waitUntil((async()=>{
  try{
   if(event.data?.type==='STATUS')port.postMessage({result:await status()});
   if(event.data?.type==='PREPARE'){
    if(preparing)throw Error('Загрузка уже идёт в другой вкладке.');
    preparing=prepare(port);try{port.postMessage({result:await preparing})}finally{preparing=null}
   }
  }catch(error){port.postMessage({error:error.message||'Не удалось сохранить курс. Проверь свободное место и связь.'})}
 })());
});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/')||['/sw.js','/offline-manifest','/healthz'].includes(url.pathname))return;
 event.respondWith((async()=>{
  const data=await bundle();
  if(data?.assets.some(a=>a.url===url.pathname)){
   const cached=await(await caches.open(data.cache)).match(url.pathname);
   if(cached)return cached;
  }
  return fetch(event.request);
 })());
});
