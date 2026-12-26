// ERKAM — Mesajlar: basılı tutup seçerek silme, sohbeti temizleme ve noktalı kilit
(function (E) {
  'use strict';
  var esc = E.esc, ikon = E.ikon, az = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- sunucu işleri ----------
  // Mesajlar yalnız benden silinir; karşı taraf görmeye devam eder. kalsin: içi boşalan sohbet listede dursun
  function temizle(tur, id, kalsin) {
    return tur === 'oda' ? E.rpc('oda_temizle', { p_oda: id }).then(function (r) { E.yerel('meclis/' + id, null); return r; })
      : E.rpc('sohbet_temizle', { p_kisi: id, p_kalsin: !!kalsin }).then(function (r) { E.yerel('oda/' + id, null); return r; });
  }
  function cik(id, yeni) { var p = { p_oda: id }; if (yeni) p.p_yeni = yeni; return E.rpc('oda_ayril', p).then(function (r) { E.yerel('meclis/' + id, null); return r; }); }
  function hata(h) { E.tost(E.hataMetni(h), 'kotu'); }
  function listeAl(tur) {
    var hesap = E.veri; if (tur === 'oda') return E.rpc('odalarim').then(function (d) { if (hesap !== E.veri) return; E.veri.odalar = d || []; if (E.ekran === 'mesajlar' && E._mesajCiz) E._mesajCiz(); }, function () { /* sonraki açılışta gelir */ });
    return E.sohbetleriYukle();
  }

  // ---------- listede seçme ----------
  var sec = null;      // { tur: 'sohbet' | 'oda', l: Set, cubuk }
  function acik() { if (sec && !sec.cubuk.isConnected) sec = null; return !!sec; }
  function satirlar() { return E.$$('#mesaj-liste .sohbet-satir'); }
  function kayit(tur) { return (tur === 'oda' ? E.veri.odalar : (E.veri.sohbetler || []).map(function (s) { return s.kisi && Object.assign({ satir: s }, s.kisi); })) || []; }
  E.secimAcik = acik;
  E.secimSinif = function (id) { return acik() && sec.l.has(id) ? ' secili' : ''; };
  function bitir() {
    if (!sec) return; var c = sec.cubuk; sec = null;
    satirlar().forEach(function (s) { s.classList.remove('secili'); s.removeAttribute('aria-selected'); });
    var y = E.$('#yuzen-kok'); if (y) y.classList.remove('saklan');
    if (c.animate && !az.matches && c.isConnected) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: 'ease-in', fill: 'forwards' }).onfinish = function () { c.remove(); }; else c.remove();
    c.inert = true; if (E.cubukBak) E.cubukBak();
  }
  E.secimBitir = bitir;
  E.secimGeri = function () { if (!acik() || E.ekran !== 'mesajlar') return false; bitir(); return true; };
  function ciz() {
    if (!acik()) return;
    satirlar().forEach(function (s) { var v = sec.l.has(s.dataset.id); s.classList.toggle('secili', v); s.setAttribute('aria-selected', v); });
    if (!sec.l.size) { bitir(); return; }
    E.$('h2', sec.cubuk).textContent = sec.l.size + ' seçildi';
  }
  function basla(satir) {
    var oda = satir.classList.contains('oda-satir'), c = document.createElement('div'), k = E.$('#kabuk');
    c.className = 'ust sec-ust'; c.setAttribute('role', 'toolbar');
    c.innerHTML = '<button class="ikb yesil" data-s="bit" aria-label="Seçimi bırak">' + ikon('close') + '</button><h2 aria-live="polite"></h2>' +
      (oda ? '<button class="ikb" data-s="tem" aria-label="Sohbeti temizle">' + ikon(E.TEMIZ_IKON) + '</button>' : '') +
      '<button class="ikb kir" data-s="sil" aria-label="' + (oda ? 'Odadan çık ve sil' : 'Sohbeti sil') + '">' + ikon(oda ? 'logout' : 'delete-outline') + '</button>';
    c.onclick = function (o) { var b = o.target.closest('[data-s]'); if (!b || E.katmanlar.length || E.yigin.length || !acik()) return; if (b.dataset.s === 'bit') bitir(); else sor(b.dataset.s); };
    k.appendChild(c); sec = { tur: oda ? 'oda' : 'sohbet', l: new Set([satir.dataset.id]), cubuk: c };
    if (c.animate && !az.matches) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
    var y = E.$('#yuzen-kok'); if (y) y.classList.add('saklan');
    E.dokun('orta'); ciz(); if (E.cubukBak) E.cubukBak();
  }
  function sor(is) {
    var tur = sec.tur, l = Array.from(sec.l), hesap = E.veri, bil = kayit(tur).filter(function (x) { return x && sec.l.has(x.id); }), n = l.length, ilk = bil[0] || {}, oda = tur === 'oda', kurucu = bil.some(function (x) { return x.rolum === 'kurucu' && x.uye_sayisi > 1; }), tek = bil.some(function (x) { return x.uye_sayisi === 1; });
    var b, m, e;
    if (is === 'tem') { b = n > 1 ? n + ' sohbet temizlensin mi?' : 'Sohbet temizlensin mi?'; m = 'Mesajlar yalnız senden silinir, ' + (n > 1 ? 'odalarda' : 'odada') + ' kalırsın.'; e = 'Temizle'; }
    else if (oda) {
      b = n > 1 ? n + ' odadan çıkılsın mı?' : 'Odadan çıkılsın mı?'; e = 'Çık ve sil';
      m = (n > 1 ? 'Listenden de silinirler.' : (ilk.ad || 'Oda') + ' listenden de silinir.') + ' Yeniden girmek için davet gerekir.' + (kurucu ? ' Kurucusu olduğun odada kuruculuk ' + 'en eski yoldaşa geçer.' : '') + (tek ? ' Tek kişi kaldığın oda tamamen kapanır.' : '');
    } else { b = n > 1 ? n + ' sohbet silinsin mi?' : 'Sohbet silinsin mi?'; m = 'Mesajlar yalnız senden silinir' + (n > 1 ? ' ve sohbetler' : ' ve sohbet') + ' listenden kalkar.'; e = 'Sil'; }
    E.sor(b, m, e, true).then(function (evet) {
      if (!evet || hesap !== E.veri) return; bitir();
      var h1 = null, olan = [];
      Promise.all(l.map(function (id) { return (is === 'tem' ? temizle(tur, id) : oda ? cik(id) : temizle(tur, id)).then(function () { olan.push(id); }, function (h) { h1 = h1 || h; }); })).then(function () {
        if (hesap !== E.veri) return; if (h1) hata(h1); if (!olan.length) return; E.dokun(is === 'tem' ? 'basari' : 'sil');
        kapan(is === 'tem' ? [] : olan, function () {
          if (hesap !== E.veri) return;
          if (is !== 'tem') { if (oda) E.veri.odalar = (E.veri.odalar || []).filter(function (x) { return olan.indexOf(x.id) === -1; }); else { E.veri.sohbetler = (E.veri.sohbetler || []).filter(function (x) { return !x.kisi || olan.indexOf(x.kisi.id) === -1; }); E.yerel('sohbet', E.veri.sohbetler); } if (E._mesajCiz) E._mesajCiz(); }
          listeAl(tur); E.beniYenile();
        });
      });
    });
  }
  // Silinen satırlar yerinde kapanır, alttakiler yukarı kayar
  function kapan(l, sonra) {
    var s = satirlar().filter(function (x) { return l.indexOf(x.dataset.id) !== -1; });
    if (!s.length || az.matches || !s[0].animate || E.ekran !== 'mesajlar') { sonra(); return; }
    s.forEach(function (x) { var b = x.offsetHeight; x.style.overflow = 'hidden'; x.style.pointerEvents = 'none'; x.animate([{ height: b + 'px', opacity: 1 }, { height: b + 'px', opacity: 0, offset: .4 }, { height: 0, paddingTop: 0, paddingBottom: 0, borderWidth: 0, opacity: 0 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }); });
    setTimeout(sonra, 245);
  }
  // Mesajlar ekranı kurulunca bir kez bağlanır
  E.secimBagla = function (kap) {
    var z, x, y, basilan = null, dokunus = 0, acilan = -1;      // bir dokunuş yalnız bir kez seçer; aynı dokunuşun ardından gelen tıklama sayılmaz
    function birak() { clearTimeout(z); z = null; }
    function tut(s) {
      birak(); if (!s.isConnected) s = satirlar().filter(function (k) { return k.dataset.id === s.dataset.id; })[0] || s;      // liste bu sırada tazelendiyse satırın yenisi
      if (acilan === dokunus || !s.isConnected || E.katmanlar.length || E.yigin.length || E.$('#cekmece-kok').firstChild) return; acilan = dokunus; if (acik()) degis(s); else basla(s); }
    function degis(s) { var id = s.dataset.id; if (sec.l.has(id)) sec.l.delete(id); else sec.l.add(id); E.dokun('hafif'); ciz(); }
    kap.addEventListener('touchstart', function (o) { birak(); dokunus++; var s = o.touches.length === 1 && o.target.closest('.sohbet-satir'); basilan = s ? s.dataset.id : null; if (!s) return; x = o.touches[0].clientX; y = o.touches[0].clientY; z = setTimeout(tut, 380, s); }, { passive: true });
    kap.addEventListener('touchmove', function (o) { if (z && Math.hypot(o.touches[0].clientX - x, o.touches[0].clientY - y) > 9) birak(); }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (a) { kap.addEventListener(a, birak, { passive: true }); });
    kap.addEventListener('contextmenu', function (o) { var s = o.target.closest('.sohbet-satir'); if (!s) return; o.preventDefault(); if (o.pointerType === 'mouse') { dokunus++; tut(s); acilan = -1; } else tut(s); });
    kap.addEventListener('click', function (o) {
      var s = o.target.closest('.sohbet-satir'), ayni = acilan === dokunus; if (ayni) { acilan = -1; o.stopPropagation(); o.preventDefault(); return; }
      if (s && basilan && basilan !== s.dataset.id) { basilan = null; o.stopPropagation(); o.preventDefault(); return; }      // parmak kalkmadan liste yeniden sıralandı
      basilan = null; if (s && acik()) { o.stopPropagation(); o.preventDefault(); degis(s); }
    }, true);
  };
  // Liste baştan çizilince: artık olmayan sohbet seçili kalmasın
  E.secimTazele = function () { if (!acik()) return; if ((sec.tur === 'oda') !== (E.veri.mesajCip === 'meclis')) { bitir(); return; } var v = new Set(kayit(sec.tur).filter(Boolean).map(function (k) { return k.id; })); sec.l.forEach(function (id) { if (!v.has(id)) sec.l.delete(id); }); ciz(); };
  var git0 = E.git; E.git = function (e) { if (e !== 'mesajlar') bitir(); return git0.apply(this, arguments); };

  // ---------- sohbetin içindeki üç nokta ----------
  function acikSayfa(ad) { var t = E.yigin[E.yigin.length - 1]; return t && t.ad === ad ? t : null; }
  E.is['sohbet-menu'] = function (el) {
    var oda = !!acikSayfa('oda'); if (!oda && !acikSayfa('sohbet')) return; if (document.activeElement && document.activeElement.matches('textarea')) document.activeElement.blur();
    E.acilirMenu(el, (oda ? '<button data-is="oda-bilgi-ac">' + ikon('information-outline') + 'Oda bilgisi</button>' : '') + '<button data-is="sohbet-temizle">' + ikon(E.TEMIZ_IKON) + 'Sohbeti temizle</button><i></i>' +
      '<button class="kir" data-is="sohbet-sil">' + ikon(oda ? 'logout' : 'delete-outline') + (oda ? 'Odadan çık ve sil' : 'Sohbeti sil') + '</button>');
  };
  E.is['oda-bilgi-ac'] = function () { E.katmanKapat(); E.is['oda-bilgi'](); };
  E.is['sohbet-temizle'] = function () {
    E.katmanKapat(); var t = acikSayfa('oda') || acikSayfa('sohbet'), oda = t && t.ad === 'oda', hesap = E.veri; if (!t) return;
    E.sor('Sohbet temizlensin mi?', 'Mesajlar yalnız senden silinir, ' + (oda ? 'odadakiler' : t.kisiAd()) + ' görmeye devam eder.', 'Temizle', true).then(function (e) {
      if (!e || hesap !== E.veri) return;
      var l = t.kimlikler ? t.kimlikler() : null;      // yanıt beklenirken gelen yeni mesaj silinenlere karışmasın
      temizle(t.ad, oda ? t.odaId : t.kisiId, true).then(function () { if (hesap !== E.veri) return; E.dokun('basari'); if (l) t.bosalt(l); if (oda) E.veri.odalar = null; }).catch(hata);
    });
  };
  E.is['sohbet-sil'] = function () {
    E.katmanKapat(); var t = acikSayfa('oda') || acikSayfa('sohbet'), hesap = E.veri; if (!t) return;
    if (t.ad === 'oda') {
      E.odaAyrilSor(t, 'Odadan çıkılsın mı?', 'Listenden de silinir. Yeniden girmek için davet gerekir.', 'Çık ve sil', function () { E.yerel('meclis/' + t.odaId, null); E.veri.odalar = (E.veri.odalar || []).filter(function (x) { return x.id !== t.odaId; }); E.sayfamiKapat(t.el); });
      return;
    }
    E.sor('Sohbet silinsin mi?', 'Mesajlar yalnız senden silinir ve sohbet listenden kalkar.', 'Sil', true).then(function (e) {
      if (!e || hesap !== E.veri) return;
      temizle('sohbet', t.kisiId).then(function () {
        if (hesap !== E.veri) return; E.dokun('sil'); E.veri.sohbetler = (E.veri.sohbetler || []).filter(function (s) { return !s.kisi || s.kisi.id !== t.kisiId; }); E.yerel('sohbet', E.veri.sohbetler);
        t.silindi = true; E.sayfamiKapat(t.el); if (E._mesajCiz && E.ekran === 'mesajlar') E._mesajCiz();
      }).catch(hata);
    });
  };
  // Ekrandaki balonlar sırayla yükselip söner, sonra liste boşalır
  E.balonlariUcur = function (ic, sonra) {
    var r = ic.getBoundingClientRect(), l = az.matches || !ic.animate ? [] : E.$$('.balon:not(.bekleyen,.basarisiz),.oda-sis', ic).filter(function (b) { var q = b.getBoundingClientRect(); return q.bottom > r.top && q.top < r.bottom; });
    if (!l.length) { sonra(); return; }
    var ara = Math.min(22, 260 / l.length); ic.inert = true;
    l.forEach(function (b, i) { b.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px) scale(.97)' }], { duration: 200, delay: i * ara, easing: 'ease-in', fill: 'forwards' }); });
    setTimeout(function () { ic.inert = false; sonra(); }, l.length * ara + 210);
  };

  // ---------- noktalı kilit: ilk açılıştaki kilidin küçüğü ----------
  // Noktalar ekran açılınca toplanır, dokununca dağılıp yeniden dizilir. Yerine oturunca durur: beklerken pil harcamaz.
  var B = 64, bellek = null, durum = null;
  function noktalar() {
    if (bellek) return bellek;
    var t = document.createElement('canvas'), x, d, a = 240 / 26, l = []; t.width = t.height = 240; x = t.getContext('2d', { willReadFrequently: true }); x.scale(10, 10); x.fill(new Path2D(window.IKON['lock']), 'evenodd'); d = x.getImageData(0, 0, 240, 240).data;
    for (var y = a / 2, s = 0; y < 240; y += a * .866, s++) for (var u = a / 2 + (s % 2) * a / 2; u < 240; u += a) if (d[((y | 0) * 240 + (u | 0)) * 4 + 3] > 120) l.push([u / 240 - .5, y / 240 - .5]);
    return bellek = l;
  }
  E.kilitHtml = function () { return '<canvas class="nk-kilit" width="' + B * 3 + '" height="' + B * 3 + '" aria-hidden="true"></canvas>'; };
  E.kilitKur = function (c) {
    if (!c) return;
    var x = c.getContext('2d'), boy = B * .78, p = noktalar().map(function (n) { return { u: n[0], w: n[1], x: B / 2 + (Math.random() - .5) * B, y: B / 2 + (Math.random() - .5) * B, vx: 0, vy: 0, s: 70 + Math.random() * 60 }; }), kare = 0, once = 0, son = 0, toz = [], i;
    for (i = 0; i < 7; i++) toz.push([Math.random() * B, Math.random() * B, .4 + Math.random() * .5]);
    if (az.matches) p.forEach(otur);
    function otur(o) { o.x = B / 2 + o.u * boy; o.y = B / 2 + o.w * boy; o.vx = o.vy = 0; }
    function ciz(t) {
      kare = 0; if (!c.isConnected) { if (durum === is) durum = null; return; }
      if (!c.offsetParent || document.hidden) { p.forEach(otur); }      // görünmüyorken oynatma, yerinde bırak
      var dt = Math.min(.032, (t - once) / 1000 || .016), g = getComputedStyle(c), hiz = 0, r0 = boy / 26 * .4; once = t;
      x.setTransform(3, 0, 0, 3, 0, 0); x.clearRect(0, 0, B, B); x.beginPath();
      p.forEach(function (o) {
        var tx = B / 2 + o.u * boy, ty = B / 2 + o.w * boy, d = 2 * Math.sqrt(o.s) * .86;
        o.vx += ((tx - o.x) * o.s - o.vx * d) * dt; o.vy += ((ty - o.y) * o.s - o.vy * d) * dt; o.x += o.vx * dt; o.y += o.vy * dt; hiz = Math.max(hiz, Math.abs(o.vx) + Math.abs(o.vy), Math.abs(tx - o.x) + Math.abs(ty - o.y));
        var r = r0 * (.93 + .15 * Math.sin((o.u * 5 - o.w * 3) - t / 620)); x.moveTo(o.x + r, o.y); x.arc(o.x, o.y, r, 0, 6.3);
      });
      x.fillStyle = g.color; x.fill(); x.globalAlpha = .4; x.beginPath(); toz.forEach(function (o) { x.moveTo(o[0] + o[2], o[1]); x.arc(o[0], o[1], o[2], 0, 6.3); }); x.fill(); x.globalAlpha = 1;
      if (hiz > .25) son = t; if (!document.hidden && c.offsetParent && !az.matches && t - son < 2600) kare = requestAnimationFrame(ciz);
    }
    function iste() { if (!kare) { once = 0; son = performance.now(); kare = requestAnimationFrame(ciz); } else son = performance.now(); }
    var is = durum = { iste: iste, sac: function () { p.forEach(function (o) { o.x = B / 2 + (Math.random() - .5) * B; o.y = B / 2 + (Math.random() - .5) * B; o.vx = o.vy = 0; if (az.matches) otur(o); }); iste(); } };
    c.onclick = function (o) {
      var r = c.getBoundingClientRect(), mx = o.clientX - r.left, my = o.clientY - r.top; E.dokun('hafif'); if (az.matches) return;
      p.forEach(function (n) { var dx = n.x - mx, dy = n.y - my, m = Math.max(6, Math.hypot(dx, dy)), g = Math.min(380, 5200 / m); n.vx += dx / m * g; n.vy += dy / m * g; }); iste();
    };
    iste();
  };
  E.kilitOyna = function () { if (durum) durum.sac(); };
  new MutationObserver(function () { if (durum) durum.iste(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema', 'data-renk'] });
})(window.E);
