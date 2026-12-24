// ERKAM — ışık sahnesi: tek bir nokta kümesi önce ay-yıldızı kurar, sonra her adımda yeni bir şekle bürünür.
// Açılış, giriş, kayıt ve tanıtım aynı tuvali paylaşır; ekran değişirken noktalar hiç kaybolmaz.
(function (E) {
  'use strict';
  var $ = E.$, az = matchMedia('(prefers-reduced-motion: reduce)');
  var ADET = 1250, KAFES = 38;
  var tuval, c, ev, en = 0, boy = 0, dpr = 1, kare = 0, once = 0, p = [];
  var merkez = { x: 0, y: 0, b: 190 }, sekil = 'star-crescent', nokta = [], bellek = {};
  var oran = 1, isik = 0, sars = 0, dalga = null, savrul = false, dokunus = null, son = 0, halka = null, solgun = false;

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
      var g = Math.min(ad.en || en - 48, 360), t = document.createElement('canvas'), x = t.getContext('2d', { willReadFrequently: true }), pt = Math.min(150, ad.boy || merkez.b * .74);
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
    if (halka) return;                      // halkada her kare yeniden hesaplanır
    p.forEach(function (o) {
      if (o.toz || !o.n) return;
      var b = nokta.px ? 1 : merkez.b;
      o.tx = merkez.x + o.n.u * b; o.ty = merkez.y + o.n.v * b;
      o.r = nokta.aralik * b * .37;
    });
  }
  function dagit(ad) {
    halka = null; sekil = ad; nokta = noktalar(ad);
    var sirali = nokta.slice().sort(function (a, b) { return a.u - b.u; });
    p.sort(function (a, b) { return a.x - b.x; });
    var adim = p.length / sirali.length, i = 0, j = 0;
    p.forEach(function (o, s) {
      if (o.e) { o.e = null; toz(o); }
      if (j < sirali.length && s >= Math.floor(i)) { o.n = sirali[j++]; o.toz = false; o.k = o.n.k; i += adim; }
      else if (!o.toz) toz(o);
    });
    hedefle();
  }

  // ---------- giriş filmi: ses dalgası -> kıvrılan şeritler -> halka ----------
  // 104,5 vuruş/dk; bir ölçü 2296 ms. Zamanlar ses/giris.mp3 ile aynıdır.
  var OLCU = E.FILM_OLCU = 2296.08, DALGA = OLCU, KIVRIL = OLCU * 3, KILIT = OLCU * 2, YOL = KIVRIL + 520, OTUR = OLCU * 4, SIRA = 11, BOSLUK = 8;
  // KAPI: halka gerilir, ayağa kalkar, yoldaşın ışığı ortada yarık olur, yarık açılır, içinden geçilir.
  var DIK = OLCU * 5, YARIK = DIK + 760, ACIL = DIK + 1170, DAL = DIK + 1600, VARIS = OLCU * 6;
  function oran01(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
  function yumusak(q) { return 1 - Math.pow(1 - q, 4); }                       // hızlı çıkar, ağır oturur
  function dalis(q) { return q < .5 ? 8 * q * q * q * q : 1 - Math.pow(-2 * q + 2, 4) / 2; }
  function kapiHal(t) {
    if (!halka || !halka.kapi || t < DIK - 200) return null;
    var dik = yumusak(oran01(t, DIK, DIK + 780)), gir = dalis(oran01(t, DAL, VARIS)), ac = yumusak(oran01(t, ACIL, DAL));
    var k = t < DIK ? 1 - .06 * oran01(t, DIK - 200, DIK) : .94 + .06 * dik;
    k *= (1 + .16 * ac) * Math.pow(5.6, gir);
    var ro = merkez.b * .76 * k, y = oran01(t, YARIK, ACIL);
    return { dik: dik, ac: ac, gir: gir, k: k, rx: t < YARIK ? 0 : (1 + 6 * y) * (1 - ac) + ro * ac, ry: ro * yumusak(oran01(t, YARIK, YARIK + 330)), yan: y };
  }
  // ses/giris.mp3'ün gerçek bas ve orta ses gücü (saniyede 30 örnek, 36'lık tabanda): dalga müziği böyle duyar.
  var BAS = '000000011222275111000000007310000000000000000000000000000000000011018nromblegtttsptrnonpnkoohklouqqekpnloklnrmsoqnpmjilhjhjcdjcdcd9bb9886forrleeljllmkipoojahkmhklkgjkki7eiiilkkijllfnqpjacjhhmlqonmmkjnmmkjkkhoopjbfijjhjigmmmi8gjjgkkjipoqk9fkja210000000000000000000000000001101eputkdlfgpomnlokjlkolinlfhlmpnl9elie555324543636433467755633455574554epnoie9522222fomohc6532223gommjb74346456544boonjf743dgcdejffejgffmlik',
    ORTA = '00000122235467555a767b75556778aadidh42222222222221111111011000111246uf877779aaacbc9bbbdbccbc97xecd9b98ada88aa8766766665597899899898654423rd8777757a856q654698576656sfb998757a7556644ue977654gha867777bd888c867rc658c8769b76oa556a868b765ufb9ac868bgea8cbe966659eb8fb977ac77a8768bb9rcegdadaaacdeb9a98adghikdckeffknhenkjecb99abb987bcd98cjiedebacgeca86awe97dgabcbcaatb878cedlklfftijjkrmkppkjgeegcuggdggigjjimkkhefqnnkpfefd';
  function guc(dizi, t) {
    var y = Math.max(0, t * .03), i = y | 0, a = parseInt(dizi[i] || '0', 36), b = parseInt(dizi[i + 1] || '0', 36);
    return (a + (b - a) * (y - i)) / 28;
  }
  function halkaKur() {
    var toplam = 0, yer = [], i, k;
    for (i = 0; i < SIRA; i++) toplam += i + 4;
    for (i = 0; i < SIRA; i++) {
      var adet = Math.round((ADET - 275) * (i + 4) / toplam);
      for (k = 0; k < adet; k++) {
        var a = k / adet * 6.2832;
        if (i === BOSLUK && Math.min(a, 6.2832 - a) < .17) continue;      // senin yerin
        yer.push({ s: i, a: a, r: (i + 4) / (SIRA + 3) });
      }
    }
    // Halkanın ortasında küçük bir ay-yıldız kalır
    var sec = topla(cizim('star-crescent'), 240, 240, 240 / 18);
    sec.forEach(function (n) { n.u = n.u / 240 - .5; n.v = n.v / 240 - .5; });
    p.sort(function (a, b) { return a.x - b.x; });
    var sirali = yer.slice().sort(function (a, b) { return a.a - b.a; });
    p.forEach(function (o, n) { o.h = sirali[n] || null; o.e = null; if (o.h) { o.toz = false; o.k = 0; } else toz(o); });
    var kilit = topla(cizim('lock'), 240, 240, 240 / 20);
    kilit.forEach(function (n) { n.u = n.u / 240 - .5; n.v = n.v / 240 - .5; });
    p.filter(function (o) { return o.toz; }).slice(0, Math.max(sec.length, kilit.length)).forEach(function (o, i) { o.e = sec[i] || sec[i % sec.length]; o.l = kilit[i] || null; });
  }
  function egim(t) { return .46 + .5 * Math.exp(-Math.max(0, t - KIVRIL - 700) / 700); }
  function donus(sira, t) {                 // boş yer, ışık oturduğu anda tam önde olur
    return (t - OTUR) / 1000 * .42 * (sira === BOSLUK ? 1 : (sira % 2 ? -1 : 1) * (1.15 - sira * .05));
  }
  // Düz şerit, eğriliği artarak çembere kapanır (m: 0 dalga, 1 halka)
  function seritYer(h, t) {
    var v = h.a / 6.2832 - .5, m = Math.max(0, Math.min(1, (t - KIVRIL - (SIRA - h.s) * 45) / 950)); m = m * m * (3 - 2 * m);
    var R = h.r * merkez.b, f = Math.max(.001, m * 6.2832), L = (en + 60) * (1 - m) + 6.2832 * R * m;
    var x = L * Math.sin(f * v) / f, y = m * (L * (1 - Math.cos(f * v)) / f - L / f), don = donus(h.s, t) * m;
    var c1 = Math.cos(don), s1 = Math.sin(don), hx = x * c1 - y * s1, hy = x * s1 + y * c1, z = m * hy / Math.max(1, R), dalgaY = 0;
    if (m < 1) {
var vurus = guc(BAS, t), tiz = guc(ORTA, t);
      var zarf = Math.pow(Math.cos(v * 3.1416), 1.4), g = t / 1000, son = Math.max(0, 1 - (t - KIVRIL) / 500);
      dalgaY = zarf * boy * (.018 + .078 * vurus) * (.3 + h.s * .085) * Math.min(1, Math.max(0, son)) *
        (Math.sin(v * 9 + g * 2.1 + h.s * .3) + .55 * Math.sin(v * 17 - g * 2.9 + h.s * .62) + .2 * tiz * Math.sin(v * 61 + g * 9 + h.s));
    }
    var kp = m === 1 && kapiHal(t);
    if (kp) {                                // ayağa kalkar: ön yay öne, arka yay arkaya; iç sıralar kasaya çekilir
      var e0 = egim(t), e1 = e0 + (1 - e0) * kp.dik, der = 1 + z * (.07 + .34 * Math.sin(kp.dik * 3.1416)) * (1 - kp.dik * .5);
      var rr = h.r + (.82 + .18 * h.s / 10 - h.r) * kp.ac, olc2 = rr / h.r * kp.k * Math.pow(kp.k, kp.gir * .16 * h.s / 10) * (kp.dik < 1 ? der : 1);
      return { x: merkez.x + hx * olc2, y: merkez.y + hy * e1 * olc2, z: z * (1 - kp.dik) + .35 * kp.dik, m: 1 };
    }
    return { x: merkez.x + hx * (1 + z * .07), y: merkez.y + hy * (1 - m + m * egim(t)) * (1 + z * .07) + dalgaY * (1 - m), z: z, m: m };
  }
  function senYeri(t) {
    var a = 1.5708 + donus(BOSLUK, t), r = (BOSLUK + 4) / (SIRA + 3), z = Math.sin(a), b = merkez.b * (1 + z * .07);
    return { x: merkez.x + Math.cos(a) * r * b, y: merkez.y + z * r * b * egim(t) };
  }
  function senCiz(t) {
    var son = senYeri(t), q = Math.max(0, Math.min(1, (t - YOL) / (OTUR - YOL))), i;
    if (t > KIVRIL + 900 && t < OTUR) {               // boş yerin nabzı
      var n0 = (t - KIVRIL) / 582 % 1; c.lineWidth = 1.4; c.strokeStyle = RENK[1];
      c.globalAlpha = Math.min(1, (t - KIVRIL - 900) / 250) * .95; c.beginPath(); c.arc(son.x, son.y, 6, 0, 6.3); c.stroke();
      c.globalAlpha = .7 * (1 - n0); c.beginPath(); c.arc(son.x, son.y, 6 + n0 * 13, 0, 6.3); c.stroke();
    }
    if (t < YOL) return;
    function yol(q) {                       // aşağıdan kavis çizerek gelir
      var e = q * q * (3 - 2 * q), u = 1 - e, bx = en / 2, by = boy + 30, kx = en * .98, ky = son.y + (boy - son.y) * .42;
      return { x: u * u * bx + 2 * u * e * kx + e * e * son.x, y: u * u * by + 2 * u * e * ky + e * e * son.y };
    }
    var kp = kapiHal(t);
    if (kp) {
      var g = oran01(t, DIK + 180, YARIK - 40), gy = g * g * (3 - 2 * g), e0 = egim(t);
      son = { x: son.x + (merkez.x - son.x) * gy, y: merkez.y + (son.y - merkez.y) * (1 + ((e0 + (1 - e0) * kp.dik) / e0 - 1)) * (1 - gy) };
      if (t >= YARIK) return;
    }
    var n = q < 1 ? yol(q) : son;
    if (q < 1) for (i = 1; i < 16; i++) {
      var iz = yol(Math.max(0, q - i * .014)); c.globalAlpha = .5 * (1 - i / 16);
      c.beginPath(); c.arc(iz.x, iz.y, 5 * (1 - i / 18), 0, 6.3); c.fillStyle = RENK[1]; c.fill();
    }
    var buyuk = q < 1 ? 26 : 26 + 46 * Math.exp(-(t - OTUR) / 260), isima = c.createRadialGradient(n.x, n.y, 0, n.x, n.y, buyuk);
    isima.addColorStop(0, 'rgba(240,174,75,.75)'); isima.addColorStop(1, 'rgba(240,174,75,0)');
    c.globalAlpha = 1; c.fillStyle = isima; c.beginPath(); c.arc(n.x, n.y, buyuk, 0, 6.3); c.fill();
    c.fillStyle = '#FFE3B3'; c.beginPath(); c.arc(n.x, n.y, 5.5, 0, 6.3); c.fill();
  }

  // ---------- çizim ----------
  var RENK = ['#DDF5EB', '#F0AE4B', '#DDF5EB', '#7FC9AD'];
  function ciz(t) {
    kare = 0;
    if (!tuval || !tuval.isConnected || document.hidden) { once = 0; return; }
    var dt = Math.min(.033, once ? (t - once) / 1000 : .016), hareket = 0, i, o;
    if (once && !dalga && !sars && !savrul && !dokunus && son < t && t - once < 30) { iste(); return; }
    once = t;
    var ht = halka ? (halka.saat ? halka.saat() : t - halka.bas) : 0, hal = kapiHal(ht);
    for (i = 0; i < p.length; i++) {
      o = p[i]; o.ox = o.x; o.oy = o.y;
      if (o.bas) {                                   // yağış: süreye bağlı, vuruşa tam yetişir
        var q = (t - o.bas) / o.sure;
        if (q < 0) { continue; }
        if (q >= 1) { o.bas = 0; o.x = o.tx; o.y = o.ty; o.vx = o.vy = 0; }
        else { q = 1 - Math.pow(1 - q, 3); o.x = o.tx; o.y = o.y0 + (o.ty - o.y0) * q; }
        hareket = 1; continue;
      }
      if (halka) {
        if (o.h) {
          var yer = seritYer(o.h, ht); o.tx = yer.x; o.ty = yer.y;
          if (ht < KIVRIL) { o.k = ht > KILIT || o.h.s % 3 === 1 ? 3 : 0; o.r = .75 + o.h.s * .085; }
          else {
            var gec = ht - OTUR - Math.abs(((o.h.a + 3.1416) % 6.2832) - 3.1416) * 210 - Math.abs(o.h.s - BOSLUK) * 26;
            o.r = merkez.b * .0088 * (.78 + .34 * yer.z); o.k = gec < 0 ? 3 : gec < 230 ? 1 : 0;
            if (gec > 0) o.r *= 1 + .7 * Math.exp(-gec / 160);
          }
        } else if (o.l && ht > KILIT && ht < KIVRIL) {      // ikinci bölümde dalga sönükleşir, ortada kilit belirir
          o.tx = merkez.x + o.l.u * merkez.b * .72; o.ty = merkez.y + o.l.v * merkez.b * .72; o.k = 0; o.r = merkez.b * .0125;
        } else if (o.e && ht > KIVRIL) {
          o.tx = merkez.x + o.e.u * merkez.b * .36; o.ty = merkez.y + o.e.v * merkez.b * .36 - merkez.b * .02;
          o.k = ht < OTUR ? 3 : o.e.k; o.r = merkez.b * .0085;
          if (hal && ht > DIK + 420) {
            var ka = i * 2.399, kr = merkez.b * (.8 + .22 * ((i * 7) % 10) / 10) * hal.k;
            o.tx = merkez.x + Math.cos(ka) * kr; o.ty = merkez.y + Math.sin(ka) * kr; o.k = i % 3 ? 0 : 1;
          }
        }
        if (ht >= OTUR && !halka.oturdu) { halka.oturdu = true; solgun = false; dalga = t; E.dokun('orta'); }
        hareket = 1;
      }
      if (hal && ht > ACIL && (o.h || o.e)) { var sk = hal.gir > 0 ? 1 : .35; o.vx = o.vy = 0; o.x += (o.tx - o.x) * sk; o.y += (o.ty - o.y) * sk; }
      else if (savrul) { o.vx *= .985; o.vy *= .985; }
      else if (az.matches) { o.x = o.ox = o.tx; o.y = o.oy = o.ty; o.vx = o.vy = 0; }
      else {
        var hx = o.tx, hy = o.ty;
        if (o.toz && !(halka && o.e && ht > KILIT)) { hx += Math.sin(t / 3100 + o.f) * 9; hy += Math.cos(t / 2700 + o.f * 2) * 9; }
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
    if (halka && halka.kapi) {
      c.globalAlpha = 1; c.fillStyle = '#020C09'; c.fillRect(0, 0, en, boy);
      if (hal && hal.rx > 0 && hal.ry > 0) {
        c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.ellipse(merkez.x, merkez.y, hal.rx, hal.ry, 0, 0, 6.3); c.fill();
        c.globalCompositeOperation = 'source-over';
        var kor = 1 - oran01(ht, ACIL, ACIL + 330);          // yarığın akkor çekirdeği
        if (kor > 0) { c.globalAlpha = kor; c.fillStyle = '#FFF4D2'; c.fill(); }
        c.strokeStyle = '#E8BE68';
        for (var hh = 1; hh <= 8; hh++) {      // yumuşak altın hâle
          c.globalAlpha = .13 * (1 - hal.gir * .7); c.lineWidth = hh * hh * .68 + 1;
          c.beginPath(); c.ellipse(merkez.x, merkez.y, hal.rx + 1, hal.ry + 1, 0, 0, 6.3); c.stroke();
        }
        if (halka.oranla) halka.oranla(.93 + .07 * hal.gir);
      }
    }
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
        var kk = o.k === 1 && solgun ? 0 : o.k, sonuk = !halka && !o.toz && oran < 1 && (nokta.px ? .5 : .5) - o.n.v > oran;
        if ((sonuk ? 2 : kk) !== kat) continue;
        var r = o.r;
        if (!o.toz && !halka) r *= sonuk ? .62 : .9 + .16 * Math.sin((o.n.u * 5 - o.n.v * 3) * (nokta.px ? .008 : 1) - faz) + (o.k === 1 ? isik * .35 : 0);
        var hx2 = o.x - o.ox, hy2 = o.y - o.oy;
        if (!o.toz && hx2 * hx2 + hy2 * hy2 > 20) { iz.moveTo(o.x, o.y); iz.lineTo(o.x - hx2 * 1.7, o.y - hy2 * 1.7); izVar = true; }
        if (r < .85) yol.rect(o.x - r, o.y - r, r * 2, r * 2);
        else { yol.moveTo(o.x + r, o.y); yol.arc(o.x, o.y, r, 0, 6.3); }
      }
      c.globalAlpha = kat === 2 ? .2 : kat === 3 ? (halka ? .46 : .26) : 1; c.fillStyle = RENK[kat]; c.fill(yol);
    }
    if (izVar) { c.globalAlpha = .28; c.strokeStyle = RENK[3]; c.lineWidth = Math.max(1, (halka ? 2.4 : nokta.aralik * (nokta.px ? 1 : merkez.b)) * .5); c.lineCap = 'round'; c.stroke(iz); }
    if (halka) senCiz(ht);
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
    // Ay-yıldız çözülür, ses dalgası olur, şeritler kıvrılıp halkayı kurar. saat: müziğin süresi (ms).
    halka: function (saat) {
      halkaKur(); oran = 1;
      halka = { bas: performance.now() - DALGA, saat: saat };
      iste(); return S;
    },
    // Tuval artık uygulamanın üstünde durur; karanlığı kendisi boyar, kapıyı kendisi deler.
    kapi: function (oranla) { if (halka) { halka.kapi = true; halka.oranla = oranla; } return S; },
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
    // Sarı ışık yalnız yoldaş halkaya oturunca yanar
    solgun: function () { solgun = true; return S; },
    sars: function () { if (!az.matches) sars = performance.now(); iste(); },
    kay: function (y) { if (tuval) tuval.style.transform = y ? 'translateY(' + -y + 'px)' : ''; },
    // Noktalar ekrandan dışarı saçılır, arkadaki akış görünür.
    sac: function () {
      savrul = true; halka = null;
      p.forEach(function (o) {
        var x = o.x - merkez.x || 1, y = o.y - merkez.y || 1, m = Math.hypot(x, y), g = 260 + Math.random() * 900;
        o.bas = 0; o.vx = x / m * g; o.vy = y / m * g;
      });
      iste();
    },
    birak: function () { if (tuval) tuval.remove(); ev = null; dokunus = null; halka = null; solgun = false; oran = 1; sekil = 'star-crescent'; nokta = []; p = []; en = boy = 0; }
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

  // ---------- terminal: harf harf yazılan satırlar ----------
  E.terminal = function (kap) {
    kap.innerHTML = '<div class="ter" aria-live="polite"></div>';
    var el = kap.firstChild, z = null;
    return {
      yaz: function (metin, ek, on) {
        clearInterval(z);
        [].forEach.call(el.children, function (x) { x.classList.add('eski'); if (x._tam) x.firstChild.textContent = x._tam; });
        var l = document.createElement('p'), i = 0; l.className = ek || ''; on = on || ''; l._tam = on + metin; l.setAttribute('aria-label', on + metin);
        l.innerHTML = '<span aria-hidden="true">' + on + '</span><i></i>'; el.appendChild(l);
        z = setInterval(function () { l.firstChild.textContent = on + metin.slice(0, ++i); if (i >= metin.length || !l.isConnected) clearInterval(z); }, ek === 'komut' ? 85 : 26);
      },
      sil: function () { clearInterval(z); el.replaceChildren(); },
      bitir: function () { clearInterval(z); }
    };
  };

  // ---------- açılış ve ekranlar arası geçiş ----------
  // Tek açılış sesi. Dosya eklenince buraya yolu yazılır; boşken açılış sessizdir.
  E.acilisSesi = '';
  E.ahitSesi = 'ses/giris.mp3';
  E.ahitBas = 0;                             // müziğin başlangıç saniyesi
  var calindi = false, hazirSes = {};
  E.sesHazirla = function (yol) {
    if (!hazirSes[yol]) { var a = new Audio(); a.preload = 'auto'; a.src = yol; hazirSes[yol] = a; }
    return hazirSes[yol];
  };
  E.sesCal = function (yol, guc, bas) {
    if (!yol || E.tercih('acilis-ses') === 'kapali') return null;
    try {
      if (window.Android && Android.sesAcik && !Android.sesAcik()) return null;
      var a = E.sesHazirla(yol); clearInterval(a._kis); a.currentTime = bas || 0; a.volume = guc; a._calan = false;
      a.play().then(function () { a._calan = true; }).catch(function () { /* cihaz izin vermedi */ });
      return a;
    } catch (e) { return null; /* ses hiçbir akışı durdurmaz */ }
  };
  E.sesKis = function (a, sure) {
    if (!a || a.paused) return;
    var v = a.volume, adim = v * 40 / sure;
    clearInterval(a._kis);
    a._kis = setInterval(function () { v -= adim; if (v <= 0) { clearInterval(a._kis); a.pause(); } else a.volume = v; }, 40);
  };
  function ses() {
    if (calindi || !E.acilisSesi) return;
    calindi = true;
    var a = E.sesCal(E.acilisSesi, .7);
    if (a) setTimeout(function () { E.sesKis(a, 560); }, 2600);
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
