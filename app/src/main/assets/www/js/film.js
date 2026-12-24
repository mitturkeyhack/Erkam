// ERKAM — 3B giriş filminin yöneticisi.
// Film dosyaları (js/film-veri.js, js/film3b.js) yalnız kayıt sonundaki ahit adımında yüklenir ve arka planda ısınır.
// WebGL2 yoksa, cihaz yavaşsa ya da hazırlık yetişmezse null döner; o zaman nokta filmi (isik.js) oynar.
(function (E) {
  'use strict';
  var EN_COK = 1.7, EN_AZ = .8, soz = null, api = null, tuval = null, oran = 1, oynuyor = false, tur = 0, kabuk = null, logo = null;
  function bekle(ms) { return new Promise(function (t) { setTimeout(t, ms); }); }
  E.betik = E.betik || function (yol) {
    return new Promise(function (tamam, hata) { var s = document.createElement('script'); s.src = yol; s.onload = tamam; s.onerror = hata; document.head.appendChild(s); });
  };
  function uygun() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || typeof DecompressionStream === 'undefined' || (navigator.deviceMemory || 4) < 3) return false;
    var c = document.createElement('canvas'), g = c.getContext('webgl2', { failIfMajorPerformanceCaveat: !E.film3bDene }), k;
    k = !!g && !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')) && g.getParameter(g.MAX_TEXTURE_SIZE) >= 4096;
    if (g && (g = g.getExtension('WEBGL_lose_context'))) g.loseContext();
    return k;
  }
  function boyutla() { var u = document.getElementById('uyg'); api.boyut(u.clientWidth, u.clientHeight, oran); tuval.style.width = u.clientWidth + 'px'; tuval.style.height = u.clientHeight + 'px'; }
  // Gerçek boyutta birkaç kare çizip süresini ölçer; çözünürlüğü ona göre seçer.
  function olc() {
    if (E.film3bDene) { oran = E.film3bDene; boyutla(); return true; }
    oran = Math.min(EN_COK, window.devicePixelRatio || 1); boyutla();
    api.kare(3000); api.bekle();
    var t = performance.now(), ms; api.kare(3040); api.bekle(); api.kare(5400); api.bekle(); ms = (performance.now() - t) / 2;
    if (ms > 20) {
      var y = oran * Math.sqrt(17 / ms);
      if (y < EN_AZ * .62) return false;                       // bu cihaz kaldırmaz
      oran = Math.max(EN_AZ, y); boyutla(); api.kare(3000);
    }
    return true;
  }
  function birak() { tur++; soz = null; oynuyor = false; if (tuval) tuval.remove(); if (api) api.bit(); api = tuval = null; }
  function hazirla() {
    if (soz) return soz;
    var bu = ++tur; function surer() { if (bu !== tur) throw 0; }
    return (soz = Promise.resolve().then(function () {
      if (!uygun()) return null;
      return E.betik('js/film-veri.js').then(function () { return bekle(0); }).then(function () { return E.betik('js/film3b.js'); }).then(function () {
        surer(); tuval = document.createElement('canvas'); tuval.className = 'film3b'; tuval.setAttribute('aria-hidden', 'true');
        return ERKAM_FILM.kur(tuval, { olcu: E.FILM_OLCU, zorla: !!E.film3bDene });
      }).then(function (a) { if (bu !== tur) { a.bit(); throw 0; } api = a; return api.derle(); })
        .then(function () { surer(); return api.isit(); }).then(function () { surer(); if (!olc()) { birak(); return null; } return api; });
    }).catch(function () { if (bu === tur) birak(); return null; }));
  }
  E.film3b = {
    hazirla: hazirla, birak: function () { if (!oynuyor) birak(); },
    // en az `az`, en çok `cok` ms bekler; hazır değilse vazgeçer (null)
    al: function (az, cok) {
      return Promise.all([Promise.race([hazirla(), bekle(cok).then(function () { return 0; })]), bekle(az)]).then(function (s) { if (s[0] === 0) birak(); return s[0] ? E.film3b : null; });
    },
    // saat(): müziğin süresi (ms). bozuldu(): ekran kartı bağlamı kaybolursa.
    oynat: function (kap, saat, bozuldu) {
      var u = document.getElementById('uyg'), w = u.clientWidth, h = u.clientHeight, son = 0, yavas = 0, say = 0, z = api.T0;
      kabuk = logo = null; oynuyor = true; api.kutu(Math.min(170, w * .42) / w); boyutla();
      kap.insertBefore(tuval, E.sahne.burada(kap) ? kap.children[1] : kap.firstChild);
      tuval.addEventListener('webglcontextlost', function (o) { o.preventDefault(); if (oynuyor) { oynuyor = false; bozuldu(); } });
      function gecis(t, a, b) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
      function logoBul() {                                                     // başlıktaki logonun ölçeksiz yeri
        var s = E.$('.marka svg', kabuk), r = s && s.getBoundingClientRect(), k = u.getBoundingClientRect(), o = kabuk._o || 1;
        if (!r || !r.width) return;
        logo = { el: s, x: w / 2 + (r.left + r.width / 2 - k.left - w / 2) / o, y: h / 2 + (r.top + r.height / 2 - k.top - h / 2) / o, b: r.width / o, W: w, H: h };
        s.style.opacity = 0;                                                   // yerini uçan amblem alacak
      }
      requestAnimationFrame(function dongu(n) {
        if (!oynuyor || !api) return;
        requestAnimationFrame(dongu);
        if (document.hidden || n - son < 13) return;                           // 120 Hz ekranda da saniyede 60 kare
        var dt = n - son, t = Math.min(saat(), z.varis); son = n;
        if (kabuk) { if (!logo) logoBul(); kabuk._o = api.olcek(t); kabuk.style.transform = 'scale(' + kabuk._o.toFixed(4) + ')'; }
        api.kare(t, { sol: gecis(t, 240, 1000), yazi: (t < z.ses ? .3 + .5 * gecis(t, 500, 1000) : t > z.macro && t < z.yuva ? .9 : .78) * (1 - gecis(t, z.kapi + 1250, z.kapi + 1700)), logo: logo });
        if (t > 1100 && E.sahne.burada(kap)) E.sahne.birak();                  // altta kalan noktalar artık görünmez
        if (E.film3bDene || dt > 200) return;                                  // akıcı değilse çözünürlüğü düşür
        yavas = yavas * .92 + dt * .08;
        if (++say > 26 && yavas > 25 && oran > EN_AZ * .82) { oran = Math.max(EN_AZ * .8, oran * .84); say = 0; yavas = 16; if (oran < EN_AZ) api.kalite.alan = false; boyutla(); }
      });
    },
    // Şûra altta hazır: tuval üst katmana geçer, kabuk kapının ardından yaklaşır.
    tasi: function (kap, kb) { kap.insertBefore(tuval, kap.firstChild); kabuk = kb; },
    bitir: function (sure) {
      if (kabuk) kabuk.style.transform = '';
      kabuk = null;
      if (logo) { logo.el.style.transition = 'opacity .24s'; logo.el.style.opacity = ''; }
      setTimeout(function () { if (logo) logo.el.style.transition = ''; logo = null; oynuyor = false; birak(); }, sure);
    }
  };
})(window.E);
