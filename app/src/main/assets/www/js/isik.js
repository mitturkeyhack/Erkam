// ERKAM — ışık sahnesi: tek bir nokta kümesi önce ay-yıldızı kurar, sonra her adımda yeni bir şekle bürünür.
// Açılış, giriş, kayıt ve tanıtım aynı tuvali paylaşır; ekran değişirken noktalar hiç kaybolmaz.
(function (E) {
  'use strict';
  var $ = E.$, az = matchMedia('(prefers-reduced-motion: reduce)');
  var ADET = 1250, KAFES = 38;
  var tuval, c, ev, en = 0, boy = 0, dpr = 1, kare = 0, once = 0, p = [];
  var merkez = { x: 0, y: 0, b: 190 }, sekil = 'star-crescent', nokta = [], bellek = {};
  var hatali = 0;
  var oran = 1, isik = 0, sars = 0, dalga = null, savrul = false, dokunus = null, son = 0, film = null, solgun = false, yavas = 16;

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
    if (film) return;                       // filmde her kare yeniden hesaplanır
    p.forEach(function (o) {
      if (o.toz || !o.n) return;
      var b = nokta.px ? 1 : merkez.b;
      o.tx = merkez.x + o.n.u * b; o.ty = merkez.y + o.n.v * b;
      o.r = nokta.aralik * b * .37;
    });
  }
  function dagit(ad) {
    film = null; sekil = ad; nokta = noktalar(ad);
    var sirali = nokta.slice().sort(function (a, b) { return a.u - b.u; });
    p.sort(function (a, b) { return a.x - b.x; });
    var adim = p.length / sirali.length, i = 0, j = 0;
    p.forEach(function (o, s) {
      if (o.m || o.l) { o.m = o.l = null; toz(o); }
      if (j < sirali.length && s >= Math.floor(i)) { o.n = sirali[j++]; o.toz = false; o.k = o.n.k; i += adim; }
      else if (!o.toz) toz(o);
    });
    hedefle();
  }

  // ---------- giriş filmi: ses dalgası -> mahya -> şafak ----------
  // 104,5 vuruş/dk; bir ölçü 2296 ms. Zamanlar ses/giris.mp3 ile aynıdır.
  // Dalganın ışıkları uçup iki minare arasındaki lambalara dizilir; boş satır, yoldaşın ışığıyla onun adını yakar.
  var OLCU = E.FILM_OLCU = 2296.08, KILIT = OLCU * 2, MAHYA = OLCU * 3, YANIS = OLCU * 4, SAFAK = OLCU * 5, VARIS = OLCU * 6, SIRA = 11, UCUS = 960;
  function oran01(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
  function yumus(q) { return q * q * (3 - 2 * q); }
  function yumusak(q) { return 1 - Math.pow(1 - q, 4); }                       // hızlı çıkar, ağır oturur
  // ses/giris.mp3'ün gerçek bas ve orta ses gücü (saniyede 30 örnek, 36'lık tabanda): dalga müziği böyle duyar.
  var BAS = '000000011222275111000000007310000000000000000000000000000000000011018nromblegtttsptrnonpnkoohklouqqekpnloklnrmsoqnpmjilhjhjcdjcdcd9bb9886forrleeljllmkipoojahkmhklkgjkki7eiiilkkijllfnqpjacjhhmlqonmmkjnmmkjkkhoopjbfijjhjigmmmi8gjjgkkjipoqk9fkja210000000000000000000000000001101eputkdlfgpomnlokjlkolinlfhlmpnl9elie555324543636433467755633455574554epnoie9522222fomohc6532223gommjb74346456544boonjf743dgcdejffejgffmlik',
    ORTA = '00000122235467555a767b75556778aadidh42222222222221111111011000111246uf877779aaacbc9bbbdbccbc97xecd9b98ada88aa8766766665597899899898654423rd8777757a856q654698576656sfb998757a7556644ue977654gha867777bd888c867rc658c8769b76oa556a868b765ufb9ac868bgea8cbe966659eb8fb977ac77a8768bb9rcegdadaaacdeb9a98adghikdckeffknhenkjecb99abb987bcd98cjiedebacgeca86awe97dgabcbcaatb878cedlklfftijjkrmkppkjgeegcuggdggigjjimkkhefqnnkpfefd';
  function guc(dizi, t) {
    var y = Math.max(0, t * .03), i = y | 0, a = parseInt(dizi[i] || '0', 36), b = parseInt(dizi[i + 1] || '0', 36);
    return (a + (b - a) * (y - i)) / 28;
  }
  function filmKur() {
    var toplam = 0, yer = [], i, k;
    for (i = 0; i < SIRA; i++) toplam += i + 4;
    for (i = 0; i < SIRA; i++) {
      var adet = Math.round((ADET - 275) * (i + 4) / toplam);
      for (k = 0; k < adet; k++) yer.push({ s: i, v: k / adet - .5 });
    }
    p.sort(function (a, b) { return a.x - b.x; });
    yer.sort(function (a, b) { return a.v - b.v; });
    p.forEach(function (o, n) { o.h = yer[n] || null; o.m = o.l = null; if (o.h) { o.toz = false; o.k = 0; } else toz(o); });
    var kilit = topla(cizim('lock'), 240, 240, 240 / 20), sira = 0;
    p.forEach(function (o) { if (o.toz && kilit[sira]) o.l = kilit[sira++]; });
  }
  function dalgaYer(o, t) {
    var h = o.h, g = t / 1000, zarf = Math.pow(Math.cos(h.v * 3.1416), 1.4);
    o.tx = merkez.x + (en + 60) * h.v;
    o.ty = merkez.y + zarf * boy * (.018 + .078 * guc(BAS, t)) * (.3 + h.s * .085) *
      (Math.sin(h.v * 9 + g * 2.1 + h.s * .3) + .55 * Math.sin(h.v * 17 - g * 2.9 + h.s * .62) + .2 * guc(ORTA, t) * Math.sin(h.v * 61 + g * 9 + h.s));
    o.k = t > KILIT || h.s % 3 === 1 ? 3 : 0; o.r = .75 + h.s * .085;
  }

  // Lamba harfleri: 5x7; her satır 5 bit, 32'lik tabanda. Noktalı ve çengelli harfler eklerle kurulur.
  var LAMBA = { A: 'ehhvhhh', B: 'uhhuhhu', C: 'fgggggf', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'fggjhhf', H: 'hhhvhhh', I: 'e44444e', J: '72222ic', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hpljhhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllrh', X: 'hha4ahh', Y: 'hha4444', Z: 'v1248gv', 0: 'ehjlphe', 1: '4c4444e', 2: 'eh168gv', 3: 'u11e11u', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c' },
    LEK = { 'Ç': 'Cc', 'Ş': 'Sc', 'Ğ': 'Gg', 'Ö': 'On', 'Ü': 'Un', 'İ': 'Ii' }, LNOK = { c: [[2, 7.2]], i: [[1, -1.7]], n: [[1, -1.7], [3, -1.7]], g: [[1, -2.1], [2, -1.5], [3, -2.1]] };
  function lambalar(m) {
    var l = [], x = 0;
    m.split('').forEach(function (h) {
      var ek = LEK[h] || h, b = LAMBA[ek[0]], dar = ek[0] === 'I', y, k;
      if (!b) { x += 3; return; }
      for (y = 0; y < 7; y++) for (k = 0; k < 5; k++) if (parseInt(b[y], 32) >> (4 - k) & 1) l.push([x + k - (dar ? 1 : 0), y]);
      (LNOK[ek[1]] || []).forEach(function (n) { l.push([x + n[0], n[1]]); });
      x += dar ? 4 : 6;
    });
    l.en = x - 1; return l;
  }
  function mahyaAdi(ad) {
    function var_(h) { return LAMBA[h] || LEK[h]; }
    var b = String(ad || '').toLocaleUpperCase('tr').split('').map(function (h) { return var_(h) ? h : h.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }).filter(var_).join('');
    return b.length > 1 && b.length < 13 ? b : 'YOLDAŞ';
  }
  function isima(r) {                       // önceden çizilmiş yumuşak ışık
    var t = document.createElement('canvas'), x = t.getContext('2d'), g; t.width = t.height = 64; g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, r + 'ff'); g.addColorStop(.16, r + '99'); g.addColorStop(.45, r + '2b'); g.addColorStop(1, r + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return t;
  }
  var ISI = null, AYY = null;
  function parla(i, x, y, r, a) { if (a > 0) { c.globalAlpha = Math.min(1, a); c.drawImage(ISI[i], x - r, y - r, r * 2, r * 2); } }
  // Çizim 360 birim eninde düşünülür; S ile ekrana büyür. x: orta 180.
  function ipY(n, u, t) { return (n ? 240 : 160) + 16 * (1 - Math.pow(u * 2 - 1, 2)) + Math.sin(t / 667 + n * 2 + u * 3) * 1.6; }
  function mahyaKur() {
    var S = Math.min(en / 360, boy / 560, 1.7), m = film.m = { S: S, x: en / 2, y: boy * .42 - 232 * S, sut: [], par: [] }, hedef = [], i;
    m.k = Math.min(boy - 104 * S, Math.max((film.ust || boy * .62) + 78, boy * .74));       // büyük kubbenin tepesi
    var alt = (boy - m.y) / S + 60;
    m.ust = m.k - 28 * S; m.camiB = boy - m.ust + 60 * S; m.minB = (alt - 38) * S;
    m.cami = katman(en, m.camiB, function () { c.translate(m.x, 28 * S); c.scale(S, S); camiCiz(); });
    m.minare = katman(34 * S, m.minB, function () { c.scale(S, S); c.translate(17, -38); minareCiz(alt); });
    if (!ISI) { ISI = [isima('#DDF5EB'), isima('#F0AE4B')]; var d = window.IKON['star-crescent'].match(/^(M[^M]+Z)\s*(M[^M]+)$/); AYY = [new Path2D(d[1]), new Path2D(d[2])]; }
    ['HOŞ GELDİN', mahyaAdi(film.ad)].forEach(function (yazi, n) {
      var l = lambalar(yazi), b = n ? Math.max(3.3, Math.min(6.2, 238 / l.en)) : 4.25, s = {};
      l.forEach(function (d) {
        // Yayılım 1-(1-t)² olduğundan lambanın yanma anını ters işlevle bul.
        var uzaklik = Math.abs(2 * d[0] / l.en - 1);
        var x = 180 + (d[0] - l.en / 2) * b, o = { t: n, x: x, u: (x - 48) / 264, r: 11 + d[1] * b, c: d[0], an: n ? YANIS + 600 * (1 - Math.sqrt(Math.max(0, 1 - uzaklik))) : MAHYA + 560 + d[0] / l.en * 900 };
        hedef.push(o); if (!s[d[0]] || s[d[0]].r < o.r) s[d[0]] = o;
      });
      for (var k in s) m.sut.push(s[k]);
    });
    topla(cizim('star-crescent'), 240, 240, 240 / 24).forEach(function (n) { hedef.push({ t: 2, x: 180 + (n.u / 240 - .5) * 54, y: 92 + (n.v / 240 - .5) * 54, k: n.k }); });
    for (i = 0; i < 37; i++) { var a = Math.PI * (1 + i / 36); hedef.push({ t: 4, x: 180 + 72 * Math.cos(a), y: 84 + 84 * Math.sin(a), s: Math.abs(i - 18) * 16 }); }     // kubbenin kandilleri
    while (hedef.length < p.length) { i = Math.random(); hedef.push({ t: 3, x: 180 + (Math.random() - .5) * en / S, y: i * boy * .7, r: hedef.length % 5 ? .28 + Math.random() * .3 : .6 + Math.random() * .8 }); }
    hedef.sort(function (a, b) { return a.x - b.x; }); p.sort(function (a, b) { return a.x - b.x; });
    p.forEach(function (o, n) { o.m = hedef[n]; o.toz = o.m.t === 3; if (o.m.t < 2) m.par.push(o); });
  }
  function mahyaHedef(o, t) {
    var h = o.m, m = film.m, S = m.S;
    o.tx = m.x + (h.x - 180) * S;
    if (h.t < 2) {
      o.ty = m.y + (ipY(h.t, h.u, t) + h.r) * S; o.r = 1.4 * S;
      if (!h.geldi && (t > MAHYA + 950 || Math.abs(o.x - o.tx) + Math.abs(o.y - o.ty) < 5 * S)) h.geldi = true;
      o.k = h.geldi ? -1 : h.t ? 3 : 0;                                          // yerine oturan lambayı mahyaLamba çizer
    } else if (h.t === 2) { o.ty = m.y + h.y * S; o.r = .85 * S; o.k = t > MAHYA + 1500 ? -1 : 0; }
    else if (h.t === 3) { o.ty = h.y; o.r = h.r * Math.min(1.2, S); o.k = 3; }
    else { var y = t - YANIS - h.s; o.ty = m.k + h.y * S; o.k = y > 0 ? 1 : 3; o.r = (y > 0 ? 1.05 + 1.2 * Math.exp(-y / 220) : .6) * S; }
  }
  function yol(l) { c.beginPath(); l.forEach(function (n, i) { c[i ? 'lineTo' : 'moveTo'](n[0], n[1]); }); }
  function cizgi(renk, kalin, a) { c.globalAlpha = a; c.strokeStyle = renk; c.lineWidth = kalin; c.stroke(); }
  function boya(renk) { c.globalAlpha = 1; c.fillStyle = renk; c.fill(); }
  function hilal(x, y, r) {                 // alem: ağzı yukarı bakan hilal
    c.beginPath(); c.arc(x, y, r, -.72, 3.86); c.arc(x, y - r * .34, r * .80, 3.52, -.38, true); c.closePath(); boya('#F0AE4B');
  }
  function pencere(x, y, w, h, a) { c.globalAlpha = a; c.beginPath(); c.moveTo(x - w / 2, y + h); c.lineTo(x - w / 2, y + w / 2); c.arc(x, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y + h); c.closePath(); c.fillStyle = '#F0AE4B'; c.fill(); }
  var SEREFE = [[-10, 233], [-3.4, 233], [3.4, 233], [10, 233], [-7.5, 153], [0, 153], [7.5, 153]];       // şerefe kandilleri
  function katman(w, h, f) {                // f'nin çizdiğini ayrı tuvale alır; yaklaşınca bulanmasın diye biraz büyük
    var t = document.createElement('canvas'), eski = c, k = dpr * 1.2; t.width = Math.ceil(w * k); t.height = Math.ceil(h * k);
    c = t.getContext('2d'); c.scale(t.width / w, t.height / h); f(); c = eski; return t;
  }
  function camiCiz() {                      // orta: 0, büyük kubbenin tepesi: 0
    var i, a;
    c.beginPath(); c.moveTo(-600, 400); c.lineTo(-600, 40); c.bezierCurveTo(-330, 66, -260, 6, -150, 34); c.bezierCurveTo(-60, 58, 40, 60, 130, 30); c.bezierCurveTo(230, -2, 330, 58, 600, 34); c.lineTo(600, 400); c.closePath(); boya('#05201A');
    for (i = 0; i < 26; i++) { a = ((i * 137) % 400) - 200; if (Math.abs(a) > 92) { c.globalAlpha = .3 + (i % 4) * .1; c.fillStyle = '#F0AE4B'; c.fillRect(a, 58 + (i * 53) % 34, 1.3, 1.3); } }
    [-1, 1].forEach(function (y) { c.beginPath(); c.arc(y * 76, 86, 29, Math.PI, 0); c.lineTo(y * 76 + 29, 104); c.lineTo(y * 76 - 29, 104); c.closePath(); boya('#07261E'); cizgi('#1A6B54', .9, .9); c.beginPath(); c.moveTo(y * 76, 57); c.lineTo(y * 76, 49); cizgi('#F0AE4B', 1, .8); });
    c.beginPath(); c.ellipse(0, 84, 72, 84, 0, Math.PI, 0); c.closePath(); a = c.createLinearGradient(-60, 0, 60, 84); a.addColorStop(0, '#0D3D30'); a.addColorStop(1, '#05201A'); boya(a); cizgi('#23836A', 1, 1);
    [-.62, -.25, .25, .62].forEach(function (k) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(k * 82, 22, k * 72, 84); cizgi('#23836A', .6, .3); });
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -13); cizgi('#F0AE4B', 1.3, 1); hilal(0, -18, 4.6);
    yol([[-600, 400], [-600, 108], [-112, 108], [-112, 100], [-84, 100], [-84, 84], [84, 84], [84, 100], [112, 100], [112, 108], [600, 108], [600, 400]]); c.closePath(); boya('#061D17'); cizgi('#1A6B54', .9, 1);
  }
  function minareCiz(alt) {                 // orta: 0; y: 360 birimlik çizimin yüksekliği
    yol([[-9, alt], [-8, 250], [-15, 243], [-15, 235], [-7, 235], [-6.5, 168], [-12, 162], [-12, 155], [-5.5, 155], [-5.5, 112], [-7.5, 110], [0, 62], [7.5, 110], [5.5, 112], [5.5, 155], [12, 155], [12, 162], [6.5, 168], [7, 235], [15, 235], [15, 243], [8, 250], [9, alt]]); c.closePath();
    var a = c.createLinearGradient(-9, 0, 9, 0); a.addColorStop(0, '#0F4636'); a.addColorStop(.55, '#08281F'); a.addColorStop(1, '#051A14'); boya(a); cizgi('#23836A', .9, 1);
    [-2.6, 2.6].forEach(function (x) { c.beginPath(); c.moveTo(x, alt); c.lineTo(x, 252); c.moveTo(x, 233); c.lineTo(x * .9, 170); c.moveTo(x * .8, 153); c.lineTo(x * .8, 114); cizgi('#23836A', .55, .35); });
    c.beginPath(); c.moveTo(0, 62); c.lineTo(0, 51); cizgi('#F0AE4B', 1.3, 1); hilal(0, 45.5, 4.6);
  }
  // Gökyüzü, tepeler, cami, minareler, ipler. Şafakta görüntü ada doğru yaklaşır; dönen değer şafağın ilerlemesi.
  function mahyaArka(t) {
    var m = film.m, S = m.S, q = yumusak(oran01(t, MAHYA, MAHYA + 1050)), g = m.g = oran01(t, SAFAK, VARIS - 40), e = g * g * g, yanan = t - YANIS, i, a;
    var z = (1 + .05 * yumus(oran01(t, MAHYA, SAFAK))) * (1 + 2.2 * e), my = m.y + 262 * S;
    a = c.createLinearGradient(0, 0, 0, boy); a.addColorStop(0, '#020C09'); a.addColorStop(.5, '#031410'); a.addColorStop(1, '#0B3529');
    c.globalAlpha = oran01(t, MAHYA, MAHYA + 420); c.fillStyle = a; c.fillRect(0, 0, en, boy);
    c.translate(m.x, my); c.scale(z, z); c.translate(-m.x, -my);
    if (g > 0) {                                         // gün, büyük kubbenin arkasından ağarır
      var gx = m.x, gy = m.k + 62 * S, gr = (.14 + 1.25 * yumus(oran01(g, .10, .92))) * boy / Math.sqrt(z), ga = yumus(oran01(g, .12, .46));
      a = c.createRadialGradient(gx, gy, 0, gx, gy, gr); a.addColorStop(0, 'rgba(255,240,208,1)'); a.addColorStop(.16, 'rgba(250,206,128,.96)'); a.addColorStop(.36, 'rgba(236,160,72,.72)'); a.addColorStop(.62, 'rgba(74,122,84,.42)'); a.addColorStop(1, 'rgba(12,60,46,0)');
      c.globalAlpha = ga; c.fillStyle = a; c.fillRect(m.x - en, my - boy, en * 2, boy * 2);
    }
    // cami ve minareler hazır katmandan basılır; pencere ve şerefe ışıkları üstüne eklenir
    c.globalAlpha = 1; c.drawImage(m.cami, 0, m.ust + (1 - q) * 90 * S, en, m.camiB);
    c.save(); c.translate(m.x, m.k + (1 - q) * 90 * S); c.scale(S, S);
    for (i = -5; i <= 5; i++) { a = yanan - Math.abs(i) * 60 - 120; pencere(i * 14, 89, 5, 8, a > 0 ? .85 + .15 * Math.exp(-a / 200) : .13 * q); }
    for (i = -12; i <= 12; i++) if (Math.abs(i * 24 * S) < en / 2 + 8 && m.k + 121 * S < boy) { a = yanan - Math.abs(i) * 60 - 260; pencere(i * 24, 121, 9, 17, a > 0 ? .62 : .07 * q); }
    c.restore();
    var is = yanan > 0 ? 1 : .32, pat = yanan > 0 ? 5 * Math.exp(-yanan / 260) : 0;
    [-1, 1].forEach(function (y) {
      var mx = m.x + y * 140 * S, my2 = m.y + (1 - q) * 300 * S;
      c.globalAlpha = 1; c.drawImage(m.minare, mx - 17 * S, my2 + 38 * S, 34 * S, m.minB);
      SEREFE.forEach(function (n) { parla(1, mx + n[0] * S, my2 + n[1] * S, (5.5 + pat) * S, .8 * is); });
      c.globalAlpha = .35 + .65 * is; c.fillStyle = '#FFE2AE'; c.beginPath(); SEREFE.forEach(function (n) { c.moveTo(mx + (n[0] + 1.15) * S, my2 + n[1] * S); c.arc(mx + n[0] * S, my2 + n[1] * S, 1.15 * S, 0, 6.3); }); c.fill();
    });
    // ipler ve lamba telleri
    a = yumus(oran01(t, MAHYA + 260, MAHYA + 860)); c.save(); c.translate(m.x, m.y); c.scale(S, S); c.translate(-180, 0);
    if (a > 0) for (var n = 0; n < 2; n++) { var l = []; for (i = 0; i <= 26 * a; i++) l.push([50 + 260 * i / 26, ipY(n, i / 26, t)]); yol(l); cizgi('#5E8F80', .9, .8); }
    c.beginPath(); m.sut.forEach(function (h) { if (h.u < a) { c.moveTo(h.x, ipY(h.t, h.u, t)); c.lineTo(h.x, ipY(h.t, h.u, t) + h.r); } }); cizgi('#5E8F80', .5, .32); c.restore();
    return e;
  }
  // Lambalar, gökteki ay-yıldız, yoldaşın ışığı
  function mahyaOn(t) {
    var m = film.m, S = m.S, yanan = t - YANIS, vur = guc(BAS, t), cekirdek = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], i, q, x, y;
    x = m.x; y = m.y + 92 * S; q = yumus(oran01(t, MAHYA + 650, MAHYA + 1400));
    parla(0, x - 4 * S, y, 64 * S, .17 * q); if (yanan > 0) parla(1, x + 9 * S, y, (20 + 30 * Math.exp(-yanan / 300)) * S, .55);
    c.save(); c.translate(x, y); q = (54 + (yanan > 0 ? 5 * vur : 0)) * S / 24; c.scale(q, q); c.translate(-12, -12); c.globalAlpha = .95 * yumus(oran01(t, MAHYA + 650, MAHYA + 1400)); c.fillStyle = RENK[0]; c.fill(AYY[0]); c.fillStyle = yanan > 0 ? RENK[1] : RENK[0]; c.fill(AYY[1]); c.restore();
    if (yanan > 0) parla(1, m.x, m.y + 272 * S, 160 * S, (.15 + .11 * vur) * Math.min(1, yanan / 400));
    m.par.forEach(function (o) {
      var h = o.m; if (!h.geldi) return;
      var ge = t - h.an, f = ge > 0 ? Math.exp(-ge / (h.t ? 160 : 200)) : 0, r;
      if (ge > 0) parla(h.t, o.x, o.y, ((h.t ? 8.5 : 6.5) + (h.t ? 4.5 : 7) * f) * S, (h.t ? .6 : .4) * (.8 + .45 * vur) * (.88 + .12 * Math.sin(t / 111 + h.c * 1.7 + h.r)) + f);
      r = (ge > 0 ? (h.t ? 1.8 : 1.45) + .7 * f : 1.25 + (h.t && t > YANIS - 760 ? .35 * Math.max(0, Math.sin(t / 45 + h.c)) : 0)) * S; i = h.t * 2 + (ge > 0 ? 1 : 0);
      cekirdek[i].moveTo(o.x + r, o.y); cekirdek[i].arc(o.x, o.y, r, 0, 6.3);
    });
    c.globalAlpha = 1; ['#2B4B41', '#FFFFFF', '#344B39', '#FFE6B8'].forEach(function (r, i) { c.fillStyle = r; c.fill(cekirdek[i]); });
    // yoldaşın ışığı: terminalin imlecinden çıkar, kavisle boş satırın ortasına varır
    var ucusAni = t - (YANIS - UCUS);
    if (ucusAni >= -120 && yanan < 0 && film.imlec) {
      if (!film.kaynak) film.kaynak = film.imlec();
      if (film.kaynak) {
        film.kaynak.classList.add('kehribar');
        film.kaynak.style.opacity = 1 - oran01(ucusAni, 0, 80);
      }
    }
    q = oran01(t, YANIS - UCUS, YANIS);
    if (q > 0 && yanan < 0) {
      if (!film.k) { var r = film.kaynak && film.kaynak.getBoundingClientRect(), k = tuval.getBoundingClientRect(); film.k = r ? { x: r.left - k.left + r.width / 2, y: r.top - k.top + r.height / 2 } : { x: en / 2, y: m.k }; }
      var A0 = film.k, sx = m.x, sy = m.y + 276 * S;
      for (i = 0; i < 18; i++) {
        var u = yumus(Math.max(0, q - i * .012)), v = 1 - u, kx = Math.min(en - 26, Math.max(A0.x, sx) + 96 * S), ky = (A0.y + sy) / 2;
        x = v * v * A0.x + 2 * v * u * kx + u * u * sx; y = v * v * A0.y + 2 * v * u * ky + u * u * sy;
        parla(1, x, y, (15 - i * .7) * S, (1 - i / 18) * .85 * Math.min(1, (18 - i) / 6)); if (!i) { c.globalAlpha = 1; c.beginPath(); c.arc(x, y, 3 * S, 0, 6.3); c.fillStyle = '#FFF1D6'; c.fill(); }
      }
    } else if (yanan >= 0 && yanan < 900) parla(1, m.x, m.y + 276 * S, (40 + 120 * yumusak(yanan / 900)) * S, .9 * (1 - yanan / 900));
    c.globalAlpha = 1;
  }

  // ---------- çizim ----------
  var RENK = ['#DDF5EB', '#F0AE4B', '#DDF5EB', '#7FC9AD'];
  function ciz(t) {
    kare = 0;
    if (!tuval || !tuval.isConnected || document.hidden) { once = 0; return; }
    var dt = Math.min(.033, once ? (t - once) / 1000 : .016), hareket = 0, i, o;
    if (once && !dalga && !sars && !savrul && !dokunus && son < t && t - once < 30) { iste(); return; }
    // telefon filme yetişemiyorsa tuval bir kez inceltilir: akıcılık keskinlikten önce gelir
    if (film && once && t - once < 200) { yavas += (t - once - yavas) * .08; if (yavas > 27 && dpr > 1.3) { dpr = 1.25; yavas = 16; tuval.width = en * dpr; tuval.height = boy * dpr; } }
    once = t;
    var ht = film ? film.saat() : 0, mahya = film && ht >= MAHYA, safak = 0;
    if (mahya && !film.m) mahyaKur();
    for (i = 0; i < p.length; i++) {
      o = p[i]; o.ox = o.x; o.oy = o.y;
      if (o.bas) {                                   // yağış: süreye bağlı, vuruşa tam yetişir
        var q = (t - o.bas) / o.sure;
        if (q < 0) { continue; }
        if (q >= 1) { o.bas = 0; o.x = o.tx; o.y = o.ty; o.vx = o.vy = 0; }
        else { q = 1 - Math.pow(1 - q, 3); o.x = o.tx; o.y = o.y0 + (o.ty - o.y0) * q; }
        hareket = 1; continue;
      }
      if (film) {
        if (mahya) mahyaHedef(o, ht);
        else if (o.h) dalgaYer(o, ht);
        else if (o.l && ht > KILIT) {                    // ikinci bölümde dalga sönükleşir, ortada kilit belirir
          o.tx = merkez.x + (o.l.u / 240 - .5) * merkez.b * .72; o.ty = merkez.y + (o.l.v / 240 - .5) * merkez.b * .72; o.k = 0; o.r = merkez.b * .0125;
        }
        hareket = 1;
      }
      if (savrul) { o.vx *= .985; o.vy *= .985; }
      else if (az.matches) { o.x = o.ox = o.tx; o.y = o.oy = o.ty; o.vx = o.vy = 0; }
      else {
        var hx = o.tx, hy = o.ty;
        if (o.toz && !(film && o.l && ht > KILIT && !mahya)) { hx += Math.sin(t / 3100 + o.f) * 9; hy += Math.cos(t / 2700 + o.f * 2) * 9; }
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
    if (film && ht >= YANIS && !film.yandi) { film.yandi = true; solgun = false; E.dokun('orta'); }
    if (mahya) safak = mahyaArka(ht);
    if (sars) { var gecen = Math.max(0, t - sars); if (gecen > 420) sars = 0; else c.translate(Math.sin(gecen / 26) * 9 * (1 - gecen / 420), 0); }
    isik = Math.max(0, isik - dt * 2.2);
    if (dalga) {
      var y = Math.max(0, (t - dalga) / 620);      // karenin zamanı vuruştan eski olabilir (yavaş telefon)
      if (y >= 1) dalga = null;
      else { c.beginPath(); c.arc(merkez.x, merkez.y, merkez.b * (.45 + (1 - Math.pow(1 - y, 3)) * 1.5), 0, 6.3); c.strokeStyle = RENK[1]; c.globalAlpha = .5 * (1 - y); c.lineWidth = 1.5; c.stroke(); }
    }
    var iz = new Path2D(), izVar = false, faz = t / 900;
    for (var kat = 0; kat < 4; kat++) {
      var yol = new Path2D();
      for (i = 0; i < p.length; i++) {
        o = p[i];
        if (o.k < 0 || o.bas && t < o.bas) continue;
        var kk = o.k === 1 && solgun ? 0 : o.k, sonuk = !film && !o.toz && oran < 1 && (nokta.px ? .5 : .5) - o.n.v > oran;
        if ((sonuk ? 2 : kk) !== kat) continue;
        var r = o.r;
        if (!o.toz && !film) r *= sonuk ? .62 : .9 + .16 * Math.sin((o.n.u * 5 - o.n.v * 3) * (nokta.px ? .008 : 1) - faz) + (o.k === 1 ? isik * .35 : 0);
        var hx2 = o.x - o.ox, hy2 = o.y - o.oy;
        if (!o.toz && hx2 * hx2 + hy2 * hy2 > 20) { iz.moveTo(o.x, o.y); iz.lineTo(o.x - hx2 * 1.7, o.y - hy2 * 1.7); izVar = true; }
        if (r < .85) yol.rect(o.x - r, o.y - r, r * 2, r * 2);
        else { yol.moveTo(o.x + r, o.y); yol.arc(o.x, o.y, r, 0, 6.3); }
      }
      c.globalAlpha = kat === 2 ? .2 : kat === 3 ? (film ? .46 * (1 - oran01(film.m ? film.m.g || 0 : 0, .16, .5)) : .26) : 1; c.fillStyle = RENK[kat]; c.fill(yol);
    }
    if (izVar) { c.globalAlpha = .28; c.strokeStyle = RENK[3]; c.lineWidth = Math.max(1, (film ? 2.4 : nokta.aralik * (nokta.px ? 1 : merkez.b)) * .5); c.lineCap = 'round'; c.stroke(iz); }
    if (mahya) {
      mahyaOn(ht);
      var gun = film.m.g;
      if (gun > .42) {                                   // ışık bütün ekrana yayılır, sonra çözülür; altındaki Şûra görünür
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        var doy = oran01(gun, .42, .84), cy = boy * (.86 - .3 * doy), R = Math.hypot(en, boy) * (.1 + 1.25 * doy * doy), h = c.createRadialGradient(en / 2, cy, 0, en / 2, cy, R);
        h.addColorStop(0, 'rgba(255,248,232,1)'); h.addColorStop(.45, 'rgba(255,244,218,.96)'); h.addColorStop(.78, 'rgba(252,214,146,.5)'); h.addColorStop(1, 'rgba(240,174,75,0)');
        c.globalAlpha = yumus(oran01(gun, .42, .62)); c.fillStyle = h; c.fillRect(0, 0, en, boy);
        c.globalAlpha = .86 * yumus(oran01(gun, .72, .85)); c.fillStyle = '#FFF8E8'; c.fillRect(0, 0, en, boy);
        c.globalCompositeOperation = 'destination-out'; c.globalAlpha = yumus(oran01(gun, .68, 1)); c.fillRect(0, 0, en, boy); c.globalCompositeOperation = 'source-over';
      }
      if (film.oranla) film.oranla(.98 + .02 * yumus(safak));
    }
    c.globalAlpha = 1;
    if (az.matches && !hareket && !dalga && !sars) return;
    if (!hareket && document.activeElement && document.activeElement.matches('input')) { setTimeout(iste, 250); return; }
    iste();
  }
  // Tek karedeki bir hata bütün sahneyi durdurmasın
  function guvenli(t) { try { ciz(t); } catch (e) { if (!(hatali++)) setTimeout(function () { throw e; }); if (hatali < 120) iste(); } }
  function iste() { if (!kare) kare = requestAnimationFrame(guvenli); }

  function olc(zorla) {
    if (!ev) return;
    var w = ev.clientWidth, h = ev.clientHeight;
    if (!w || !h || (!zorla && w === en && h <= boy)) return;       // klavye açılınca tuval küçülmez
    en = w; boy = Math.max(h, w === en && !zorla ? boy : h);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    tuval.width = en * dpr; tuval.height = boy * dpr; tuval.style.width = en + 'px'; tuval.style.height = boy + 'px';
    if (film) film.m = null; else p.forEach(function (o) { if (o.toz) toz(o); });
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
    // Ay-yıldız çözülür, ses dalgası olur, dalganın ışıkları mahyaya dizilir.
    // f: { saat(): müziğin süresi (ms), ad: yoldaşın adı, ust: terminal yazısının üstü, imlec(): ışığın çıkacağı yer }
    film: function (f) { film = f; yavas = 16; filmKur(); oran = 1; iste(); return S; },
    // Tuval artık uygulamanın üstünde durur; şafakta kendini siler, altındaki kabuk yaklaşır.
    safak: function (oranla) { if (film) film.oranla = oranla; return S; },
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
    // Sarı ışık yalnız yoldaşın adı yanınca görünür
    solgun: function () { solgun = true; return S; },
    sars: function () { if (!az.matches) sars = performance.now(); iste(); },
    kay: function (y) { if (tuval) tuval.style.transform = y ? 'translateY(' + -y + 'px)' : ''; },
    // Noktalar ekrandan dışarı saçılır, arkadaki akış görünür.
    sac: function () {
      savrul = true; film = null;
      p.forEach(function (o) {
        var x = o.x - merkez.x || 1, y = o.y - merkez.y || 1, m = Math.hypot(x, y), g = 260 + Math.random() * 900;
        o.bas = 0; o.vx = x / m * g; o.vy = y / m * g;
      });
      iste();
    },
    birak: function () { if (tuval) tuval.remove(); ev = null; dokunus = null; film = null; solgun = false; oran = 1; sekil = 'star-crescent'; nokta = []; p = []; en = boy = 0; }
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

  // ---------- kod düzenleyici: satırlar verilen anlarda, insan ritmiyle yazılır ----------
  // satirlar: [[ [renk, metin], ... ], ...]; anlar: [[başla, bitir], ...] ms; saat(): geçen süre
  E.kodYaz = function (kap, satirlar, anlar, saat) {
    var im = document.createElement('i'), l = satirlar.map(function (s) {
      var h = [], t = 0;                      // her harfin satır içindeki sırası, 0..1
      s.forEach(function (p) { for (var c of p[1]) { t += .55 + Math.random() * .9 + (/[.,:;({]/.test(c) ? 1.6 : 0); h.push([p[0], c, t]); } });
      h.forEach(function (x) { x[2] /= t; }); return h;
    }), no = -1, el = null, yazilan = 0, kare = 0, bitti = false;
    kap.className = 'ter kod'; kap.replaceChildren(); kap.setAttribute('aria-hidden', 'true');
    function ilerle(t) {
      while (no + 1 < l.length && t >= anlar[no + 1][0]) {
        if (el) { ekle(1); el.parentNode.classList.remove('et'); }
        no++; yazilan = 0;
        var r = document.createElement('div'); r.className = 'et'; r.innerHTML = '<u>' + (no + 1) + '</u><p></p>';
        kap.appendChild(r); el = r.lastChild; el.appendChild(im);
      }
      if (el) ekle((t - anlar[no][0]) / (anlar[no][1] - anlar[no][0]));
    }
    function ekle(o) {
      var h = l[no], once = yazilan;
      while (yazilan < h.length && h[yazilan][2] <= o + 1e-6) {
        var x = h[yazilan++], son = im.previousSibling;
        if (!son || son.className !== x[0]) { son = document.createElement('span'); son.className = x[0]; el.insertBefore(son, im); }
        son.textContent += x[1];
      }
      im.className = yazilan > once || yazilan < h.length ? 'yaziyor' : '';
    }
    (function don() { if (bitti || !kap.isConnected) return; ilerle(saat()); kare = requestAnimationFrame(don); })();
    return { bitir: function () { if (bitti) return; bitti = true; cancelAnimationFrame(kare); } };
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
        E.dokun('tik'); anons(); degisti();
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
