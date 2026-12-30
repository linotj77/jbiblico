const VERSAO='ae3482dc68'; /* atualizada por: python3 fontes/versao.py */
/* Guarda o jogo no aparelho para abrir sem internet. A versão nova entra na abertura seguinte. */
const NOME='sabe-dizer-'+VERSAO,ARQ=['./','app.js','perguntas.json','mqtt.min.js','manifest.webmanifest','letras/figtree.woff2','letras/young-serif.woff2','icones/192.png'];
const RAIZ=new URL('./',self.location).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(NOME).then(c=>c.addAll(ARQ.map(a=>new Request(a,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(n=>n.startsWith('sabe-dizer-')&&n!==NOME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(RAIZ))return;
  const casa=e.request.mode==='navigate'&&(u.pathname===new URL(RAIZ).pathname||u.pathname.endsWith('/index.html'));
  e.respondWith(caches.open(NOME).then(c=>c.match(casa?RAIZ:e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
