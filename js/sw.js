// CHIMROND SW v3 - force nettoyage ancien cache
// v3 : ajout paie.html + rh.html + entreprise.html (Offline Paie)
var CACHE = 'chimrond-v3';
var FILES = [
  './',
  'index.html',
  'paie.html',
  'rh.html',
  'entreprise.html',
  'cheques-fournisseurs.html',
  'cheques-clients.html',
  'fournisseurs.html',
  'clients.html',
  'produits.html',
  'supabase-config.js',
  'manifest.json'
];
self.addEventListener('install', function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(FILES); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k !== CACHE) return caches.delete(k);
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(function(res){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      return res;
    }).catch(function(){ return caches.match(e.request); })
  );
});
