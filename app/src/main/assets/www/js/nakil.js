// ERKAM — Nakil (yeniden paylaşma), İktibas (alıntı), Tadil (düzenleme), Görülme, Seçkin, Uzlet
(function () {
  'use strict';
  var E = window.E, esc = E.esc, ikon = E.ikon;

  // 1234 → "1,2B", 1500000 → "1,5Mn"
  E.sayiKisa = function (n) {
    n = +n || 0;
    if (n < 1000) return String(n);
    if (n < 1e6) return (n / 1000).toFixed(n < 1e4 ? 1 : 0).replace('.', ',').replace(',0', '') + 'B';
    return (n / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + 'Mn';
  };

  // ---------- İktibas kartı (alıntılanan kelam) ----------
  E.iktibasHtml = function (q) {
    if (!q || q.silindi) return '<div class="iktibas silik">' + ikon('format-quote-open') + 'Bu kelam artık mecliste yok.</div>';
    var y = q.yazar || {}, m = (q.medya || [])[0], gorsel = '';
    if (m) {
      var yol = m.tur === 'video' ? m.kapak : m.yol;
      if (yol) gorsel = '<span class="ik-g' + (m.tur === 'video' ? ' v' : '') + '"><img src="' + esc(E.gorselUrl(yol)) + '" alt="" loading="lazy">' + (m.tur === 'video' ? ikon('play') : '') + '</span>';
    }
    return '<button class="iktibas" data-is="kelam-ac" data-id="' + esc(q.id) + '">' +
      '<span class="ik-bas">' + E.avatar(y) + '<b>' + esc(y.isim || 'Yoldaş') + '</b>' + E.rozetVar(y) + '<small>@' + esc(y.kunye || '') + ' · ' + esc(E.kelamSure(q.olusturma)) + '</small></span>' +
      '<span class="ik-ic">' + (q.icerik ? '<span class="ik-m">' + esc(q.icerik) + '</span>' : '') + gorsel + '</span></button>';
  };

  // ---------- Nakil düğmesi: Naklet / İktibas Et ----------
  function nakilGuncelle(id, r) {
    E.$$('[data-kelam="' + id + '"]').forEach(function (kart) {
      var b = E.$('.alt-satir .n', kart);
      if (!b) return;
      b.className = 'n' + (r.nakledildi ? ' acik' : '');
      b.innerHTML = ikon('repeat') + '<span>' + E.sayiKisa(r.nakil_sayisi) + '</span>';
    });
    var k = E._kelamVeri[id];
    if (k) { k.nakledildi = r.nakledildi; k.nakil_sayisi = r.nakil_sayisi; }
  }
  E.is.nakil = function (el) {
    var id = el.getAttribute('data-id'), k = E._kelamVeri[id] || {};
    var gizli = k.yazar && k.yazar.izole && !(E.ben && k.yazar.id === E.ben.id);
    var y = E.katmanAc('<div class="nkl">' +
      '<button class="nkl-s' + (k.nakledildi ? ' geri' : '') + '" data-n="naklet"' + (gizli ? ' disabled' : '') + '><span>' + ikon(k.nakledildi ? 'repeat-off' : 'repeat') + '</span><div><b>' + (k.nakledildi ? 'Nakli Geri Al' : 'Naklet') + '</b><small>' +
        (gizli ? 'Gizli hesabın kelamı naklolunamaz' : k.nakledildi ? 'Yoldaşlarının akışından kaldır' : 'Kelamı kendi adınla yoldaşlarına ilet') + '</small></div></button>' +
      '<button class="nkl-s" data-n="iktibas"' + (gizli ? ' disabled' : '') + '><span>' + ikon('format-quote-open') + '</span><div><b>İktibas Et</b><small>Kendi sözünle birlikte paylaş</small></div></button>' +
      '<button class="nkl-v" data-is="katman-kapat">Vazgeç</button></div>', 'yaprak kisa');
    y.onclick = function (o) {
      var b = o.target.closest('[data-n]');
      if (!b || b.disabled || k._nakilBekle) return;
      if (b.getAttribute('data-n') === 'iktibas') { E.katmanKapat(); E.iktibasEt(k); return; }
      b.disabled = true; k._nakilBekle = true;
      var eski={nakledildi:!!k.nakledildi,nakil_sayisi:k.nakil_sayisi||0};
      E.katmanKapat(); if (!eski.nakledildi) E.dokun('hafif');
      nakilGuncelle(id,{nakledildi:!eski.nakledildi,nakil_sayisi:Math.max(0,eski.nakil_sayisi+(eski.nakledildi?-1:1))});
      E.rpc('kelam_nakil', { p_id: id }).then(function (r) {
        k._nakilBekle = false;
        if (!r) throw new Error('baglanti');
        nakilGuncelle(id, r);
        E.dokun(r.nakledildi ? 'basari' : 'hafif');
        if (E.ekran === 'sura' && E._suraListe && !E.yigin.length) E._suraListe.yenile();
      }).catch(function (h) { k._nakilBekle = false; nakilGuncelle(id,eski); b.disabled = false; E.tost(E.hataMetni(h), 'kotu'); });
    };
  };
  E.iktibasEt = function (k) {
    if (!k || !k.id) return;
    E._nesirIktibas = { id: k.id, icerik: k.icerik, medya: k.medya, olusturma: k.olusturma, yazar: k.yazar };
    E.is.nesret();
  };

  // ---------- Tadil: kelam olduğu yerde düzenlenir ----------
  var tadil = null;
  E.tadilGeri = function () { if (!tadil || !tadil.gorunur()) return false; tadil.vazgec(); return true; };
  E.is['kelam-tadil'] = function (el) {
    var id = el.getAttribute('data-id'), k = E._kelamVeri[id], t = E.yigin.length && E.yigin[E.yigin.length - 1], kok = t ? t.el : E.$('#kabuk'), hesap = E.veri;
    if (!k && t && t.veri && t.veri.kelam && t.veri.kelam.id === id) k = t.veri.kelam;
    if (!k) return;
    E.katmanKapat(); if (tadil) { tadil.vazgec(function () { E._menuKart = null; E.is['kelam-tadil'](el); }); return; }
    function bul() { var l = E.$$('[data-kelam="' + id + '"]', kok).filter(function (x) { return !x.closest('.sakli-akis'); }); return l.indexOf(E._menuKart) !== -1 ? E._menuKart : l[0]; }
    var bitis = new Date(k.olusturma).getTime() + 9e5, muhurlu = !k.ust_id, eskiM = (k.muhurler || []).map(function (m) { return '#' + m; }).join(' ');
    var y = document.createElement('div'), kart = null, kayit = false, bitti = false; y.className = 'tdy';
    y.innerHTML = '<textarea maxlength="500" rows="1" aria-label="Kelam">' + esc(k.icerik || '') + '</textarea>' +
      (muhurlu ? '<input placeholder="#mühür" aria-label="Mühürler" autocapitalize="none" autocomplete="off" value="' + esc(eskiM) + '">' : '') +
      '<div class="tdy-a">' + ikon('clock-outline') + '<span></span><button class="tdy-v">Vazgeç</button><button class="dolu">Kaydet</button></div>';
    var alan = E.$('textarea', y), mi = E.$('input', y), g = E.$('.dolu', y), sure = E.$('.tdy-a span', y);
    function yer() {
      if (bitti || y.isConnected) return;
      var odak = kart && y._odak; kart = bul(); if (!kart || hesap !== E.veri) { bitir(); return; }
      kart.classList.add('tdl-acik'); kart.parentNode.classList.add('tadilde'); kart.insertBefore(y, E.$('.metin', kart));
      if (odak) odak.focus({ preventScroll: true });
    }
    function dk() { var n = Math.ceil((bitis - Date.now()) / 60000); sure.textContent = n > 0 ? n + ' dk' : 'Süre doldu'; if (!kayit) g.disabled = n <= 0; }
    // Akış tazelenip kart yeniden çizilirse yazılan yazı yeni karta taşınır
    var goz = new MutationObserver(yer), saat = setInterval(dk, 5000);
    function bitir() {
      if (bitti) return; bitti = true; goz.disconnect(); clearInterval(saat); if (tadil === is) tadil = null; window.removeEventListener('resize', gor); y.remove();
      E.$$('.tdl-acik', kok).forEach(function (x) { x.classList.remove('tdl-acik'); }); E.$$('.tadilde', kok).forEach(function (x) { x.classList.remove('tadilde'); }); kok.classList.remove('tadilde');
    }
    // Klavye açılınca ve yazı uzadıkça Kaydet görünür kalır
    var gorSaat; function gor(ikinci) { clearTimeout(gorSaat); gorSaat = setTimeout(function () { if (bitti || !y.contains(document.activeElement)) return; E.$('.tdy-a', y).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (ikinci !== true) gor(true); }, ikinci === true ? 450 : 90); }
    window.addEventListener('resize', gor); alan.addEventListener('input', gor);
    function degisti() { return alan.value.trim() !== (k.icerik || '').trim() || !!mi && mi.value.trim() !== eskiM; }
    function vazgec(sonra) {
      sonra = typeof sonra === 'function' ? sonra : null;
      if (kayit) return; if (!degisti()) { bitir(); if (sonra) sonra(); return; }
      E.sor('Değişiklik kaybolsun mu?', 'Yazdıkların kaydedilmedi.', 'Kaybolsun', true).then(function (e) { if (e) { bitir(); if (sonra) sonra(); } });
    }
    var is = tadil = { bitir: bitir, vazgec: vazgec, gorunur: function () { var u = E.yigin[E.yigin.length - 1]; return y.isConnected && (u ? u.el : E.$('#kabuk')) === kok && (u || y.offsetParent); } };
    y.addEventListener('focusin', function (o) { y._odak = o.target.matches('textarea,input') ? o.target : null; }); y.addEventListener('focusout', function () { setTimeout(function () { if (y.isConnected && !y.contains(document.activeElement)) y._odak = null; }, 0); });
    yer(); if (bitti) return; goz.observe(kok, { childList: true, subtree: true }); dk(); E.uzayanAlan(alan);
    setTimeout(function () { if (bitti) return; alan.focus({ preventScroll: true }); alan.setSelectionRange(alan.value.length, alan.value.length); setTimeout(gor, 230); }, 120);
    E.$('.tdy-v', y).onclick = vazgec;
    g.onclick = function () {
      if (!degisti()) { bitir(); return; }
      var ml = mi ? mi.value.split(/[\s,#]+/).map(function (x) { return x.toLocaleLowerCase('tr'); }).filter(function (x) { return x.length >= 2; }) : [];
      function kilit(k) { kayit = k; alan.readOnly = k; if (mi) mi.readOnly = k; }
      kilit(true); g.disabled = true; g.innerHTML = '<span class="cark kucuk"></span>';
      E.rpc('kelam_tadil', { p_id: id, p_icerik: alan.value, p_muhurler: ml }).then(function (yeni) {
        if (!yeni) throw new Error('baglanti'); if (hesap !== E.veri) return;
        bitir(); E._kelamVeri[id] = Object.assign(k, yeni);
        E.$$('[data-kelam="' + id + '"]').forEach(function (x) {
          var acik = !!x.closest('.sayfa') && t && t.ad === 'kelam' && t.veri && t.veri.kelam.id === id && x.parentNode === E.$('.ic', x.closest('.sayfa'));
          var d = document.createElement('div');
          d.innerHTML = E.kelamKart(Object.assign({}, k, { nakleden: x.classList.contains('nakilli') ? (k.nakleden || null) : null }), acik ? { acik: true } : (x.classList.contains('cevap') ? { cevap: true, zamanUstte: true } : null));
          d.firstChild._ad = x._ad; x.parentNode.replaceChild(d.firstChild, x);
        });
        if (t && t.veri && t.veri.kelam && t.veri.kelam.id === id) t.veri.kelam = k;
        E.dokun('basari');
      }).catch(function (h) { kilit(false); g.textContent = 'Kaydet'; g.disabled = false; dk(); E.tost(E.hataMetni(h), 'kotu'); });
    };
  };

  // ---------- Seçkin ----------
  E.is['kelam-seckin'] = function (el) {
    var id = el.getAttribute('data-id'), eski = E.ben && E.ben.seckin;
    E.katmanKapat();
    var ozet = eski && (eski.icerik || '').trim(); if (ozet && ozet.length > 90) ozet = ozet.slice(0, 88).replace(/\s+\S*$/, '') + '…';
    // Profilde tek seçkin kelam durur: eskisi sorulmadan kalkmaz
    return (eski && eski.id !== id ? E.sor('Seçkin kelamın değişsin mi?', ozet ? 'Şimdiki seçkin kelamın: "' + ozet + '"' : 'Şimdiki seçkin kelamının yerine bu geçer.', 'Değiştir') : Promise.resolve(true)).then(function (e) {
      if (!e) return;
      return E.rpc('kelam_seckin', { p_id: id }).then(function (oldu) {
        if (E.ben) E.ben.seckin = oldu ? (E._kelamVeri[id] || { id: id }) : null;
        E.dokun(oldu ? 'basari' : 'hafif');
        if (E.ekran === 'profil' && !E.yigin.length) E.kabukYenile(true);
      }).catch(function (h) { E.tost(E.hataMetni(h), 'kotu'); });
    });
  };

  // ---------- Görülme: ekranda en az 1 sn kalan kelamlar sayılır ----------
  var sira = {}, gonderildi = {}, bekleyen = {}, gozcu = null;
  function gonder() {
    var l = Object.keys(sira);
    if (!l.length || !E.oturum) return;
    sira = {};
    l.forEach(function (id) { gonderildi[id] = 1; });
    E.rpc('kelam_goruldu', { p_ids: l.slice(0, 60) }).catch(function () { l.forEach(function (id) { delete gonderildi[id]; }); });
  }
  setInterval(gonder, 6000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) gonder(); });
  if ('IntersectionObserver' in window) {
    gozcu = new IntersectionObserver(function (girdiler) {
      girdiler.forEach(function (g) {
        var id = g.target.getAttribute('data-kelam');
        if (!id || gonderildi[id]) return;
        if (g.isIntersecting && g.intersectionRatio >= 0.5) {
          if (!bekleyen[id]) bekleyen[id] = setTimeout(function () { sira[id] = 1; delete bekleyen[id]; }, 1000);
        } else if (bekleyen[id]) { clearTimeout(bekleyen[id]); delete bekleyen[id]; }
      });
    }, { threshold: [0, 0.5] });
  }
  E.gorulmeSifirla = function () {          // hesap değişince önceki hesabın gördükleri yenisini etkilemesin
    Object.keys(bekleyen).forEach(function (id) { clearTimeout(bekleyen[id]); });
    sira = {}; gonderildi = {}; bekleyen = {}; if (gozcu) gozcu.disconnect();
  };
  E.gorulmeIzle = function (kap) {
    if (!gozcu || !kap) return;
    (kap.matches && kap.matches('[data-kelam]') ? [kap] : E.$$('[data-kelam]', kap)).forEach(function (k) {
      var id = k.getAttribute('data-kelam');
      var v = E._kelamVeri[id];
      if (gonderildi[id] || (v && v.yazar && E.ben && v.yazar.id === E.ben.id)) return;
      gozcu.observe(k);
    });
  };

  // ---------- Uzlet (hesabı geçici dondurma) ----------
  E.is['uzlet-ac'] = function () {
    E.katmanAc('<div class="uzl">' +
      '<div class="uzl-ay">' + ikon('uzlet') + '</div>' +
      '<h3>Uzlete Çekil</h3>' +
      '<p>Bir süre meclisten uzaklaşıp kendine vakit ayırmak istersen, hesabını silmeden uzlete çekilebilirsin.</p>' +
      '<div class="uzl-l">' +
        '<div>' + ikon('eye-off-outline') + '<span>Profilin ve kelamların yoldaşlardan gizlenir.</span></div>' +
        '<div>' + ikon('bell-off-outline') + '<span>Bildirimler ve mesajlar durur; sana mesaj gönderilemez.</span></div>' +
        '<div>' + ikon('lock-outline') + '<span>Hiçbir verin silinmez; yoldaşların, kelamların, heyben yerinde kalır.</span></div>' +
        '<div>' + ikon('login') + '<span>Geri dönmek için tekrar giriş yapman yeterli.</span></div>' +
      '</div>' +
      '<div class="dgm"><button class="cerceve" data-is="katman-kapat">Vazgeç</button><button class="dolu uzl-d" data-is="uzlet-onay">Uzlete Çekil</button></div></div>', 'yaprak kisa');
  };
  E.is['uzlet-onay'] = function (el) {
    el.disabled = true; el.innerHTML = '<span class="cark kucuk"></span>';
    try { if (window.Android && Android.bildirimDurdur) Android.bildirimDurdur(); } catch (e) { /* yok */ }
    return E.rpc('uzlete_cekil').then(function () {
      E.yerelSil();
      E.katmanimiKapat(el);
      E.dokun('basari');
      setTimeout(function () { E.cikisYap(); }, 700);
    }, function (h) { el.disabled = false; el.textContent = 'Uzlete Çekil'; throw h; });
  };
  // giriş yapan yoldaş uzletteyse: dönüş ekranı
  E.uzletEkrani = function (devam) {
    var kok = document.createElement('div');
    kok.className = 'uzl-ekran';
    var tarih = E.ben && E.ben.uzlet_tarih ? new Date(E.ben.uzlet_tarih) : null;
    kok.innerHTML = '<div class="uzl-ic"><div class="uzl-ay buyuk">' + ikon('uzlet') + '</div>' +
      '<h2>Uzletten dönüyorsun</h2>' +
      '<p>Hesabın uzlette, yoldaşlardan gizli duruyor. Meclise dönmek istersen profilin ve kelamların yeniden görünür olacak.</p>' +
      '<button class="emn-ileri" id="uzl-don">' + ikon('door-open') + 'Meclise Dön</button>' +
      '<button class="uzl-cik" id="uzl-cik">Uzlette kal, çıkış yap</button></div>';
    document.getElementById('uyg').appendChild(kok);
    E.$('#uzl-don', kok).onclick = function () {
      var b = this; b.disabled = true;
      E.rpc('uzletten_don').then(function () {
        if (E.ben) E.ben.uzlet = false;
        kok.parentNode.removeChild(kok);
        E.dokun('basari');
        devam();
      }).catch(function (h) { b.disabled = false; E.tost(E.hataMetni(h), 'kotu'); });
    };
    E.$('#uzl-cik', kok).onclick = function () { kok.parentNode.removeChild(kok); E.cikisYap(); };
  };
})();
