// ERKAM — mesaja basılı tutunca açılan menü, ifadeler, yanıt alıntısı ve iletme. Birebir sohbet ile meclis odası ortak kullanır.
// Hız için: baloncuğun kopyası çıkmaz, bulanıklık yoktur; perdede baloncuğun yeri açık bırakılır, yalnız saydamlık ve ölçek oynar.
(function (E) {
  'use strict';
  var esc = E.esc, ikon = E.ikon, IFADE = ['❤️', '🤲', '😂', '😮', '😢', '👍'], BOS = 8;
  function benimki(m) { var x = (m.ifadeler || []).filter(function (i) { return i.ben; })[0]; return x ? x.e : ''; }
  function gittiMi(m) { return typeof m.id === 'number'; }

  // ---------- baloncuğun altındaki ifade hapı ----------
  E.balonIfade = function (b, m, ilk) {
    var l = (m.ifadeler || []).slice().sort(function (a, c) { return c.n - a.n; }), h = E.$('.if', b), imza = l.map(function (i) { return i.e + i.n + i.ben; }).join();
    if (!l.length) { if (h) h.remove(); b.classList.remove('ifli'); return; }
    if (h && h._k === imza) return;
    var yeni = !h; if (yeni) { h = document.createElement('button'); h.className = 'if'; b.insertBefore(h, b.lastElementChild); b.classList.add('ifli'); }
    var n = l.reduce(function (t, i) { return t + i.n; }, 0); h._k = imza; h.classList.toggle('ben', l.some(function (i) { return i.ben; }));
    h.innerHTML = l.slice(0, 3).map(function (i) { return '<span>' + esc(i.e) + '</span>'; }).join('') + (n > 1 ? '<b>' + n + '</b>' : '');
    h.setAttribute('aria-label', 'İfadeler: ' + l.map(function (i) { return i.e + ' ' + i.n; }).join(', '));
    if (!ilk && h.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) h.animate([{ transform: yeni ? 'scale(.4)' : 'scale(.85)' }, { transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
  };
  // İfade önce ekranda değişir, sonra sunucuya gider; olmazsa eski hâline döner. s: { on: '' | 'oda_', ciz(m) }
  var ifadeSuren = new WeakMap(), duzenSuren = new WeakMap();      // mesaj başına tek istek; bu sırada gelen eski hâl ekrandakini ezmez
  E.ifadeBirak = function (m, e, s) {
    var eski = m.ifadeler || [], k = ifadeSuren.get(m); if (e === benimki(m)) e = '';
    var l = eski.map(function (i) { return i.ben ? { e: i.e, n: i.n - 1, ben: false } : i; }).filter(function (i) { return i.n > 0; });
    if (e) { var v = l.filter(function (i) { return i.e === e; })[0]; if (v) l = l.map(function (i) { return i === v ? { e: e, n: i.n + 1, ben: true } : i; }); else l.push({ e: e, n: 1, ben: true }); }
    m.ifadeler = l; s.ciz(m); E.dokun('hafif');
    if (k) { k.iste = e; return; }
    k = { eski: eski, iste: e }; ifadeSuren.set(m, k);
    (function yolla() {
      var g = k.iste;
      E.rpc(s.on + 'mesaj_ifade', { p_id: m.id, p_ifade: g || null }).then(function (y) {
        if (k.iste !== g) { if (Array.isArray(y)) k.eski = y; yolla(); return; }
        ifadeSuren.delete(m); if (Array.isArray(y)) m.ifadeler = y; s.ciz(m);
      }, function (h) {
        if (k.iste !== g) { yolla(); return; }
        ifadeSuren.delete(m); m.ifadeler = k.eski; s.ciz(m); E.tost(E.hataMetni(h), 'kotu');
      });
    })();
  };
  // Düzenleme de hemen görünür; art arda düzenlenirse son yazılan geçerlidir. s.yenile(m): baloncuğu yeniden kurar
  E.mesajDuzenle = function (m, metin, s) {
    var k = duzenSuren.get(m), ilk = !k; if (ilk) { k = { icerik: m.icerik, duzenlendi: m.duzenlendi }; duzenSuren.set(m, k); }
    k.iste = metin; m.icerik = metin; m.duzenlendi = true; s.yenile(m); if (!ilk) return;
    (function yolla() {
      var g = k.iste;
      E.rpc(s.on + 'mesaj_duzenle', { p_id: m.id, p_icerik: g }).then(function (y) {
        if (k.iste !== g) { k.icerik = g; k.duzenlendi = true; yolla(); return; }
        duzenSuren.delete(m); m.icerik = y.icerik; m.duzenlendi = true; s.yenile(m);
      }, function (h) {
        if (k.iste !== g) { yolla(); return; }
        duzenSuren.delete(m); m.icerik = k.icerik; m.duzenlendi = k.duzenlendi; s.yenile(m); E.tost(E.hataMetni(h), 'kotu');
      });
    })();
  };
  E.mesajKoru = function (v, y) { if (ifadeSuren.has(v)) y.ifadeler = v.ifadeler; if (duzenSuren.has(v)) { y.icerik = v.icerik; y.duzenlendi = v.duzenlendi; } };
  // Sunucudan gelen son hâli elimizdekine işler. Dönen: 'metin' (baloncuk yeniden kurulmalı), 'ifade' ya da ''
  E.mesajIsle = function (v, y) {
    if (!('ifadeler' in y)) return ''; E.mesajKoru(v, y);
    var metin = v.icerik !== y.icerik || !!v.duzenlendi !== !!y.duzenlendi || JSON.stringify(v.yanit || null) !== JSON.stringify(y.yanit || null), ifade = JSON.stringify(v.ifadeler || []) !== JSON.stringify(y.ifadeler || []);
    if (metin) { v.icerik = y.icerik; v.duzenlendi = y.duzenlendi; v.yanit = y.yanit; } if (ifade) v.ifadeler = y.ifadeler;
    return metin ? 'metin' : ifade ? 'ifade' : '';
  };

  // ---------- alıntı ----------
  E.yanitOzet = function (m, isim) { return { id: m.id, icerik: String(m.icerik).slice(0, 160), ek: m.ek && m.ek.t, benden: m.benden, isim: isim }; };
  E.yanitEl = function (y, isim) {
    var d = document.createElement('button'); d.className = 'yn'; d.dataset.y = y.id;
    d.innerHTML = '<b>' + esc(y.benden ? 'Sen' : y.isim || isim || 'Yoldaş') + '</b><span>' + esc(y.icerik) + '</span>'; return d;
  };
  // Alıntıya dokununca asıl mesaja gider
  E.yanitaGit = function (b) {
    if (!b) { E.tost('Bu mesaj daha yukarıda. Biraz yukarı kaydırıp yeniden dokun.'); return; }
    b.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    b.classList.remove('isik'); void b.offsetWidth; b.classList.add('isik'); setTimeout(function () { b.classList.remove('isik'); }, 1300);
  };
  E.balonDokun = function (kap, s) {          // alıntı, hap ve çift dokunuş
    var son = 0, sonB = null;
    // Renkli emojiler ilk çizimde yavaştır: sohbet açılınca görünmeden bir kez çizilir, menü beklemez
    if (!E.ifadeIsindi) { E.ifadeIsindi = true; setTimeout(function () { var e = document.createElement('div'); e.className = 'mm-isit'; e.setAttribute('aria-hidden', 'true'); e.textContent = IFADE.join(''); document.body.appendChild(e); setTimeout(function () { e.remove(); }, 900); }, 700); }
    kap.addEventListener('click', function (o) {
      var b = o.target.closest('.balon'), y = o.target.closest('.yn'); if (!b || !b._m) return;
      if (y) { E.yanitaGit(s.bul(+y.dataset.y)); return; }
      if (o.target.closest('.if')) { s.menu(b); return; }
      if (o.target.closest('a,button,.ek,.istisare') || !gittiMi(b._m)) return;
      if (sonB === b && o.timeStamp - son < 320) { son = 0; sonB = null; if (s.ozellik() && benimki(b._m) !== IFADE[0]) E.ifadeBirak(b._m, IFADE[0], s); } else { son = o.timeStamp; sonB = b; }
    });
  };

  // ---------- menü ----------
  function kose(x, y, X, Y, a, b, c, d) {
    function yay(r, u, v) { return 'A' + r + ' ' + r + ' 0 0 1 ' + u + ' ' + v; }
    return 'M' + (x + a) + ' ' + y + 'H' + (X - b) + yay(b, X, y + b) + 'V' + (Y - c) + yay(c, X - c, Y) + 'H' + (x + d) + yay(d, x, Y - d) + 'V' + (y + a) + yay(a, x + a, y) + 'z';
  }
  function tepeden(x, a, b) { return Math.max(a, Math.min(b, x)); }
  // s: { ic, on, ozellik(), sil(m, herkes), vazgec(m), yanitla(m), duzenle(m), hedef, ciz(m) }; nokta: parmağın yeri
  // Odada ayrıca: yazamaz() yanıt ve düzenlemeyi, silebilir() başkasının mesajını silmeyi, sabit(m) sabitleme satırını belirler; sikayet(m) iki yerde de vardır
  E.mesajMenu = function (b, s, nokta) {
    var m = b._m, gitti = gittiMi(m), yeniler = gitti && s.ozellik(), gif = m.ek && /^(gif|sesgif)$/.test(m.ek.t), yazili = !m.ek || E.altYazi(m), l = [];
    if (m.hata) { l.push(['refresh', 'Tekrar gönder', function () { E.kuyruk.gonder(m.q); }]); l.push(['close', 'Vazgeç, sil', function () { E.kuyruk.sil(m.q); s.vazgec(m); }, 1]); }
    var yazar = !(s.yazamaz && s.yazamaz()), sb = gitti && s.sabit && s.sabit(m);
    if (yeniler && yazar) l.push(['yanitla', 'Yanıtla', function () { s.yanitla(m); }]);
    if (yazili) l.push(['content-copy', 'Kopyala', function () { E.kopyala(m.icerik); }]);
    if (gitti && !m.istisare) l.push(['send', 'İlet', function () { E.ilet(m, s.hedef); }]);
    if (gif && gitti) l.push(['bookmark-outline', "GIF'i kaydet", function () { E.gifKaydet(m.ek); }]);
    if (sb) l.push(sb);
    if (yeniler && yazar && m.benden && !m.ek && !m.istisare && Date.now() - Date.parse(m.olusturma) < 9e5) l.push(['pencil-outline', 'Düzenle', function () { s.duzenle(m); }]);
    if (gitti && !m.benden && s.sikayet) l.push(['flag-outline', 'Şikâyet et', function () { s.sikayet(m); }]);
    if (gitti) l.push(['delete-outline', 'Sil', m.benden || s.silebilir && s.silebilir(m) ? null : function () { s.sil(m, false); }, 1]);
    if (!l.length) return;
    E.dokun('orta');
    var benim = benimki(m), kok = E.katmanAc((yeniler ? '<div class="mm-t" role="group" aria-label="İfade bırak">' + IFADE.concat(benim && IFADE.indexOf(benim) < 0 ? [benim] : []).slice(benim && IFADE.indexOf(benim) < 0 ? 1 : 0).map(function (e) { return '<button data-e="' + esc(e) + '"' + (e === benim ? ' class="on"' : '') + '><span>' + esc(e) + '</span></button>'; }).join('') + '<button data-arti aria-label="Bütün ifadeler">' + ikon('plus') + '</button></div>' : '') + '<div class="mm-l"></div>', 'mm');
    var sar = kok.parentNode, perde = sar.firstChild, t = E.$('.mm-t', kok), liste = E.$('.mm-l', kok), son = '', uz = null, kaydi = false, bitti = false, hazir = nokta.parmak ? Infinity : performance.now() + 200, saat;
    sar._acilisBitis = hazir;                    // açan dokunuşun kendisi ne seçsin ne kapatsın: parmak kalkana kadar tıklama sayılmaz
    function yaz(x) { l = x; liste.innerHTML = l.map(function (i, n) { return '<button data-i="' + n + '"' + (i[3] ? ' class="kir"' : '') + '>' + ikon(i[0]) + '<span>' + i[1] + '</span></button>'; }).join(''); }
    function yerles() {
      if (bitti) return; if (!b.isConnected) { E.katmanimiKapat(kok); return; }
      var k = kok.getBoundingClientRect(), r = b.getBoundingClientRect(), g = s.ic.getBoundingClientRect(), imza = [r.left, r.top, r.width, r.height, g.top, g.bottom, k.height, k.width, l.length].join(); if (imza === son) return; son = imza;
      var c = getComputedStyle(b), p = function (a) { return Math.min(parseFloat(c[a]) || 0, r.height / 2); }, x = r.left - k.left, y = Math.max(r.top, g.top) - k.top, X = r.right - k.left, Y = Math.min(r.bottom, g.bottom) - k.top, ust = r.top < g.top, alt = r.bottom > g.bottom, h = E.$('.if', b), kck = b.lastElementChild.getBoundingClientRect();
      if (kck.right > r.right) X = kck.right - k.left + 3; if (kck.left < r.left) x = kck.left - k.left - 3;      // çıkartmada saat baloncuktan geniş olabilir
      var yol = 'M0 0H' + perde.offsetWidth + 'V' + perde.offsetHeight + 'H0z' + kose(x, y, X, Y, ust ? 0 : p('borderTopLeftRadius'), ust ? 0 : p('borderTopRightRadius'), alt ? 0 : p('borderBottomRightRadius'), alt ? 0 : p('borderBottomLeftRadius'));
      if (h && !alt) { var q = h.getBoundingClientRect(), hy = Math.min(q.bottom, g.bottom) - k.top; if (hy > Y) { yol += kose(q.left - k.left, Y, q.right - k.left, hy, 0, 0, 12, 12); Y = hy; } }
      perde.style.clipPath = 'path(evenodd,"' + yol + '")';
      liste.classList.remove('sik'); var T = t ? t.offsetHeight + BOS : 0, L = liste.offsetHeight, us = y - BOS * 2, al = k.height - BOS * 2 - Y;
      function koy(e, ye, yukari) { var w = e.offsetWidth; e.style.left = tepeden(m.benden ? X - w : x, BOS, k.width - w - BOS) + 'px'; e.style.top = ye + 'px'; e.style.transformOrigin = (m.benden ? '90%' : '10%') + (yukari ? ' 100%' : ' 0'); }
      if (us < T + L && !(us >= T && al >= L) && al < T + L) { liste.classList.add('sik'); L = liste.offsetHeight; }        // kısa ekran: satırlar biraz sıkışır
      if (us >= T + L) { if (t) koy(t, y - T, 1); koy(liste, y - T - BOS - L, 1); }                                         // olağan: hepsi mesajın üstünde
      else if (us >= T && al >= L) { if (t) koy(t, y - T, 1); koy(liste, Y + BOS, 0); }                                    // en üstteki mesaj
      else if (al >= T + L) { if (t) koy(t, Y + BOS, 0); koy(liste, Y + BOS + T, 0); }
      else { var z = tepeden(nokta.y - k.top - T - L - 24, BOS, Math.max(BOS, k.height - BOS - T - L)); koy(liste, z, 1); if (t) koy(t, z + L + BOS, 1); }   // ekran boyu mesaj: parmağın üstünde
    }
    E.menuAcik = {}; yaz(l); yerles(); saat = setInterval(yerles, 120);     // arada yeni mesaj gelirse menü baloncukla birlikte yer değiştirir
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && liste.animate) [t, liste].forEach(function (e) { if (e) e.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 120, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
    sar._kapaninca = function () { bitti = true; clearInterval(saat); setTimeout(function () { document.removeEventListener('mousedown', odak, true); }, 60); var in_ = E.menuAcik; E.menuAcik = null; if (in_ && in_.alt && s.ic.isConnected) in_.alt(); document.removeEventListener('touchmove', izle); document.removeEventListener('touchend', birak); document.removeEventListener('touchcancel', birak); s.ic.style.overflowY = ''; };
    function calis(d) {
      if (!d || bitti) return;
      if (d.dataset.e) { E.katmanimiKapat(kok); E.ifadeBirak(m, d.dataset.e, s); return; }
      if (d.hasAttribute('data-arti')) { E.katmanimiKapat(kok); E.ifadeSec(function (e) { if (e !== benimki(m)) E.ifadeBirak(m, e, s); }); return; }
      var i = l[+d.dataset.i];
      if (!i[2]) { yaz([['delete-outline', 'Benden sil', function () { s.sil(m, false); }], ['delete-sweep-outline', 'Herkesten sil', function () { s.sil(m, true); }, 1]]); if (t) t.classList.add('git'); son = ''; yerles(); return; }   // kendi mesajı: aynı yerde iki seçenek
      E.katmanimiKapat(kok); i[2]();
    }
    function odak(o) { o.preventDefault(); }
    document.addEventListener('mousedown', odak, true);                            // yazı alanı seçiliyse klavye kapanmasın, mesaj yerinden oynamasın
    kok.addEventListener('click', function (o) { if (performance.now() > hazir) calis(o.target.closest('button')); });
    // Parmağını kaldırmadan kaydır, bırak: altındaki seçilir
    function izle(o) {
      var p = o.touches[0]; if (!p) return; if (!kaydi && Math.hypot(p.clientX - nokta.x, p.clientY - nokta.y) < 12) return; kaydi = true;
      var e = document.elementFromPoint(p.clientX, p.clientY), d = e && e.closest('.mm button'); if (d === uz) return;
      if (uz) uz.classList.remove('uz'); uz = d; if (d) { d.classList.add('uz'); E.dokun('tik'); }
    }
    function birak(o) { if (o.cancelable) o.preventDefault(); document.removeEventListener('touchmove', izle); document.removeEventListener('touchend', birak); document.removeEventListener('touchcancel', birak); s.ic.style.overflowY = ''; sar._acilisBitis = hazir = performance.now() + 120; var d = uz; uz = null; if (d) d.classList.remove('uz'); if (d && o.type === 'touchend') calis(d); }
    if (nokta.parmak) { s.ic.style.overflowY = 'hidden'; document.addEventListener('touchmove', izle, { passive: true }); document.addEventListener('touchend', birak, { passive: false }); document.addEventListener('touchcancel', birak); }
  };

  // ---------- bütün ifadeler ----------
  E.ifadeSec = function (sec) {
    var p = E.katmanAc('<div class="sc"><h3>İfade seç</h3></div><div class="yi if-hep">' + E.emojiler().map(function (k) { return '<h4>' + esc(k[0]) + '</h4><div>' + k[1].map(function (e) { return '<button>' + e + '</button>'; }).join('') + '</div>'; }).join('') + '</div>', 'yaprak');
    p.addEventListener('click', function (o) { var b = o.target.closest('.if-hep button'); if (b && E.katmanimiKapat(b)) sec(b.textContent); });
  };

  // ---------- iletme ----------
  E.ilet = function (m, haric) {
    var p = E.katmanAc('<div class="sc"><h3>Mesajı ilet</h3></div><label class="ara-kutu ilt-ara">' + ikon('magnify') + '<input placeholder="Yoldaş ara..." autocomplete="off" autocapitalize="none"></label><div class="yi ilt"><div class="yukleniyor"><div class="cark"></div></div></div>', 'yaprak');
    var kap = E.$('.ilt', p), g = E.$('input', p), hedefler = {}, bekle, sira = 0, kapali = false, hesap = E.veri, birak = [], dosya = null;
    p.parentNode._kapaninca = function () { kapali = true; clearTimeout(bekle); birak.forEach(function (f) { f(); }); };
    function satir(h, resim, ad, alt) { var x = hedefler[h] = hedefler[h] || {}; return '<div class="kisi-satir" data-h="' + esc(h) + '">' + resim + '<span><b>' + esc(ad) + '</b><span>' + esc(alt) + '</span></span><button' + (x.d ? ' disabled' : '') + '>' + (x.d || 'Gönder') + '</button></div>'; }
    function kisiler(l) { return l.filter(function (k) { return k && k.id !== haric && k.id !== E.ben.id; }).map(function (k) { return satir(k.id, E.avatar(k), k.isim || 'Yoldaş', '@' + (k.kunye || '')); }).join(''); }
    function ciz() {
      if (kapali || hesap !== E.veri || g.value.trim().length > 1) return; var o = (E.veri.odalar || []).filter(function (x) { return 'oda-' + x.id !== haric; }), s = kisiler((E.veri.sohbetler || []).map(function (x) { return x.kisi; })) + o.map(function (x) { return satir('oda-' + x.id, E.odaAvatar(x), x.ad, 'Meclis odası'); }).join('');
      kap.innerHTML = s || '<div class="bos-not">İletmek istediğin yoldaşın adını yaz.</div>';
    }
    Promise.all([E.veri.sohbetler ? 0 : E.sohbetleriYukle(), E.veri.odalar ? 0 : E.rpc('odalarim').then(function (d) { if (hesap === E.veri) E.veri.odalar = d || []; }, function () { /* odasız da olur */ })]).then(ciz, ciz);
    g.oninput = function () {
      clearTimeout(bekle); var q = g.value.trim(), n = ++sira; if (q.length < 2) { ciz(); return; }
      bekle = setTimeout(function () { E.rpc('ara', { p_q: q }).then(function (d) { if (n === sira && !kapali) kap.innerHTML = kisiler((d && d.yoldaslar) || []) || '<div class="bos-not">Yoldaş bulunamadı.</div>'; }, function (h) { if (n === sira) kap.innerHTML = '<div class="bos-not">' + esc(E.hataMetni(h)) + '</div>'; }); }, 300);
    };
    // Sohbet fotoğrafı yalnız iki tarafa açıktır: iletilince yeni konuşma için yeniden yüklenir
    function hazirla() {
      if (!m.ek || !m.ek.y || /^https:/.test(m.ek.y)) return Promise.resolve({ ek: m.ek });
      dosya = dosya || E.dosyaAl(m.ek.y); return dosya.then(function (d) { var tur = /\.jpg$/.test(m.ek.y) ? 'image/jpeg' : /\.webp$/.test(m.ek.y) ? 'image/webp' : 'image/gif', b = d.type === tur ? d : new Blob([d], { type: tur }); return { ek: Object.assign({}, m.ek, { y: URL.createObjectURL(b) }), dosya: b }; }, function (h) { dosya = null; throw h; });
    }
    kap.addEventListener('click', function (o) {
      var d = o.target.closest('button'), r = d && d.closest('[data-h]'); if (!r || d.disabled) return; var h = r.dataset.h;
      function durum(y, kapaliMi) { hedefler[h].d = kapaliMi ? y : ''; E.$$('[data-h]', kap).forEach(function (x) { if (x.dataset.h !== h) return; var b = E.$('button', x); b.disabled = kapaliMi; b.textContent = y; }); }
      durum('Gidiyor', true); E.dokun('hafif');
      hazirla().then(function (x) {
        if (hesap !== E.veri) return; var q = E.kuyruk.yeni(h, m.icerik, x.ek, x.dosya);
        if (!kapali) birak.push(E.kuyruk.dinle(h, function (z, olay, veri) { if (z !== q) return; if (olay === 'onay') { durum('Gitti', true); if (!E.yigin.length || E.ekran === 'mesajlar') E.sohbetleriYukle(); } else if (olay === 'durum' && q.hata) { durum('Tekrar dene', false); E.kuyruk.sil(q); E.tost(E.hataMetni(veri), 'kotu'); } }));
        E.kuyruk.gonder(q);
      }).catch(function (e) { durum('Tekrar dene', false); E.tost(E.hataMetni(e), 'kotu'); });
    });
  };
})(window.E);
