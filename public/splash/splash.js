/* Start screen controller. A classic script right after the splash markup, so it runs before the
   game scripts.
   - Sets the caption language.
   - Waits until every layer is decoded, then starts the animation (.gs-go) and hides the native
     Android splash, so the scene appears complete and does not stutter while images decode.
   - window.glSplash.finish() is called by the game when it is ready. The scene always plays to the
     end (all lights on and the glow settled) before it fades to the menu, so a fast phone still
     gets the whole moment. */
(function () {
  'use strict';
  var splash = document.getElementById('glIntroSplash');
  if (!splash) return;
  var lang = (navigator.language || 'nb').toLowerCase();
  if (!/^(nb|nn|no)\b/.test(lang)) {
    var cap = splash.querySelector('.gs-cap');
    if (cap) cap.textContent = 'Lighting the lanterns';
    splash.setAttribute('aria-label', 'Lighting the lanterns');
  }
  var hideNative = function () {
    try {
      var p = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SplashScreen;
      if (p) p.hide({ fadeOutDuration: 250 });
    } catch (e) { /* not in the app */ }
  };
  var started = false, startWaiters = [];
  var go = function () {
    if (started) return;
    started = true;
    splash.classList.add('gs-go');
    requestAnimationFrame(function () { requestAnimationFrame(hideNative); });
    startWaiters.forEach(function (f) { f(); });
  };
  var imgs = Array.prototype.slice.call(splash.querySelectorAll('img'));
  Promise.all(imgs.map(function (im) { return im.decode ? im.decode().catch(function () {}) : null; })).then(go);
  setTimeout(go, 2500); // never wait longer than this for the images

  var tiles = splash.querySelector('.gs-tiles'), full = splash.querySelector('.gs-full');
  var settled = new Promise(function (resolve) {
    if (!full) return resolve();
    var end = function () { if (tiles) tiles.classList.add('gs-done'); resolve(); };
    full.addEventListener('animationend', end, { once: true });
    startWaiters.push(function () { setTimeout(end, 6000); }); // safety net if no animation event comes
  });

  var done = false;
  window.glSplash = {
    finish: function () {
      if (done) return;
      done = true;
      var after = function () {
        settled.then(function () {
          setTimeout(function () {
            splash.classList.add('gs-out');
            setTimeout(function () { splash.hidden = true; splash.innerHTML = ''; }, 650);
          }, 500);
        });
      };
      if (started) after(); else startWaiters.push(after);
    },
  };
})();
