'use strict';
const key='gemy-yt-v5';
const core=['./','./index.html','./app.js','./youtube-public.js','./analytics.js','./oauth-config.js','./app.css','./data.json','./manifest.webmanifest','./favicon.ico','./icon-192.png','./icon-512.png','./maskable-192.png','./maskable-512.png','./apple-touch-icon-180.png'];
self.addEventListener('install', e=>e.waitUntil(caches.open(key).then(c=>c.addAll(core))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const name of await caches.keys()){if(['qanaty-studio-v2','gemy-yt-v3','gemy-yt-v4'].includes(name))await caches.delete(name);}await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(key);try{const r=await fetch(e.request);if(r.ok&&core.some(p=>new URL(p,self.registration.scope).href===u.href))await c.put(e.request,r.clone());return r}catch{return await c.match(e.request)||(e.request.mode==='navigate'&&await c.match('./index.html'))||Response.error()}})());
});
