/* CHIMROND — chimrond-offline.js v1
   A placer dans le dossier js/ et a inclure dans chaque page :
   - pages a la racine      : <script src="js/chimrond-offline.js"></script>
   - pages dans pages/xxx/  : <script src="../../js/chimrond-offline.js"></script>
   Role v1 : enregistrer le service worker (offline) + manifest + etat connexion.
   Les donnees offline (cache + envoi differe) viendront dans les versions suivantes. */
(function(){
  'use strict';
  var scriptUrl = (document.currentScript && document.currentScript.src) || window.location.href;
  var rootUrl = new URL('../', scriptUrl).href; /* js/ -> racine du site */

  /* Manifest + theme, si la page ne les a pas deja */
  try{
    if(!document.querySelector('link[rel="manifest"]')){
      var l=document.createElement('link'); l.rel='manifest'; l.href=rootUrl+'manifest.json';
      document.head.appendChild(l);
    }
    if(!document.querySelector('meta[name="theme-color"]')){
      var m=document.createElement('meta'); m.name='theme-color'; m.content='#0b2a4a';
      document.head.appendChild(m);
    }
  }catch(e){}

  /* Enregistrement du service worker a la racine */
  if('serviceWorker' in navigator){
    window.addEventListener('load',function(){
      navigator.serviceWorker.register(rootUrl+'sw.js').then(function(reg){
        window.ChimrondOffline.swRegistration = reg;
        /* Nouvelle version disponible : on la laisse s'activer, la page suivante sera a jour */
        reg.addEventListener('updatefound',function(){
          var sw=reg.installing;
          if(!sw)return;
          sw.addEventListener('statechange',function(){
            if(sw.state==='installed' && navigator.serviceWorker.controller){
              window.dispatchEvent(new CustomEvent('chimrond:maj-disponible'));
            }
          });
        });
      }).catch(function(e){ console.warn('Service worker', e); });
    });
  }

  /* Etat de connexion, utilisable par toutes les pages */
  var listeners=[];
  function notify(){
    var online = navigator.onLine;
    listeners.forEach(function(fn){ try{ fn(online); }catch(e){} });
    window.dispatchEvent(new CustomEvent('chimrond:connexion',{detail:{online:online}}));
  }
  window.addEventListener('online',notify);
  window.addEventListener('offline',notify);

  window.ChimrondOffline = {
    version: 1,
    swRegistration: null,
    isOnline: function(){ return navigator.onLine; },
    onConnexionChange: function(fn){ if(typeof fn==='function') listeners.push(fn); }
  };
})();
