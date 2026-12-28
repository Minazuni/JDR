// Permet à la voix d'Aldric d'utiliser plusieurs cœurs : ajoute deux en-têtes que GitHub Pages ne sait pas envoyer. Ne garde rien et ne touche pas aux autres sites.
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{const q=e.request;if(q.method!=="GET"||new URL(q.url).origin!==self.location.origin||!(q.mode==="navigate"||["worker","script","sharedworker"].includes(q.destination)))return;
 e.respondWith(fetch(q).then(r=>{if(!r.body||r.type==="opaqueredirect")return r;const h=new Headers(r.headers);h.set("Cross-Origin-Opener-Policy","same-origin");h.set("Cross-Origin-Embedder-Policy","credentialless");h.set("Cross-Origin-Resource-Policy","same-origin");return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})}))});
