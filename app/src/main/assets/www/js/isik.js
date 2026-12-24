// ERKAM — ışık sahnesi: tek bir nokta kümesi önce ay-yıldızı kurar, sonra her adımda yeni bir şekle bürünür.
// Açılış, giriş, kayıt ve tanıtım aynı tuvali paylaşır; ekran değişirken noktalar hiç kaybolmaz.
(function (E) {
  'use strict';
  var $ = E.$, az = matchMedia('(prefers-reduced-motion: reduce)');
  var ADET = 1250, KAFES = 38;
  var tuval, c, ev, en = 0, boy = 0, dpr = 1, kare = 0, once = 0, p = [];
  var merkez = { x: 0, y: 0, b: 190 }, sekil = 'star-crescent', nokta = [], bellek = {};
  var oran = 1, isik = 0, sars = 0, dalga = null, savrul = false, dokunus = null, son = 0;

  // ---------- şekiller ----------
  var YILDIZ = 'M19.78 19.78 4.22 19.78 4.22 4.22 19.78 4.22ZM12 23 1 12 12 1 23 12Z';
  function doldur(x, d) { x.fill(new Path2D(d), 'nonzero'); }
  function cizim(ad) {
    var t = document.createElement('canvas'), x;
    t.width = t.height = 240; x = t.getContext('2d', { willReadFrequently: true }); x.scale(10, 10);
    x.fillStyle = '#fff';
    if (ad === 'muhur') {
      doldur(x, YILDIZ); x.globalCompositeOperation = 'destination-out';
      x.lineWidth = 2.5; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D('M7.4 12.4 10.7 15.6 16.8 9'));
      return [t];
    }
    var d = (window.IKON || {})[ad] || '';
    var a = ad === 'star-crescent' && d.match(/^(M[^M]+Z)\s*(M[^M]+)$/);
    if (!a) { x.fill(new Path2D(d), 'evenodd'); return [t]; }
    doldur(x, a[1]);
    var t2 = document.createElement('canvas'); t2.width = t2.height = 240;
    var x2 = t2.getContext('2d', { willReadFrequently: true }); x2.scale(10, 10); x2.fillStyle = '#fff'; doldur(x2, a[2]);
    return [t, t2];
  }
  // Bal peteği kafesi: noktalar rastgele değil, her şekilde aynı düzende durur.
  function topla(resim, w, h, aralik) {
    var l = [];
    resim.forEach(function (t, k) {
      var v = t.getContext('2d').getImageData(0, 0, t.width, t.height).data;
      for (var y = aralik / 2, s = 0; y < h; y += aralik * .866, s++)
        for (var x = aralik / 2 + (s % 2) * aralik / 2; x < w; x += aralik)
          if (v[((y | 0) * t.width + (x | 0)) * 4 + 3] > 120) l.push({ u: x, v: y, k: k });
    });
    return l;
  }
  function noktalar(ad) {
    if (typeof ad === 'object') {
      var g = Math.min(en - 48, 360), t = document.createElement('canvas'), x = t.getContext('2d', { willReadFrequently: true }), pt = Math.min(150, merkez.b * .74);
      do { x.font = '800 ' + pt + 'px Alexandria,sans-serif'; pt -= 4; } while (x.measureText(ad.yazi).width > g && pt > 20);
      t.width = g; t.height = pt * 1.5; x.font = '800 ' + (pt + 4) + 'px Alexandria,sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(ad.yazi, g / 2, t.height / 2);
      var ar = Math.max(2.7, pt / 14), l;
      do { l = topla([t], t.width, t.height, ar); ar *= 1.05; } while (l.length > ADET - 130);
      l.aralik = ar; l.px = true;
      l.forEach(function (n) { n.u -= g / 2; n.v -= t.height / 2; });
      return l;
    }
    if (bellek[ad]) return bellek[ad];
    var r = cizim(ad), a = 240 / KAFES, q;
    do { q = topla(r, 240, 240, a); a *= 1.05; } while (q.length > ADET - 130);
    q.aralik = a / 240;
    q.forEach(function (n) { n.u = n.u / 240 - .5; n.v = n.v / 240 - .5; });
    return (bellek[ad] = q);
  }

  function toz(o) {
    o.toz = true; o.k = 3; o.r = .5 + Math.random() * .8;
    o.tx = Math.random() * en; o.ty = Math.random() * boy;
  }
  function hedefle() {
    p.forEach(function (o) {
      if (o.toz) return;
      var b = nokta.px ? 1 : merkez.b;
      o.tx = merkez.x + o.n.u * b; o.ty = merkez.y + o.n.v * b;
      o.r = nokta.aralik * b * .37;
    });
  }
  function dagit(ad) {
    sekil = ad; nokta = noktalar(ad);
    var sirali = nokta.slice().sort(function (a, b) { return a.u - b.u; });
    p.sort(function (a, b) { return a.x - b.x; });
    var adim = p.length / sirali.length, i = 0, j = 0;
    p.forEach(function (o, s) {
      if (j < sirali.length && s >= Math.floor(i)) { o.n = sirali[j++]; o.toz = false; o.k = o.n.k; i += adim; }
      else if (!o.toz) toz(o);
    });
    hedefle();
  }

  // ---------- çizim ----------
  var RENK = ['#DDF5EB', '#F0AE4B', '#DDF5EB', '#7FC9AD'];
  function ciz(t) {
    kare = 0;
    if (!tuval || !tuval.isConnected || document.hidden) { once = 0; return; }
    var dt = Math.min(.033, once ? (t - once) / 1000 : .016), hareket = 0, i, o;
    if (once && !dalga && !sars && !savrul && !dokunus && son < t && t - once < 30) { iste(); return; }
    once = t;
    for (i = 0; i < p.length; i++) {
      o = p[i]; o.ox = o.x; o.oy = o.y;
      if (o.bas) {                                   // yağış: süreye bağlı, vuruşa tam yetişir
        var q = (t - o.bas) / o.sure;
        if (q < 0) { continue; }
        if (q >= 1) { o.bas = 0; o.x = o.tx; o.y = o.ty; o.vx = o.vy = 0; }
        else { q = 1 - Math.pow(1 - q, 3); o.x = o.tx; o.y = o.y0 + (o.ty - o.y0) * q; }
        hareket = 1; continue;
      }
      if (savrul) { o.vx *= .985; o.vy *= .985; }
      else if (az.matches) { o.x = o.ox = o.tx; o.y = o.oy = o.ty; o.vx = o.vy = 0; }
      else {
        var hx = o.tx, hy = o.ty;
        if (o.toz) { hx += Math.sin(t / 3100 + o.f) * 9; hy += Math.cos(t / 2700 + o.f * 2) * 9; }
        o.vx += ((hx - o.x) * o.s - o.vx * o.d) * dt; o.vy += ((hy - o.y) * o.s - o.vy * o.d) * dt;
        if (dokunus) {
          var ax = o.x - dokunus.x, ay = o.y - dokunus.y, m = ax * ax + ay * ay;
          if (m < 4900 && m > 1) { m = Math.sqrt(m); var g = (70 - m) * 70 * dt; o.vx += ax / m * g; o.vy += ay / m * g; }
        }
      }
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (!o.toz && Math.abs(o.vx) + Math.abs(o.vy) > 6) hareket = 1;
    }
    if (hareket) son = t + 200;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, en, boy);
    if (sars) { var gecen = t - sars; if (gecen > 420) sars = 0; else c.translate(Math.sin(gecen / 26) * 9 * (1 - gecen / 420), 0); }
    isik = Math.max(0, isik - dt * 2.2);
    if (dalga) {
      var y = (t - dalga) / 620;
      if (y >= 1) dalga = null;
      else { c.beginPath(); c.arc(merkez.x, merkez.y, merkez.b * (.45 + (1 - Math.pow(1 - y, 3)) * 1.5), 0, 6.3); c.strokeStyle = RENK[1]; c.globalAlpha = .5 * (1 - y); c.lineWidth = 1.5; c.stroke(); }
    }
    var iz = new Path2D(), izVar = false, faz = t / 900;
    for (var kat = 0; kat < 4; kat++) {
      var yol = new Path2D();
      for (i = 0; i < p.length; i++) {
        o = p[i];
        if (o.bas && t < o.bas) continue;
        var sonuk = !o.toz && oran < 1 && (nokta.px ? .5 : .5) - o.n.v > oran;
        if ((sonuk ? 2 : o.k) !== kat) continue;
        var r = o.r;
        if (!o.toz) r *= sonuk ? .62 : .9 + .16 * Math.sin((o.n.u * 5 - o.n.v * 3) * (nokta.px ? .008 : 1) - faz) + (o.k === 1 ? isik * .35 : 0);
        var hx2 = o.x - o.ox, hy2 = o.y - o.oy;
        if (!o.toz && hx2 * hx2 + hy2 * hy2 > 20) { iz.moveTo(o.x, o.y); iz.lineTo(o.x - hx2 * 1.7, o.y - hy2 * 1.7); izVar = true; }
        if (r < .85) yol.rect(o.x - r, o.y - r, r * 2, r * 2);
        else { yol.moveTo(o.x + r, o.y); yol.arc(o.x, o.y, r, 0, 6.3); }
      }
      c.globalAlpha = kat === 2 ? .2 : kat === 3 ? .26 : 1; c.fillStyle = RENK[kat]; c.fill(yol);
    }
    if (izVar) { c.globalAlpha = .28; c.strokeStyle = RENK[3]; c.lineWidth = Math.max(1, nokta.aralik * (nokta.px ? 1 : merkez.b) * .5); c.lineCap = 'round'; c.stroke(iz); }
    c.globalAlpha = 1;
    if (az.matches && !hareket && !dalga && !sars) return;
    if (!hareket && document.activeElement && document.activeElement.matches('input')) { setTimeout(iste, 250); return; }
    iste();
  }
  function iste() { if (!kare) kare = requestAnimationFrame(ciz); }

  function olc(zorla) {
    if (!ev) return;
    var w = ev.clientWidth, h = ev.clientHeight;
    if (!w || !h || (!zorla && w === en && h <= boy)) return;       // klavye açılınca tuval küçülmez
    en = w; boy = Math.max(h, w === en && !zorla ? boy : h);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    tuval.width = en * dpr; tuval.height = boy * dpr; tuval.style.width = en + 'px'; tuval.style.height = boy + 'px';
    p.forEach(function (o) { if (o.toz) toz(o); });
    iste();
  }
  function konum(o) { var r = tuval.getBoundingClientRect(), n = o.touches ? o.touches[0] : o; dokunus = { x: n.clientX - r.left, y: n.clientY - r.top }; iste(); }

  var S = E.sahne = {
    // Tuvali yeni ekrana taşır; noktalar yerini korur.
    tasi: function (kap) {
      if (!tuval) {
        tuval = document.createElement('canvas'); tuval.className = 'isik'; tuval.setAttribute('aria-hidden', 'true');
        c = tuval.getContext('2d');
      }
      savrul = false; tuval.style.opacity = tuval.style.transform = '';
      ev = kap; kap.insertBefore(tuval, kap.firstChild); olc(!en);
      if (!p.length) for (var i = 0; i < ADET; i++) {
        var o = { x: 0, y: 0, vx: 0, vy: 0, f: Math.random() * 6.3, s: 95 + Math.random() * 75 };
        o.d = 2 * Math.sqrt(o.s) * .86; toz(o); o.x = o.tx; o.y = o.ty; p.push(o);
      }
      if (!kap._dok) {
        kap._dok = true;
        kap.addEventListener('touchstart', konum, { passive: true }); kap.addEventListener('touchmove', konum, { passive: true });
        ['touchend', 'touchcancel'].forEach(function (a) { kap.addEventListener(a, function () { dokunus = null; }, { passive: true }); });
      }
      iste(); return S;
    },
    burada: function (kap) { return !!tuval && tuval.parentNode === kap; },
    en: function () { return en; }, boy: function () { return boy; },
    yer: function (x, y, b) { merkez = { x: x, y: y, b: b || merkez.b }; if (p.length && nokta.length) hedefle(); iste(); return S; },
    bicim: function (ad) {
      if (JSON.stringify(ad) === JSON.stringify(sekil) && nokta.length) return S;
      dagit(ad); son = performance.now() + 900; iste(); return S;
    },
    // Dikey akan noktalar tam 700. milisaniyede kilitlenir (ses vuruşuyla aynı an).
    yagdir: function () {
      dagit(sekil);
      var t = performance.now();
      if (!az.matches) p.forEach(function (o) {
        if (o.toz) { o.x = o.tx; o.y = o.ty; return; }
        o.bas = t + Math.random() * 270; o.sure = t + 700 - o.bas; o.y0 = o.ty - boy * (.35 + Math.random() * .75); o.x = o.tx; o.y = o.y0; o.vx = o.vy = 0;
      });
      iste(); return S;
    },
    oran: function (n) { oran = n; iste(); return S; },
    vur: function () {
      isik = 1;
      if (az.matches) return S;
      dalga = performance.now();
      p.forEach(function (o) {
        var x = o.x - merkez.x, y = o.y - merkez.y, m = Math.max(12, Math.hypot(x, y)), g = Math.min(230, 13000 / m) * (o.toz ? .6 : 1);
        o.bas = 0; o.vx += x / m * g; o.vy += y / m * g;
      });
      iste(); return S;
    },
    sars: function () { if (!az.matches) sars = performance.now(); iste(); },
    kay: function (y) { if (tuval) tuval.style.transform = y ? 'translateY(' + -y + 'px)' : ''; },
    // Noktalar ekrandan dışarı saçılır, arkadaki akış görünür.
    sac: function () {
      savrul = true;
      p.forEach(function (o) {
        var x = o.x - merkez.x || 1, y = o.y - merkez.y || 1, m = Math.hypot(x, y), g = 260 + Math.random() * 900;
        o.bas = 0; o.vx = x / m * g; o.vy = y / m * g;
      });
      iste();
    },
    birak: function () { if (tuval) tuval.remove(); ev = null; dokunus = null; oran = 1; sekil = 'star-crescent'; nokta = []; p = []; en = boy = 0; }
  };
  addEventListener('resize', function () { olc(false); });
  document.addEventListener('visibilitychange', iste);

  // ---------- şifre çözülür gibi yerine oturan yazı ----------
  var HARF = 'ABCDEFGHKLMNPRSTVYZ0123456789#/+<>=';
  E.cozul = function (el, metin, gecikme) {
    el.setAttribute('aria-label', metin);
    el.innerHTML = metin.split('').map(function (h) { return '<span aria-hidden="true">' + E.esc(h) + '</span>'; }).join('');
    if (az.matches) return;
    var l = [].slice.call(el.children);
    l.forEach(function (s) { s.style.width = s.getBoundingClientRect().width + 'px'; });
    var bas = performance.now() + (gecikme || 0);
    l.forEach(function (s) { s.style.opacity = 0; });
    var z = setInterval(function () {
      var t = performance.now() - bas, bitti = true;
      if (!el.isConnected) { clearInterval(z); return; }
      l.forEach(function (s, i) {
        var y = t - i * 70;
        if (y < 0) { bitti = false; return; }
        s.style.opacity = 1;
        if (y > 330) { if (s.textContent !== metin[i]) s.textContent = metin[i]; s.style.color = ''; return; }
        bitti = false; s.style.color = 'var(--kandil)'; s.textContent = HARF[Math.random() * HARF.length | 0];
      });
      if (bitti) clearInterval(z);
    }, 42);
  };

  // ---------- açılış ve ekranlar arası geçiş ----------
  // Tek açılış sesi. Dosya eklenince buraya yolu yazılır; boşken açılış sessizdir.
  E.acilisSesi = '';
  var calindi = false;
  function ses() {
    if (calindi || !E.acilisSesi || E.tercih('acilis-ses') === 'kapali') return;
    calindi = true;
    try {
      if (window.Android && Android.sesAcik && !Android.sesAcik()) return;
      var s = new Audio(E.acilisSesi), v = .7; s.volume = v;
      s.play().then(function () {
        setTimeout(function () {
          var z = setInterval(function () { v -= .05; if (v <= 0) { clearInterval(z); s.pause(); } else s.volume = v; }, 40);
        }, 2600);
      }).catch(function () { /* cihaz izin vermedi */ });
    } catch (e) { /* ses açılışı asla durdurmaz */ }
  }
  var perde = null, bekleyen = null;
  // Sahneyi isteyen ekran: açılış sürüyorsa bitmesini bekler.
  E.sahneIste = function (f) { if (perde) bekleyen = f; else f(); };
  E.gecisPerdesi = function (ilk) {
    if (perde) return;
    var a = $('#acilis'), bas = performance.now(), izle, zaman;
    perde = document.createElement('div'); perde.className = 'acilis-isik';
    perde.innerHTML = '<strong></strong><small>Meclise bağlanılıyor</small>';
    $('#uyg').appendChild(perde); a.classList.add('bekliyor');
    S.tasi(perde);
    S.oran(1).bicim('star-crescent').yer(S.en() / 2, S.boy() * .42, Math.min(190, S.en() * .48));
    $('strong', perde).style.top = $('small', perde).style.top = '';
    perde.style.setProperty('--alt', S.boy() * .42 + Math.min(190, S.en() * .48) / 2 + 26 + 'px');
    if (ilk) {
      S.yagdir(); ses();
      setTimeout(function () { S.vur(); }, az.matches ? 0 : 700);
      E.cozul($('strong', perde), 'ERKAM', 640);
    } else $('strong', perde).textContent = 'ERKAM';
    function kaldir() { if (izle) izle.disconnect(); clearTimeout(zaman); a.classList.remove('bekliyor'); if (perde) { perde.remove(); perde = null; } }
    zaman = setTimeout(function () { kaldir(); S.birak(); if (bekleyen) { var f = bekleyen; bekleyen = null; f(); } }, 12000);
    function bak() {
      if (!a.hidden && !a.querySelector('button')) return;
      izle.disconnect(); clearTimeout(zaman);
      setTimeout(function () {
        if (!perde) return;
        if (bekleyen) { var f = bekleyen; bekleyen = null; var eski = perde; perde = null; a.classList.remove('bekliyor'); f(); eski.remove(); return; }
        var logo = $('.marka svg');
        if (!a.hidden || !logo || !logo.clientWidth) { kaldir(); S.birak(); return; }
        var r = logo.getBoundingClientRect(), k = perde.getBoundingClientRect();
        S.yer(r.left - k.left + r.width / 2, r.top - k.top + r.height / 2, r.width);
        perde.classList.add('gidiyor');
        setTimeout(function () { kaldir(); S.birak(); }, az.matches ? 120 : 480);
      }, Math.max(0, (ilk ? 1500 : 500) - (performance.now() - bas)));
    }
    izle = new MutationObserver(bak);
    izle.observe(a, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    if (a.hidden) bak();
  };
  E.acilisIsigi = function () { E.gecisPerdesi(true); };
  // Tanıtım bitince: noktalar saçılır, altından Şûra görünür.
  E.sahneSac = function () {
    var k = document.createElement('div'); k.className = 'acilis-isik'; $('#uyg').appendChild(k);
    S.tasi(k); S.sac();
    requestAnimationFrame(function () { requestAnimationFrame(function () { k.classList.add('gidiyor'); }); });
    setTimeout(function () { k.remove(); S.birak(); }, az.matches ? 120 : 620);
  };

  // ---------- parmakla çevrilen seçici ----------
  E.tekerlek = function (kap, ad, liste, degisti) {
    var el = document.createElement('div'), SAT = 40, secili = 0, z = 0;
    el.className = 'tkr'; el.tabIndex = 0; el.setAttribute('role', 'spinbutton'); el.setAttribute('aria-label', ad);
    el.innerHTML = '<div class="tkr-l"><b class="bos sec">' + ad + '</b>' + liste.map(function (o) { return '<b>' + o[1] + '</b>'; }).join('') + '</div>';
    var satir = el.firstChild.children;
    function anons() { el.setAttribute('aria-valuetext', secili ? satir[secili].textContent : 'Seçilmedi'); }
    function git(i, ani) { el.scrollTo({ top: Math.max(0, Math.min(liste.length, i)) * SAT, behavior: ani || az.matches ? 'auto' : 'smooth' }); }
    function egri() {
      z = 0;
      var yer = el.scrollTop / SAT, i = Math.max(0, Math.min(liste.length, Math.round(yer)));
      for (var n = Math.max(0, i - 4); n <= Math.min(liste.length, i + 4); n++) {
        var f = n - yer, m = Math.min(1, Math.abs(f) / 2.6);
        satir[n].style.transform = 'perspective(320px) rotateX(' + (-f * 21).toFixed(1) + 'deg) scale(' + (1 - m * .12).toFixed(3) + ')';
        satir[n].style.opacity = (1 - m * .74).toFixed(2);
      }
      if (i !== secili) {
        satir[secili].classList.remove('sec'); secili = i; satir[i].classList.add('sec');
        E.dokun('hafif'); anons(); degisti();
      }
    }
    el.addEventListener('scroll', function () { if (!z) z = requestAnimationFrame(egri); }, { passive: true });
    el.addEventListener('click', function (o) { var b = o.target.closest('b'); if (b) git([].indexOf.call(satir, b)); });
    el.addEventListener('keydown', function (o) { var y = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[o.key]; if (y) { o.preventDefault(); git(secili + y); } });
    kap.appendChild(el); anons(); requestAnimationFrame(egri);
    return { el: el, deger: function () { return secili ? liste[secili - 1][0] : 0; },
      sec: function (d) { for (var i = 0; i < liste.length; i++) if (liste[i][0] === d) { git(i + 1, true); egri(); } } };
  };
})(window.E);
