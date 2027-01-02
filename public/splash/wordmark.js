/* The LumiLit wordmark (approved 2.1.2027). A classic script right after splash.js, so the start
   screen gets its title before the game scripts load. It also replaces the title of the welcome
   dialog (102-glWelcomeV3Module.js) when that opens. Styles in wordmark.css.
   The light spreads at an even pace: each dot fades up over 1.1 s, and from it the light fills its
   half of the word over 1.9 s with an ease in and out. With reduced motion the word is lit at once. */
(function () {
  'use strict';
  var quiet = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var K = 100 / 150; // the approved tempo, faster than the draft's normal
  var ease = function (x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };

  function part(t) {
    var dk = '', plain = '';
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      dk += c === 'i' ? '<span class="llI">\u0131</span>' : c;
      plain += c === 'i' ? '<span style="display:inline-block">\u0131</span>' : c;
    }
    return '<span class="llPart"><span class="llShadow"></span><span class="llSpill"></span><span class="llDk">' + dk +
      '</span><span class="llBl" aria-hidden="true">' + plain + '</span><span class="llLt" aria-hidden="true">' + plain + '</span></span>';
  }
  function build(host) {
    host.innerHTML = '<span class="llMark" role="img" aria-label="LumiLit"><span class="llWord" aria-hidden="true">' + part('Lumi') + part('Lit') + '</span></span>';
    return host.querySelector('.llMark');
  }

  // The dot sits over the dotless i, measured from the font itself: stem width and the top of the
  // glyph. The light source of each half is that dot.
  var cv = null;
  function place(m) {
    if (!m.getClientRects().length) return false;
    cv = cv || document.createElement('canvas').getContext('2d');
    var parts = m.querySelectorAll('.llPart');
    for (var n = 0; n < parts.length; n++) {
      var p = parts[n], ii = p.querySelector('.llI');
      if (!ii) continue;
      var cs = getComputedStyle(ii), fs = parseFloat(cs.fontSize);
      cv.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      var me = cv.measureText('\u0131');
      var pr = ii.querySelector('b');
      if (!pr) { pr = document.createElement('b'); pr.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; ii.appendChild(pr); }
      var top = pr.offsetTop - me.actualBoundingBoxAscent, stem = me.actualBoundingBoxRight + me.actualBoundingBoxLeft;
      var ds = Math.min(Math.max(stem * 1.22, fs * 0.075), fs * 0.1), gap = fs * 0.07 + ds * 0.12;
      var dl = (me.actualBoundingBoxRight - me.actualBoundingBoxLeft) / 2 - ds / 2, dt = top - gap - ds;
      ii.style.setProperty('--ds', ds + 'px'); ii.style.setProperty('--dt', dt + 'px'); ii.style.setProperty('--dl', dl + 'px');
      var dk = p.querySelector('.llDk'), lx = dk.offsetLeft + ii.offsetLeft + dl + ds / 2, ly = dk.offsetTop + ii.offsetTop + dt + ds / 2;
      p.style.setProperty('--lx', lx + 'px'); p.style.setProperty('--ly', ly + 'px');
      p.dataset.max = String(Math.max(lx, p.offsetWidth - lx) / fs + 1.6);
    }
    return true;
  }
  function spread(p, dur) {
    var max = +p.dataset.max || 6;
    if (!dur) { p.style.setProperty('--r', max + 'em'); p.style.setProperty('--sp', '1'); return; }
    var t0 = performance.now();
    var step = function (now) {
      if (!p.isConnected) return;
      var x = Math.min(1, (now - t0) / dur), e = ease(x);
      p.style.setProperty('--r', (-2.2 + (max + 2.2) * e) + 'em');
      p.style.setProperty('--sp', Math.min(1, e * 1.1).toFixed(3));
      if (x < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function light(m, delay) {
    place(m);
    var ps = m.querySelectorAll('.llPart'), is = m.querySelectorAll('.llI'), k = quiet() ? 0 : K;
    if (!k) m.classList.add('llStill');
    for (var i = 0; i < is.length; i++) is[i].style.setProperty('--dotT', 1.6 * K + 's');
    var at = function (ms, f) { setTimeout(f, (k ? delay : 0) + ms * k); };
    at(0, function () { is[0].classList.add('on'); });
    at(700, function () { spread(ps[0], 2800 * k); });
    at(2300, function () { is[1].classList.add('on'); });
    at(3000, function () { spread(ps[1], 2800 * k); });
  }
  var fontReady = function () {
    return document.fonts && document.fonts.load ? document.fonts.load('300 60px GLLogo').catch(function () {}) : Promise.resolve();
  };
  // for other screens (src/menu/homeLook.ts): build a wordmark into a host and light it
  window.GLWordmark = { build: build, light: function (m, delay) { fontReady().then(function () { light(m, delay || 0); }); }, place: place };
  window.addEventListener('resize', function () {
    var ms = document.querySelectorAll('.llMark');
    for (var i = 0; i < ms.length; i++) place(ms[i]);
  });

  // Start screen: the word appears with the scene and lights while the lantern does.
  var splash = document.getElementById('glIntroSplash');
  if (splash) {
    var h = document.createElement('div');
    h.className = 'llSplash';
    splash.appendChild(h);
    var m = build(h);
    var start = function () { fontReady().then(function () { h.classList.add('in'); light(m, 400); }); };
    if (splash.classList.contains('gs-go')) start();
    else new MutationObserver(function (_, o) { if (splash.classList.contains('gs-go')) { o.disconnect(); start(); } }).observe(splash, { attributes: true, attributeFilter: ['class'] });
  }

  // Welcome dialog: its title is rebuilt each time it opens.
  var done = typeof WeakSet === 'function' ? new WeakSet() : null;
  var watch = function () {
    new MutationObserver(function () {
      var t = document.querySelector('#glWelcomeV3 h1.wvLogo');
      if (!t || !done || done.has(t)) return;
      done.add(t);
      t.classList.add('llHost');
      var w = build(t);
      fontReady().then(function () { requestAnimationFrame(function () { light(w, 350); }); });
    }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
})();
