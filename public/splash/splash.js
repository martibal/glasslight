/* Start screen controller. A classic script right after the splash markup, so it runs before the
   game scripts: it sets the caption language, hides the native Android splash once the scene is
   painted, and gives the game window.glSplash.finish() for when it is ready. */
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
  // The native splash (dark screen with the icon) stays until our scene has decoded and painted.
  var base = splash.querySelector('.gs-stage img');
  var hideNative = function () {
    try {
      var p = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SplashScreen;
      if (p) p.hide({ fadeOutDuration: 200 });
    } catch (e) { /* not in the app */ }
  };
  var painted = function () { requestAnimationFrame(function () { requestAnimationFrame(hideNative); }); };
  if (base && base.decode) base.decode().then(painted, painted); else painted();

  var done = false;
  window.glSplash = {
    // Called when the game is ready. Lights that are not on yet come on quickly, then the scene fades.
    finish: function () {
      if (done) return;
      done = true;
      var run = splash.getAnimations ? splash.getAnimations({ subtree: true }) : [];
      var waits = run.filter(function (a) { return a.animationName === 'gsTile' || a.animationName === 'gsFull'; });
      waits.forEach(function (a) { if (a.playState !== 'finished') a.playbackRate = 4; });
      Promise.all(waits.map(function (a) { return a.finished.catch(function () {}); })).then(function () {
        setTimeout(function () {
          splash.classList.add('gs-out');
          setTimeout(function () { splash.hidden = true; splash.innerHTML = ''; }, 650);
        }, 350);
      });
    },
  };
})();
