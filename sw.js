// CHIMROND SW v12 - offline + notifications push - offline pages, Espace Client, session persistante, HTML avec ou sans .html
var CACHE = 'chimrond-v12';
var SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';

var FILES = [
  './',
  './index.html',
  './index',
  './login.html',
  './login',
  './dashboard.html',
  './nouveau-mot-de-passe.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png',
  './pages/ventes/ventes.html',
  './pages/ventes/clients.html',
  './pages/ventes/factures-clients.html',
  './pages/ventes/bons-livraison.html',
  './pages/ventes/devis.html',
  './pages/achats/achats.html',
  './pages/achats/factures-fournisseurs.html',
  './pages/achats/fournisseurs.html',
  './pages/produits/produits-stock.html',
  './pages/produits/produits-stock',
  './pages/banque/banque-caisse.html',
  './pages/banque/cheques-clients.html',
  './pages/banque/cheques-fournisseurs.html',
  './pages/banque/controle-caisses.html',
  './pages/banque/impression-cheque.html',
  './pages/distributeur/distributeur.html',
  './pages/clients/espace-client.html',
  './pages/production/production.html',
  './pages/comptabilite/comptabilite.html',
  './pages/comptabilite/entreprise.html',
  './pages/parametres/parametres.html',
  './pages/systeme/utilisateurs.html',
  './pages/systeme/diagnostique.html',
  './pages/rh/rh.html',
  './pages/rh/paie.html',
  SUPABASE_CDN
];

self.addEventListener('install', function(e){
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(function(cache){
      return Promise.all(FILES.map(function(url){
        var req = new Request(url, { cache: 'reload' });
        return cache.add(req).catch(function(){});
      }));
    })
  );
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

function htmlCandidates(url){
  var p = url.pathname;
  var list = [url.href.split('?')[0], url.origin + p];
  if(p.endsWith('/')) list.push(url.origin + p + 'index.html');
  if(/\.html$/i.test(p)) list.push(url.origin + p.replace(/\.html$/i, ''));
  else if(!/\.[a-z0-9]+$/i.test(p)) list.push(url.origin + p + '.html');
  return list.filter(function(u, i){ return list.indexOf(u) === i; });
}

function matchHtml(url){
  var list = htmlCandidates(url);
  var chain = Promise.resolve(null);
  list.forEach(function(u){
    chain = chain.then(function(found){
      return found || caches.match(u, { ignoreSearch: true });
    });
  });
  return chain;
}

function cachePut(request, response){
  if(!response || response.status !== 200) return;
  var copy = response.clone();
  caches.open(CACHE).then(function(cache){
    cache.put(request, copy).catch(function(){});
  });
}

function cachePutHtml(request, response){
  if(!response || response.status !== 200) return;
  var urls = htmlCandidates(new URL(request.url));
  var copies = urls.map(function(){ return response.clone(); });
  caches.open(CACHE).then(function(cache){
    urls.forEach(function(u, i){
      cache.put(u, copies[i]).catch(function(){});
    });
  });
}

function offlinePage(){
  var home = self.registration.scope + 'index.html';
  var html = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>CHIMROND - Hors ligne</title></head>' +
    '<body style="font-family:Arial,sans-serif;padding:24px;line-height:1.5">' +
    '<h2>Hors ligne</h2>' +
    '<p>Cette page n\'est pas encore enregistrée sur cet appareil.</p>' +
    '<p>Reconnectez-vous une fois, ouvrez la page en ligne, puis réessayez hors ligne.</p>' +
    '<p><a href="' + home + '">Retour à l\'accueil</a></p>' +
    '</body></html>';
  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  if(e.request.headers.get('range')) return;

  var url = new URL(e.request.url);
  if(url.hostname.indexOf('supabase.co') !== -1) return;

  var isSupabaseLib = url.href === SUPABASE_CDN;
  var isCdn = url.hostname === 'cdn.jsdelivr.net' ||
              url.hostname === 'fonts.googleapis.com' ||
              url.hostname === 'fonts.gstatic.com';

  if(isSupabaseLib || isCdn){
    e.respondWith(
      caches.match(e.request, { ignoreSearch: true }).then(function(cached){
        var network = fetch(e.request).then(function(res){
          cachePut(e.request, res);
          return res;
        }).catch(function(){ return cached; });
        return cached || network;
      })
    );
    return;
  }

  if(url.origin !== self.location.origin) return;

  var isNavigation = e.request.mode === 'navigate';
  var isHtml = isNavigation || /\.html$/i.test(url.pathname) ||
               url.pathname.endsWith('/') ||
               !/\.[a-z0-9]+$/i.test(url.pathname);

  if(isHtml){
    if(!self.navigator.onLine){
      e.respondWith(matchHtml(url).then(function(cached){
        return cached || offlinePage();
      }));
      return;
    }
    var networkFetch = fetch(e.request).then(function(res){
      cachePutHtml(e.request, res);
      return res;
    }).catch(function(){ return null; });
    var timeout = new Promise(function(resolve){
      setTimeout(function(){ resolve(null); }, 800);
    });
    e.respondWith(
      Promise.race([networkFetch, timeout]).then(function(res){
        if(res) return res;
        return matchHtml(url).then(function(cached){
          return cached || networkFetch.then(function(r){
            return r || offlinePage();
          });
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function(cached){
      var network = fetch(e.request).then(function(res){
        cachePut(e.request, res);
        return res;
      }).catch(function(){ return cached; });
      return cached || network;
    })
  );
});

/* ---------- Notifications push (WhatsApp-like) ---------- */
self.addEventListener('push', function(e){
  var data = {};
  try{ data = e.data ? e.data.json() : {}; }
  catch(err){ data = { body: e.data ? e.data.text() : '' }; }
  var title = data.title || 'CHIMROND';
  var options = {
    body: data.body || 'Nouvelle notification',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: data.tag || 'chimrond',
    renotify: true,
    data: { url: data.url || 'index.html' }
  };
  e.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || 'index.html';
  var target = new URL(url, self.registration.scope).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list){
      for(var i = 0; i < list.length; i++){
        var c = list[i];
        if(c.url.indexOf(self.registration.scope) === 0 && 'focus' in c){
          if('navigate' in c) c.navigate(target).catch(function(){});
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
