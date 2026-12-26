// ERKAM — Meclis odaları: birkaç yoldaşın birlikte konuştuğu grup sohbetleri
(function () {
  'use strict';
  var E = window.E, esc = E.esc, ikon = E.ikon;

  // Oda simgesi: her odaya kimliğinden bir gece manzarası düşer (dağ, orman, şehir, deniz, çöl; düz ya da ayna). Aynı oda her yerde aynı manzarayı taşır.
  var MANZARA = [
    '<rect width="48" height="48" fill="#17305A"/><circle cx="34" cy="13" r="5.500" fill="#F6E2AE"/><path d="M0 34 12 18l8 10 7-9 12 15 9-6v20H0z" fill="#2F5288"/><path d="m12 18 4.300 5.400-3 2.300-2.600-2.300-3 2.300zM27 19l4 5-2.600 1.800-2-1.800-2.300 2z" fill="#DCE8F7"/><path d="M0 40 14 31l12 8 10-6 12 7v8H0z" fill="#0E1F3E"/>',
    '<rect width="48" height="48" fill="#0D4A3F"/><circle cx="14" cy="13" r="5" fill="#F0E3B2"/><path d="M0 37q24-9 48 0v11H0z" fill="#1E7A5E"/><path d="m33 13 7 11h-3l5 8h-4l5 8H23l5-8h-4l5-8h-3z" fill="#072C25"/><path d="m15 22 5 8h-2l4 6h-3l4 6H7l4-6H8l4-6h-2z" fill="#0A3A31"/><path d="M0 44q24-6 48 0v4H0z" fill="#052019"/>',
    '<rect width="48" height="48" fill="#3A2350"/><path d="M36 8.500a5.500 5.500 0 1 0 4.600 8.600A4.600 4.600 0 0 1 36 8.500z" fill="#F6D58E"/><path d="M0 32h7v-6h9v9h5V22l5.500-5 5.500 5v10h6v-5h10v21H0z" fill="#22122F"/><path d="M10 29.500h3v3h-3zM24.800 24a1.700 1.700 0 0 1 3.400 0v4h-3.400zM40 30h3v3h-3zM3 36h3v3H3zM33 37h3v3h-3zM18 40h3v3h-3z" fill="#F0AE4B"/>',
    '<rect width="48" height="48" fill="#0A3B57"/><circle cx="24" cy="18" r="7.500" fill="#F7E3B0"/><rect y="25" width="48" height="23" fill="#0E5A7C"/><path d="M18 28.500h12M15.500 32.500h17M19 36.500h10M21.500 40.500h5" stroke="#F7E3B0" stroke-width="2" stroke-linecap="round" opacity=".85"/><path d="M0 42q12-5 24 0t24 0v6H0z" fill="#062B40"/>',
    '<rect width="48" height="48" fill="#1C2B57"/><circle cx="12" cy="12" r="1.200" fill="#fff"/><circle cx="26" cy="8" r="1" fill="#fff"/><circle cx="38" cy="15" r="1.300" fill="#fff"/><path d="M0 31q14-12 28-2 8 5 20 0v19H0z" fill="#C98A44"/><path d="M0 40q16-10 30-1 8 4 18 0v9H0z" fill="#8F5A24"/>'
  ];
  E.odaAvatar = odaAvatar;
  function odaAvatar(o) {
    var s = 7;
    Array.from(String(o.id || o.ad || '')).forEach(function (c) { s = (Math.imul(s, 31) + c.codePointAt(0)) >>> 0; });
    s = Math.imul(s ^ (s >>> 15), 2654435761) >>> 0;
    return '<span class="oda-av"><svg viewBox="0 0 48 48" aria-hidden="true"' + (s >>> 31 ? ' class="ayna"' : '') + '>' + MANZARA[(s >>> 8) % 5] + '</svg></span>';
  }

  // Bana gelen oda davetleri: listenin üstünde ve bildirimlerde. Karar verilince ikisinden de kalkar.
  E.odaDavetYanit = function (oda, kabul, ad) {
    return E.rpc('oda_davet_yanit', { p_oda: oda, p_kabul: kabul }).then(function (oldu) {
      if (oldu && kabul) E.dokun('basari');
      E.veri.davetler = (E.veri.davetler || []).filter(function (x) { return x.oda !== oda; }); E.veri.odalar = null; E.beniYenile();
      return oldu;
    });
  };
  function davetKarti(v) {
    var k = v.eden || {};
    return '<div class="kart oda-davet" data-oda="' + esc(v.oda) + '">' + odaAvatar({ id: v.oda, ad: v.ad }) + '<div><b>' + esc(v.ad) + '</b><span>' + esc(k.isim || 'Bir yoldaş') + ' seni eklemek istiyor, ' + v.uye_sayisi + ' yoldaş var</span></div>' +
      '<div class="ikili"><button class="dolu" data-davet="1">Katıl</button><button class="cerceve" data-davet="0">Reddet</button></div></div>';
  }

  // Mesajlar › Meclis Odaları listesi
  E.odaListesi = function (kap, q) {
    var hesap = E.veri;
    function ciz() {
      var l = (E.veri.odalar || []).filter(function (o) { return !q || o.ad.toLocaleLowerCase('tr').indexOf(q) !== -1; });
      if (!E.veri.odalar) { kap._odaHtml = null; kap.innerHTML = '<div class="yukleniyor"><div class="cark"></div></div>'; return; }
      var dav = q ? '' : (E.veri.davetler || []).map(davetKarti).join('');
      var html = dav + (l.length ? l.map(function (o) {
        var s = o.son || {};
        var son = s.tur === 'sistem' ? '<i>' + esc(s.icerik) + '</i>' : (s.benden ? 'Sen: ' : (s.isim ? esc(s.isim) + ': ' : '')) + esc(s.icerik || '') || '<i>Mesaj yok</i>';
        return '<div class="kart sohbet-satir oda-satir' + E.secimSinif(o.id) + '" data-is="oda-ac" data-id="' + esc(o.id) + '">' + odaAvatar(o) +
          '<div class="orta"><b><em>' + esc(o.ad) + '</em><small>' + o.uye_sayisi + ' yoldaş</small></b><span>' + son + '</span></div>' +
          '<div class="sag' + (o.okunmamis > 0 ? ' yeni' : '') + '">' + esc(E.kisaZaman(o.son_mesaj)) +
          (o.okunmamis > 0 ? '<span class="sayi">' + (o.okunmamis > 99 ? '99+' : o.okunmamis) + '</span>' : '') + '</div></div>';
      }).join('') : '<div class="oda-bos">' + ikon('account-group-outline') + '<b>' + (q ? 'Aradığın oda bulunamadı.' : 'Henüz bir meclis odan yok') + '</b>' +
        (q ? '' : '<span>Yoldaşlarınla bir oda kurup birlikte istişare et. Risale okumaları, ders halkaları, aile meclisi...</span>' +
        '<button class="dolu" data-is="oda-kur">' + ikon('account-multiple-plus-outline') + 'Meclis Odası Kur</button>') + '</div>');
      if (kap._odaHtml !== html || !kap.firstChild) { kap._odaHtml = html; kap._imza = null; kap.innerHTML = html; }      // değişmeyen liste yeniden çizilmez
    }
    ciz();
    kap.onclick = function (o) {
      var b = o.target.closest('[data-davet]'); if (!b) return; o.stopPropagation();
      var c = b.closest('.oda-davet'), v = (E.veri.davetler || []).filter(function (x) { return x.oda === c.dataset.oda; })[0]; E.$$('button', c).forEach(function (x) { x.disabled = true; });
      E.odaDavetYanit(c.dataset.oda, b.dataset.davet === '1', v && v.ad).then(function (oldu) { if (oldu) E.odaSayfa(c.dataset.oda, v); else E.odaListesi(kap, q); }).catch(function (h) { E.tost(E.hataMetni(h), 'kotu'); E.veri.davetler = null; E.odaListesi(kap, q); });
    };
    E.rpc('oda_davetlerim').then(function (d) { if (hesap !== E.veri) return; E.veri.davetler = d || []; if (E.veri.odalar && E.$('#mesaj-liste') === kap && E.veri.mesajCip === 'meclis') ciz(); }, function () { /* eski sunucu ya da bağlantı yok */ });
    E.rpc('odalarim').then(function (d) {
      if (hesap !== E.veri) return;
      E.veri.odalar = d || [];
      if (E.veri.mesajCip === 'meclis' && E.$('#mesaj-liste') === kap) ciz();
    }).catch(function (h) { if (hesap === E.veri && !E.veri.odalar && E.veri.mesajCip === 'meclis' && E.$('#mesaj-liste') === kap) kap._odaHtml = null, kap.innerHTML = '<div class="bos-not">' + ikon('wifi-off') + esc(E.hataMetni(h)) + '</div>'; });
  };
  E.is['oda-ac'] = function (el) {
    var id = el.getAttribute('data-id');
    var o = (E.veri.odalar || []).filter(function (x) { return x.id === id; })[0];
    E.odaSayfa(id, o);
  };

  // ---------- Yoldaş seçici (oda kurma / üye ekleme) ----------
  function yoldasSecici(baslik, dugme, haric, bitti) {
    var secili = {}, liste = [], hata = '';
    var y = E.katmanAc('<div class="yb"><h3>' + esc(baslik) + '</h3><button data-is="katman-kapat" aria-label="Kapat">' + ikon('close') + '</button></div>' +
      '<label class="ara-kutu" style="margin-top:14px">' + ikon('magnify') + '<input placeholder="Yoldaşlarında ara..." autocomplete="off" autocapitalize="none"></label>' +
      '<div class="ys-secili"></div><div class="yi ys-l"><div class="yukleniyor"><div class="cark"></div></div></div>' +
      '<div class="ys-alt"><button class="dolu" disabled>' + esc(dugme) + '</button></div>');
    var g = E.$('input', y), kap = E.$('.ys-l', y), sec = E.$('.ys-secili', y), b = E.$('.ys-alt button', y);
    function ciz() {
      var q = g.value.trim().toLocaleLowerCase('tr');
      var l = liste.filter(function (k) { return !q || (k.isim + ' ' + k.kunye).toLocaleLowerCase('tr').indexOf(q) !== -1; });
      kap.innerHTML = l.length ? l.map(function (k) {
        return '<button class="kisi-satir ys-k' + (secili[k.id] ? ' on' : '') + '" data-sec="' + esc(k.id) + '">' + E.avatar(k) +
          '<span><b>' + esc(k.isim) + E.rozetVar(k) + '</b><span>@' + esc(k.kunye) + '</span></span><i class="ys-t">' + ikon('check') + '</i></button>';
      }).join('') : '<div class="bos-not">' + (hata ? esc(hata) : liste.length ? 'Bu isimde yoldaş yok.' : 'Odaya ekleyebilmek için önce yoldaş edinmelisin.') + '</div>';
      var s = Object.keys(secili);
      sec.innerHTML = s.map(function (id) { var k = secili[id]; return '<button data-cikar="' + esc(id) + '">' + E.avatar(k) + '<span>' + esc(k.isim.split(' ')[0]) + '</span>' + ikon('close') + '</button>'; }).join('');
      sec.hidden = !s.length;
      b.disabled = !s.length;
      b.textContent = dugme + (s.length ? ' (' + s.length + ')' : '');
    }
    // her iki yöndeki yoldaşları birleştir
    var ben = E.ben || {};
    Promise.all([
      E.rpc('yoldas_listesi', { p_kisi: ben.id, p_yon: 'edindigi', p_metin: null }),
      E.rpc('yoldas_listesi', { p_kisi: ben.id, p_yon: 'yoldaslari', p_metin: null })
    ]).catch(function (h) { hata = E.hataMetni(h); return []; }).then(function (r) {
      var gor = {};
      [].concat(r[0] || [], r[1] || []).forEach(function (k) {
        var p = k.profil || k;
        if (!p.id || gor[p.id] || p.id === ben.id || (haric && haric[p.id])) return;
        gor[p.id] = 1; liste.push(p);
      });
      liste.sort(function (a, b2) { return String(a.isim || '').localeCompare(b2.isim || '', 'tr'); });
      ciz();
    });
    g.oninput = ciz;
    kap.onclick = function (o) {
      var t = o.target.closest('[data-sec]'); if (!t) return;
      var id = t.getAttribute('data-sec'), k = liste.filter(function (x) { return x.id === id; })[0];
      if (secili[id]) delete secili[id]; else if (Object.keys(secili).length < 49) secili[id] = k;
      ciz();
    };
    sec.onclick = function (o) { var t = o.target.closest('[data-cikar]'); if (t) { delete secili[t.getAttribute('data-cikar')]; ciz(); } };
    b.onclick = function () { bitti(Object.keys(secili), b); };
  }

  function istekHaberi(oda, secilen) {       // doğrudan eklenemeyenlere istek gider
    return E.rpc('oda_davetlileri', { p_oda: oda }).then(function (l) {
      var n = (l || []).filter(function (k) { return secilen.indexOf(k.id) !== -1; });
      if (n.length) E.tost(n.length === 1 ? n[0].isim + ' yoldaşa istek gitti. Kabul edince odaya girer.' : n.length + ' yoldaşa istek gitti. Kabul edince odaya girerler.');
    }, function () { /* önemsiz */ });
  }

  // ---------- Oda kur ----------
  E.is['oda-kur'] = function () {
    var y = E.katmanAc('<div class="okr"><div class="okr-s">' + ikon('account-group-outline') + '</div><h3>Meclis Odası Kur</h3>' +
      '<p>Yoldaşlarınla birlikte konuşacağın bir oda. Odayı sen yönetirsin; yoldaş ekleyip çıkarabilirsin.</p>' +
      '<label class="emn-et">Odanın adı</label><input class="girdi okr-ad" maxlength="40" placeholder="Ör. Risale Okumaları">' +
      '<div class="okr-oneri">' + ['Risale Okumaları', 'Ders Halkası', 'Aile Meclisi', 'Siber Ekip'].map(function (x) { return '<button data-o="' + x + '">' + x + '</button>'; }).join('') + '</div>' +
      '<div class="dgm"><button class="cerceve" data-is="katman-kapat">Vazgeç</button><button class="dolu" disabled>Yoldaş Seç</button></div></div>', 'yaprak kisa');
    var ad = E.$('.okr-ad', y), d = E.$('.dgm .dolu', y);
    ad.oninput = function () { d.disabled = ad.value.trim().length < 2; };
    E.$('.okr-oneri', y).onclick = function (o) { var b = o.target.closest('[data-o]'); if (b) { ad.value = b.getAttribute('data-o'); ad.oninput(); } };
    setTimeout(function () { ad.focus(); }, 200);
    d.onclick = function () {
      var isim = ad.value.trim();
      E.katmanKapat();
      yoldasSecici('Odaya yoldaş ekle', 'Odayı Kur', null, function (uyeler, b) {
        b.disabled = true;
        E.rpc('oda_kur', { p_ad: isim, p_uyeler: uyeler }).then(function (id) {
          E.veri.odalar = null;
          if (E.katmanimiKapat(b)) E.odaSayfa(id, { ad: isim }); else E.dokun('basari');
          istekHaberi(id, uyeler);
        }).catch(function (h) { b.disabled = false; E.tost(h && String(h.message).indexOf('oda_cok') !== -1 ? 'En fazla 20 oda kurabilirsin.' : E.hataMetni(h), 'kotu'); });
      });
    };
  };

  // ---------- Oda sohbeti ----------
  E.odaSayfa = function (id, ozet) {
    var veri = null, zamanlayici = null, kapandi = false, hesap = E.veri, mesajlar = [], kanal = null, canli = false, cekiliyor = false, sonCekim = 0, yazi, ag, birakDinle;
    var tanim = {
      ad: 'oda', odaId: id,
      html: E.sayfaBasligi('<button class="ad oda-bas" data-is="oda-bilgi">' + odaAvatar({ id: id, ad: (ozet && ozet.ad) || 'Meclis Odası' }) + '<span class="kes">' + esc((ozet && ozet.ad) || 'Meclis Odası') + '<small>Meclis odası</small></span></button>',
          '<button class="ikb" data-is="sohbet-menu" aria-label="Seçenekler">' + ikon('dots-vertical') + '</button>') +
        '<div class="oda-sbt" hidden></div><div class="ic sb-ic"><div class="yukleniyor"><div class="cark"></div></div></div><div class="oda-kil" hidden></div><div></div>',
      kur: function (el) {
        // sonId yalnız sunucudan çekilenlerle ilerler: kendi mesajım araya giren bir yoldaşın mesajını atlatmasın
        var ic = E.$('.ic', el), kap = document.createElement('div'), satir = new Map(), silinen = new Set(), sonId = 0, ozellik = false, eskiBitti = false, eskiAl = false, temizlendi = false, kay;
        kap.className = 'balonlar';
        yazi = E.yazAlani(el.lastElementChild, { yer: 'Kelamını söyle...', taslak: 'oda-' + id, ekler: '<button class="yaz-ist" aria-label="İstişare aç">' + ikon('poll') + '</button>',
          gonder: yolla });
        kay = E.sohbetKaydir(el, ic, eskiler);
        E.$('.yaz-ist', el).onclick = function () {
          E.odaIstisare(function (soru, secenekler, saat) {
            return E.rpc('oda_mesaj_gonder', { p_oda: id, p_icerik: soru }).then(function (y) {
              return E.rpc('istisare_kur', { p_oda_mesaj: y.id, p_secenekler: secenekler, p_saat: saat }).then(function (i) {
                y.istisare = i;
                var var_ = mesajlar.filter(function (m) { return m.id === y.id; })[0];
                if (var_) var_.istisare = i; else ekle(y);
                ciz(true);
              }, function (h) { ekle(y); ciz(true); E.tost('İstişare açılamadı: ' + E.hataMetni(h), 'kotu'); });
            }).catch(function (h) { E.tost(E.hataMetni(h), 'kotu'); throw h; });
          });
        };
        E._istisareDinle = function (yeni) {
          mesajlar.forEach(function (m) { if (m.istisare && m.istisare.id === yeni.id) m.istisare = yeni; });
        };
        // Yetkiler: eski sunucuda (ozellik < 2) yalnız kurucu yönetir, yeni işler görünmez
        function yonetir() { return !!veri && (veri.oda.rolum ? veri.oda.rolum !== 'uye' : !!veri.oda.ben_kurucu); }
        function sustum() { var s = veri && veri.oda.sustum; return s && Date.parse(s) > Date.now() ? s : null; }
        function yazamaz() { return !!veri && !!veri.oda.izin && !yonetir() && (!!sustum() || !veri.oda.izin.yaz); }
        function sabitler() { return (veri && veri.oda.izin && veri.sabitler || []).filter(function (x) { return !silinen.has(x.id); }); }
        function sabitleyebilir() { return !!veri && !!veri.oda.izin && (yonetir() || veri.oda.izin.sabit && !sustum()); }
        var sbt = E.$('.oda-sbt', el), kil = E.$('.oda-kil', el), sbtAcik = false, susSaat;
        function yetkiCiz() {
          var k = yazamaz(), kok = el.lastElementChild, s = sustum(); clearTimeout(susSaat);
          if (k !== kok.hidden) { if (k && kok.contains(document.activeElement)) document.activeElement.blur(); if (k && E.panelKapat) E.panelKapat(); kok.hidden = k; kil.hidden = !k; }
          if (k) kil.innerHTML = ikon(s ? 'clock-outline' : 'lock-outline') + '<span>' + (s ? E.susturmaYazi(s) + ' susturuldun' : 'Bu odada yalnız yöneticiler yazar') + '</span>';
          if (s) susSaat = setTimeout(function () { if (!kapandi) { yetkiCiz(); yukle(false); } }, Math.min(2e9, Date.parse(s) - Date.now() + 500));
          sabitCiz();
        }
        function sabitCiz() {
          var l = sabitler(), dip = kay && kay.dipte(), eski = sbt.hidden; sbt.hidden = !l.length; if (!l.length) { sbtAcik = false; sbt.replaceChildren(); return; }
          sbt.classList.toggle('acik', sbtAcik);
          sbt.innerHTML = sbtAcik ? l.map(function (x) { return '<div><button class="os-m" data-git="' + x.id + '">' + ikon('igne') + '<span><b>' + esc(x.isim || 'Yoldaş') + '</b>' + esc(x.icerik) + '</span></button>' + (sabitleyebilir() ? '<button class="os-x" data-sok="' + x.id + '" aria-label="Sabiti kaldır">' + ikon('close') + '</button>' : '') + '</div>'; }).join('') + '<button class="os-k" data-kapat aria-label="Kapat">' + ikon('chevron-down') + '</button>'
            : '<button class="os-t" aria-label="Sabit mesajı aç">' + ikon('igne') + '<span>' + esc(l[0].icerik) + '</span>' + (l.length > 1 ? '<i>' + l.length + '</i>' : '') + ikon('chevron-down') + '</button>';
          if (eski && dip) kay.alt(false);
        }
        sbt.onclick = function (o) {
          var b = o.target.closest('button'); if (!b) return;
          if (b.dataset.sok) { b.disabled = true; sabitle({ id: +b.dataset.sok }, false); return; }
          if (b.dataset.git) { sbtAcik = false; sabitCiz(); E.yanitaGit(is.bul(+b.dataset.git)); return; }
          sbtAcik = !sbtAcik; sabitCiz();
        };
        function sabitle(m, ac) {
          E.rpc('oda_mesaj_sabitle', { p_id: m.id, p_sabit: ac }).then(function () { E.dokun(ac ? 'basari' : 'hafif'); return yukle(false); }).catch(function (h) { sabitCiz(); E.tost(E.hataMetni(h), 'kotu'); });
        }
        function basCiz() {
          var o = veri.oda, b = E.$('.oda-bas', el);
          if (b) b.innerHTML = odaAvatar({ id: id, ad: o.ad }) +
            '<span class="kes">' + esc(o.ad) + '<small>' + (veri.uyeler || []).length + ' yoldaş</small></span>';
        }
        function satirYap(m, yeniKisi) {
          var k = m.kisi || {}, b = document.createElement('div'), ek = m.ek && E.ekEl(m.ek), e = b;
          b._m = m; e._b = b;
          if (m.tur === 'sistem') { b.className = 'oda-sis'; b.textContent = m.icerik; return b; }
          b.className = 'balon ' + (m.benden ? 'ben' : 'onlar') + (m.istisare ? ' anketli' : '') + E.balonSinifi(m, ek);
          if (yeniKisi) b.insertAdjacentHTML('beforeend', '<b class="oda-ki">' + esc(k.isim || 'Ayrılan yoldaş') + '</b>');
          if (m.istisare) b.insertAdjacentHTML('beforeend', '<span class="ist-soru">' + ikon('poll') + '</span>');
          E.balonIci(b, m, ek);
          if (m.istisare) b.insertAdjacentHTML('beforeend', E.istisareHtml(m.istisare));
          b.appendChild(document.createElement('small')); E.balonDurum(b, m); E.balonIfade(b, m, true);
          if (!m.benden) {
            e = document.createElement('div'); e.className = 'oda-m' + (yeniKisi ? ' ilk' : ''); e._b = b;
            e.innerHTML = yeniKisi ? '<button class="oda-mav" data-is="yoldas" data-kunye="' + esc(k.kunye || '') + '">' + E.avatar(k) + '</button>' : '<span class="oda-mav"></span>';
            e.appendChild(b);
          }
          return e;
        }
        function ciz(dibe, ustten) {
          if (kapandi) return;
          var dip = kay.dipte(), ilkCizim = !satir.size, l = [], yeniler = [], sonGun = '', sonKisi = null, boy = ic.scrollHeight - ic.scrollTop, duran = new Set();
          if (silinen.size) mesajlar = mesajlar.filter(function (m) { return !silinen.has(m.id); });
          mesajlar.sort(function (a, b) { return (a.no || a.id) - (b.no || b.id); });
          mesajlar.forEach(function (m) {
            var g = E.gunAdi(m.olusturma), kim = m.tur === 'sistem' ? null : m.benden ? 'ben' : (m.kisi || {}).id || '?', i = m.istisare, imza, s;
            if (g !== sonGun) { l.push(E.gunSatiri(sonGun = g)); sonKisi = null; }
            var yeniKisi = !m.benden && m.tur !== 'sistem' && sonKisi !== kim, ard = kim && sonKisi === kim; sonKisi = kim;
            imza = yeniKisi + (m.duzenlendi ? m.icerik : '') + (m.yanit ? m.yanit.id + m.yanit.icerik : '') + (i ? [i.toplam, i.benim, i.bitti].join(':') : ''); s = satir.get(m.id);
            if (!s || s._im !== imza) { if (!s) yeniler.push(m); s = satirYap(m, yeniKisi); s._im = imza; satir.set(m.id, s); }
            s._b.classList.toggle('ard', !!ard); if (m.tur !== 'sistem') E.balonIfade(s._b, m); duran.add(m.id); l.push(s);
          });
          satir.forEach(function (_, k) { if (!duran.has(k)) satir.delete(k); });
          if (!mesajlar.length) { ic.innerHTML = '<div class="bos-not">' + ikon('account-group-outline') + (temizlendi ? 'Sohbet temiz. İlk sözü sen söyle.' : 'Meclise ilk selamı sen ver.') + '</div>'; return; }
          E.sirala(kap, l); if (!kap.parentNode) ic.replaceChildren(kap);
          if (ustten) { ic.scrollTop = ic.scrollHeight - boy; return; }
          if (!ilkCizim) yeniler.forEach(function (m) { if (m.tur !== 'sistem') E.balonHareket(satir.get(m.id)._b, m.benden); });
          if (dibe || dip) kay.alt(!ilkCizim && !dibe); else if (yeniler.length) kay.yeni(yeniler.length);
        }
        function sakla() { if (veri && hesap === E.veri) E.yerel('meclis/' + id, { oda: veri.oda, uyeler: veri.uyeler, sabitler: veri.sabitler, mesajlar: mesajlar.filter(function (m) { return typeof m.id === 'number'; }).slice(-30) }); }
        function onayla(m, y) {
          if (kapandi || hesap !== E.veri || typeof m.id === 'number') return; var e = satir.get(m.id); satir.delete(m.id);
          if (satir.has(y.id)) { mesajlar = mesajlar.filter(function (x) { return x !== m; }); if (e) e.remove(); return; }
          Object.assign(m, y, { bekle: false, hata: false, no: 0, q: null }); if (e) { satir.set(m.id, e); E.balonDurum(e._b, m); }
        }
        function ekle(y) {
          var p = y && y.anahtar && mesajlar.filter(function (m) { return m.an === y.anahtar && typeof m.id !== 'number'; })[0];
          if (p) { E.kuyruk.bitti(p.q, y); return true; }
          if (!y || mesajlar.some(function (m) { return m.id === y.id; })) return false;
          mesajlar.push(y); return true;
        }
        function ayrildi(h) {
          if (String(h && h.message).indexOf('oda_yok') === -1) return false;
          if (!kapandi) { kapandi = true; clearInterval(zamanlayici); E.yerel('meclis/' + id, null); if (tanim.bilgi) E.sayfamiKapat(tanim.bilgi.el); E.tost('Bu odada artık değilsin.', 'kotu'); E.sayfamiKapat(el); } return true;
        }
        function yukle(ilk) {
          var anlik = new Set(mesajlar.map(function (m) { return m.id; }));
          return E.rpc('oda_getir', { p_oda: id, p_once: null, p_limit: 80 }).then(function (d) {
            if (kapandi || hesap !== E.veri) return;
            if (!d || !d.oda) throw new Error('baglanti');
            ozellik = !!d.ozellik; d.uyeler = d.uyeler || []; veri = d; tanim.veri = d;
            var l = d.mesajlar || [], enk = l.length ? l[0].id : Infinity, bende = new Map();
            l.forEach(function (m) { if (m.benden && m.anahtar) mesajlar.forEach(function (x) { if (x.q && x.an === m.anahtar) E.kuyruk.bitti(x.q, m); }); });
            mesajlar.forEach(function (m) { bende.set(m.id, m); });
            // Bekleyenler, istek sürerken onaylananlar ve yukarı kaydırılarak açılan geçmiş korunur.
            // Son 80 mesaj elimizdekilere değmiyorsa arada boşluk vardır: eskiyi bırak, yukarı kaydırınca sırayla gelsin.
            var gelen = new Set(l.map(function (m) { return m.id; })), kopuk = l.length >= 80 && anlik.size > 0 && !l.some(function (m) { return anlik.has(m.id); }); if (kopuk) eskiBitti = false;
            mesajlar = mesajlar.filter(function (m) { return typeof m.id !== 'number' || !gelen.has(m.id) && (!anlik.has(m.id) || m.id < enk && !kopuk); }).concat(l.map(function (m) { var v = bende.get(m.id); if (v) E.mesajKoru(v, m); return v ? Object.assign(v, m) : m; }));
            if (l.length) sonId = Math.max(sonId, l[l.length - 1].id); if (l.length < 80) eskiBitti = true;
            basCiz(); ciz(ilk); yetkiCiz(); sakla(); E.okunduSay('oda', id); if (tanim.bilgi) tanim.bilgi.ciz();
          }).catch(function (h) {
            if (kapandi || ayrildi(h)) return;
            if (ilk && !mesajlar.length) ic.innerHTML = '<div class="bos-not">' + ikon('wifi-off') + esc(E.hataMetni(h)) + '</div>';
          });
        }
        function eskiler() {
          var ilk = mesajlar.filter(function (m) { return typeof m.id === 'number'; })[0];
          if (!sonId || eskiBitti || eskiAl || !ilk || kapandi) return; eskiAl = true;
          E.rpc('oda_getir', { p_oda: id, p_once: ilk.id, p_limit: 60 }).then(function (d) {
            if (kapandi || !d) return; var l = (d.mesajlar || []).filter(function (m) { return m.id < ilk.id; }); if (l.length < 60) eskiBitti = true;
            if (l.length) { mesajlar = l.concat(mesajlar); ciz(false, true); }
          }).catch(function () { /* yukarı kaydırınca yeniden denenir */ }).then(function () { eskiAl = false; });
        }
        // Yalnız yenileri çekmek, bağlantı kopukken geri alınan mesajı fark etmez: dönüşte son sayfa baştan alınır
        var sonTam = 0;
        function tazele() { if (kapandi) return; if (Date.now() - sonTam < 4000) { yeniCek(); return; } sonTam = Date.now(); yukle(false); }
        // yalnızca son mesajdan sonrakileri çek (Realtime haberi ya da yedek yoklama)
        function yeniCek() {
          if (kapandi) return Promise.resolve();
          if (cekiliyor) { cekiliyor = 2; return Promise.resolve(); }
          cekiliyor = true; sonCekim = Date.now();
          return E.rpc('oda_yeni', { p_oda: id, p_sonra: sonId }).then(function (l) {
            var tekrar = cekiliyor === 2; cekiliyor = false; if (tekrar) setTimeout(yeniCek, 50);
            if (kapandi || !l || !l.length) return;
            var sistem = false, oldu = false;
            l.forEach(function (m) { sonId = Math.max(sonId, m.id); if (ekle(m)) oldu = true; if (m.tur === 'sistem') sistem = true; });
            if (sistem) return yukle(false);   // üye ya da ad değişmiş olabilir
            if (oldu) { ciz(false); sakla(); }
          }, function (h) { cekiliyor = false; ayrildi(h); });
        }
        function yolla(metin, ek, dosya) {
          if (hesap !== E.veri || !E.oturum) { if (dosya) URL.revokeObjectURL(ek.y); return; }   // fotoğraf hazırlanırken hesap değişti
          var y = yazi.yanitAl(), q = E.kuyruk.yeni('oda-' + id, metin, ek, dosya, y && E.yanitOzet(y, (y.kisi || {}).isim)); if (!kapandi) { mesajlar.push(E.bekleyenBalon(q)); ciz(true); } E.kuyruk.gonder(q);
        }
        birakDinle = E.kuyruk.dinle('oda-' + id, function (q, olay, veri) {
          var m = mesajlar.filter(function (x) { return x.q === q; })[0], e = m && satir.get(m.id); if (!m || kapandi) return;
          if (olay === 'onay') { onayla(m, veri); sakla(); return; }
          if (olay === 'yuzde') { if (e) e._b.style.setProperty('--y', veri + '%'); return; }
          m.bekle = q.bekle; m.hata = q.hata; if (e) E.balonDurum(e._b, m); if (veri && !ayrildi(veri) && q.kesin) E.tost(E.hataMetni(veri), 'kotu');
        });
        kap.addEventListener('click', function (o) { var b = o.target.closest('.basarisiz'); if (b && b._m.hata) E.kuyruk.gonder(b._m.q); });
        function kaldir(m) { var e = satir.get(m.id); if (!e || silinen.has(m.id)) return; yazi.silindi(m.id); silinen.add(m.id); E.balonDagit(e._b, function () { ciz(); sakla(); }); if (sabitler().length || !sbt.hidden) sabitCiz(); }
        function kisiSil(kid) {             // yönetici bir yoldaşın bütün mesajlarını sildi
          if (kapandi || !kid) return; var ben = E.ben && kid === E.ben.id;
          mesajlar.forEach(function (m) { if (typeof m.id === 'number' && m.tur !== 'sistem' && (ben ? m.benden : !m.benden && (m.kisi || {}).id === kid)) { yazi.silindi(m.id); silinen.add(m.id); } });
          ciz(); sabitCiz(); sakla();
        }
        tanim.kisiSil = kisiSil;
        tanim.kimlikler = function () { return new Set(mesajlar.filter(function (m) { return typeof m.id === 'number'; }).map(function (m) { return m.id; })); };
        tanim.bosalt = function (kimler) {        // benden silindi: gönderilmeyi bekleyenler ve yeni gelen kalır
          if (kapandi) return; var l = mesajlar.filter(function (m) { return kimler.has(m.id); }); temizlendi = eskiBitti = true;
          E.balonlariUcur(ic, function () { if (kapandi) return; l.forEach(function (m) { yazi.silindi(m.id); silinen.add(m.id); }); ciz(true); sabitCiz(); sakla(); yukle(false); });
        };
        function bulM(mid) { return mesajlar.filter(function (x) { return x.id === mid; })[0]; }
        function guncel(mid) {              // ifade ya da düzenleme: yalnız o mesaj iner
          if (kapandi || !ozellik || !bulM(mid)) return;
          E.rpc('oda_mesaj_al', { p_id: mid }).then(function (y) { var m = !kapandi && y && bulM(mid); if (m && E.mesajIsle(m, y)) { ciz(); sakla(); } }, function () { /* tazeleme getirir */ });
        }
        var is = {
          ic: ic, on: 'oda_', hedef: 'oda-' + id, ciz: function () { if (!kapandi) { ciz(); sakla(); } }, ozellik: function () { return ozellik; }, bul: function (mid) { var e = satir.get(mid); return e && e._b; }, menu: function (b) { var r = b.getBoundingClientRect(); E.mesajMenu(b, is, { x: r.left, y: r.top }); },
          sil: function (m, herkes) { E.mesajSil(m, herkes, { on: 'oda_', kaldir: kaldir, sur: function (m) { var e = satir.get(m.id); if (e) E.balonDurum(e._b, m); }, geri: function (m) { if (kapandi) return; m.bekle = false; silinen.delete(m.id); satir.delete(m.id); if (!mesajlar.some(function (x) { return x.id === m.id; })) mesajlar.push(m); ciz(); sakla(); } }); },
          vazgec: function (m) { mesajlar = mesajlar.filter(function (x) { return x !== m; }); ciz(); },
          yazamaz: yazamaz, silebilir: function (m) { if (!veri || !veri.oda.izin || !yonetir()) return false; var kid = (m.kisi || {}).id; return veri.oda.rolum === 'kurucu' || !(veri.uyeler || []).some(function (k) { return k.id === kid && k.oda_rol !== 'uye'; }); },
          sabit: function (m) { if (!sabitleyebilir()) return null; var v = sabitler().some(function (x) { return x.id === m.id; }); return ['igne', v ? 'Sabiti kaldır' : 'Sabitle', function () { sabitle(m, !v); }]; },
          sikayet: function (m) { E.sikayet({ kisi: m.kisi || {}, metin: m.icerik, hedef: { p_oda_mesaj: m.id }, baslik: 'Mesajı' }); },
          yanitla: function (m) { yazi.yanitla(m, m.benden ? 'Kendi mesajın' : (m.kisi || {}).isim || 'Yoldaş'); },
          duzenle: function (m) { yazi.duzenle(m, function (y) { E.mesajDuzenle(m, y, is); }); },
          yenile: function () { if (!kapandi) { ciz(); sakla(); } }
        };
        E.basiliTut(kap, function (b, n) { E.mesajMenu(b, is, n); }); E.balonDokun(kap, is);
        function abone() {
          if (!E.sb || !E.sb.channel) return;
          var kur = function () {
            if (kapandi) return;
            kanal = E.sb.channel('oda:' + id, { config: { private: true } })
              .on('broadcast', { event: 'mesaj' }, function () { yeniCek(); })
              .on('broadcast', { event: 'sil' }, function (o) { var m = o && o.payload && mesajlar.filter(function (x) { return x.id === o.payload.id; })[0]; if (m) kaldir(m); })
              .on('broadcast', { event: 'ayar' }, function () { yukle(false); })
              .on('broadcast', { event: 'kisi_sil' }, function (o) { if (o && o.payload) kisiSil(o.payload.kisi); })
              .on('broadcast', { event: 'guncel' }, function (o) { if (o && o.payload) guncel(o.payload.id); })
              .on('broadcast', { event: 'oy' }, function (o) {
                var ist = o && o.payload && o.payload.istisare;
                if (!ist) return;
                E.rpc('istisare_json', { p_id: ist }).then(function (y) { if (y && !kapandi) E.istisareGuncelle(y); }, function () { /* önemsiz */ });
              })
              .subscribe(function (durum) {
                var once = canli;
                canli = durum === 'SUBSCRIBED';
                if (canli && !once) tazele();   // bağlanana kadar kaçan mesaj ya da silme olduysa
              });
          };
          try {
            var r = E.sb.realtime && E.sb.realtime.setAuth ? E.sb.realtime.setAuth() : null;
            if (r && r.then) r.then(kur, kur); else kur();
          } catch (e) { kur(); }
        }
        tanim.yenile = function () { return yukle(false); }; tanim._susBirak = function () { clearTimeout(susSaat); };
        var kayit = E.yerel('meclis/' + id); if (kayit && kayit.mesajlar.length) { veri = tanim.veri = kayit; kayit.uyeler = kayit.uyeler || []; mesajlar = kayit.mesajlar; basCiz(); yetkiCiz(); }
        E.kuyruk.hedefin('oda-' + id).forEach(function (q) { mesajlar.push(E.bekleyenBalon(q)); }); if (mesajlar.length) ciz(true);
        yukle(true).then(abone);
        // yedek yoklama: canlı bağlantı varsa dakikada bir, yoksa 8 saniyede bir — yalnızca yeni mesajlar
        zamanlayici = setInterval(function () {
          if (document.hidden || kapandi) return;
          if (Date.now() - sonTam >= 300000) tazele(); else if (Date.now() - sonCekim >= (canli ? 60000 : 8000)) yeniCek();
        }, 4000);
        tanim._gorunur = function () { if (!document.hidden) tazele(); };
        document.addEventListener('visibilitychange', tanim._gorunur);
        ag = tazele; addEventListener('online', ag);
      },
      kapaninca: function () {
        kapandi = true;
        if (birakDinle) birakDinle(); if (yazi) yazi.birak(); removeEventListener('online', ag);
        clearInterval(zamanlayici); if (tanim._susBirak) tanim._susBirak();
        if (tanim._gorunur) document.removeEventListener('visibilitychange', tanim._gorunur);
        if (kanal && E.sb && E.sb.removeChannel) { try { E.sb.removeChannel(kanal); } catch (e) { /* önemsiz */ } kanal = null; }
        E._istisareDinle = null;
        E.gecisSonra(function () { if (E.ekran === 'mesajlar' && E._mesajCiz) E._mesajCiz(); if (E.oturum) E.beniYenile(); });
      }
    };
    E.sayfaAc(tanim);
  };

  // ---------- Oda bilgisi: izinler, üyeler, yönetim ----------
  // Bugünse saati, yarınsa yarını, sonrası için günü söyler
  E.susturmaYazi = function (s) {
    var d = new Date(s), b = new Date(), sa = String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0'), yarin = new Date(b); yarin.setDate(b.getDate() + 1);
    return d.toDateString() === b.toDateString() ? 'Saat ' + sa + ' olana kadar' : d.toDateString() === yarin.toDateString() ? 'Yarın ' + sa + ' olana kadar' : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' gününe kadar';
  };
  var IZIN = [['yaz', 'message-text-outline', 'Kim yazabilir'], ['ekle', 'account-plus-outline', 'Kim yoldaş ekleyebilir'], ['sabit', 'igne', 'Kim mesaj sabitleyebilir']];
  // Odadan çıkış sorusu: kurucu önce odayı kime bırakacağını seçer (oda bilgisi ve üç nokta menüsü ortak kullanır)
  E.odaAyrilSor = function (t, baslik, metin, evet, gitti) {
    if (!t.veri) { E.tost('Oda bilgisi henüz gelmedi. Birazdan yeniden dene.', 'kotu'); return; }      // son üye uyarısız çıkmasın
    var od = (t.veri || {}).oda || {}, rol = od.rolum || (od.ben_kurucu ? 'kurucu' : 'uye'), digerleri = ((t.veri || {}).uyeler || []).filter(function (k) { return k.id !== E.ben.id; });
    function ayril(yeni) { var p = { p_oda: t.odaId }; if (yeni) p.p_yeni = yeni; E.rpc('oda_ayril', p).then(gitti).catch(function (h) { E.tost(E.hataMetni(h), 'kotu'); }); }
    if (rol !== 'kurucu' || !digerleri.length || !od.izin) {
      E.sor(baslik, !digerleri.length && t.veri ? 'Odada tek sen varsın. Çıkınca oda ve mesajları silinir.' : rol === 'kurucu' ? 'Kuruculuk en eski üyeye geçer.' : metin, evet, true).then(function (e) { if (e) ayril(); }); return;
    }
    var p = E.katmanAc('<div class="obu"><div class="obu-h"><h3>Önce odayı birine bırak</h3><p>Kurucu sensin. Seçtiğin yoldaş yeni kurucu olur.</p></div><div class="obu-l">' + digerleri.map(function (k) {
      return '<button class="kisi-satir" data-yeni="' + esc(k.id) + '">' + E.avatar(k) + '<span><b>' + esc(k.isim) + '</b><span>@' + esc(k.kunye) + '</span></span>' + (k.oda_rol === 'yonetici' ? '<i class="obl-r yo">Yönetici</i>' : '') + '</button>'; }).join('') + '</div></div>', 'yaprak kisa');
    p.addEventListener('click', function (o) {
      var c = o.target.closest('[data-yeni]'); if (!c || !E.katmanimiKapat(c)) return; var k = digerleri.filter(function (x) { return x.id === c.dataset.yeni; })[0];
      E.sor('Oda ' + k.isim + ' adlı yoldaşa geçsin mi?', 'Yeni kurucu o olur, sen odadan ayrılırsın.', 'Devret ve ayrıl').then(function (e) { if (e) ayril(k.id); });
    });
  };

  E.is['oda-bilgi'] = function () {
    var t = E.yigin[E.yigin.length - 1];
    if (!t || t.ad !== 'oda' || !t.veri || !t.veri.oda) return;
    var el, bekleyen = [], b = {
      ad: 'oda-bilgi',
      html: E.sayfaBasligi('<div class="ad">Oda bilgisi</div>', '<button class="ikb" data-o="ad" aria-label="Odanın adını değiştir" hidden>' + ikon('pencil-outline') + '</button><button class="ikb" data-o="ekle" aria-label="Yoldaş ekle" hidden>' + ikon('account-plus-outline') + '</button>') + '<div class="ic obg"></div>',
      kur: function (x) { el = x; ciz(); davetler(); x.addEventListener('click', dokun); }, kapaninca: function () { t.bilgi = null; }
    };
    function oda() { return t.veri.oda; }
    function rolum() { return oda().rolum || (oda().ben_kurucu ? 'kurucu' : 'uye'); }
    function yonetir() { return rolum() !== 'uye'; }
    function yeniSunucu() { return !!oda().izin; }
    function yonetebilir(k) { return k.id !== E.ben.id && k.oda_rol !== 'kurucu' && (rolum() === 'kurucu' || rolum() === 'yonetici' && k.oda_rol === 'uye'); }
    function ciz() {
      var o = oda(), ic = E.$('.ic', el), y = ic.scrollTop, ekler = yonetir() || !!(o.izin && o.izin.ekle && !(o.sustum && Date.parse(o.sustum) > Date.now()));
      E.$('[data-o=ad]', el).hidden = !yonetir(); E.$('[data-o=ekle]', el).hidden = !ekler;
      ic.innerHTML = '<div class="obg-b">' + odaAvatar(o) + '<div><h3>' + esc(o.ad) + '</h3><small>' + t.veri.uyeler.length + ' yoldaş, ' + esc(new Date(o.olusturma).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })) + ' tarihinde kuruldu</small></div></div>' +
        (o.izin ? '<div class="bolum">Yönetim</div><div class="grup">' + IZIN.map(function (z) {
          var h = '<span class="ikon-kutu">' + ikon(z[1]) + '</span><span class="orta"><b>' + z[2] + '</b><span>' + (o.izin[z[0]] ? 'Herkes' : 'Yalnız yöneticiler') + '</span></span>';
          return yonetir() ? '<button class="satir" data-izin="' + z[0] + '">' + h + ikon('chevron-right', 'ok') + '</button>' : '<div class="satir">' + h + '</div>';
        }).join('') + '</div>' : '') +
        '<div class="bolum">Üyeler</div><div class="grup obg-l">' + t.veri.uyeler.map(function (k) {
          var sus = k.sus && Date.parse(k.sus) > Date.now();
          return '<button class="kisi-satir" data-uye="' + esc(k.id) + '">' + E.avatar(k) + '<span><b>' + esc(k.isim) + E.rozetVar(k) + (k.id === E.ben.id ? ' <em>(sen)</em>' : '') + '</b><span>' + (sus ? esc(E.susturmaYazi(k.sus)) + ' susturuldu' : '@' + esc(k.kunye)) + '</span></span>' +
            (k.oda_rol === 'kurucu' ? '<i class="obl-r">Kurucu</i>' : k.oda_rol === 'yonetici' ? '<i class="obl-r yo">Yönetici</i>' : yonetebilir(k) ? ikon('dots-vertical', 'ok') : '') + '</button>';
        }).join('') + '</div>' +
        (bekleyen.length ? '<div class="bolum">Cevap beklenenler</div><div class="grup obg-l">' + bekleyen.map(function (k) {
          return '<div class="kisi-satir">' + E.avatar(k) + '<span><b>' + esc(k.isim) + '</b><span>İstek gitti</span></span>' + (yonetir() ? '<button class="obl-x" data-iptal="' + esc(k.id) + '" aria-label="İsteği geri al">' + ikon('close') + '</button>' : '') + '</div>';
        }).join('') + '</div>' : '') +
        '<button class="obg-a" data-o="ayril">' + ikon('logout') + 'Odadan ayrıl</button>';
      ic.scrollTop = y;
    }
    function davetler() { E.rpc('oda_davetlileri', { p_oda: oda().id }).then(function (l) { bekleyen = l || []; if (el.isConnected) ciz(); }, function () { /* önemsiz */ }); }
    function yap(ad, p) { p.p_oda = oda().id; return E.rpc(ad, p).then(function () { E.dokun('basari'); return t.yenile().then(function () { return true; }); }).catch(function (h) { E.tost(E.hataMetni(h), 'kotu'); return false; }); }
    function uyeMenu(k) {
      var yonetici = k.oda_rol === 'yonetici', sus = k.sus && Date.parse(k.sus) > Date.now(), ad = k.isim || 'Yoldaş', yeni = yeniSunucu();
      var p = E.katmanAc('<div class="obu"><div class="obu-b">' + E.avatar(k) + '<div><b>' + esc(ad) + '</b><small>' + (k.katilma ? esc(new Date(k.katilma).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })) + ' tarihinde katıldı' : '@' + esc(k.kunye)) + '</small></div><button data-u="profil">Profili gör</button></div>' +
        (yeni ? '<div class="obu-g">' + (rolum() === 'kurucu' ? '<button data-u="rol">' + ikon('shield-crown-outline') + (yonetici ? 'Yöneticilikten al' : 'Yönetici yap') + '</button>' : '') +
          (yonetici ? '' : sus ? '<button data-u="susac">' + ikon('volume-high') + 'Susturmayı kaldır</button>' : '<button data-u="sus">' + ikon('clock-outline') + 'Sustur<small>1 saat, 1 gün, 7 gün</small></button>') +
          '<button data-u="sil">' + ikon('delete-sweep-outline') + 'Mesajlarını sil</button></div>' : '') +
        '<div class="obu-g"><button data-u="cikar" class="kir">' + ikon('account-remove-outline') + 'Odadan çıkar</button></div></div>', 'yaprak kisa');
      p.addEventListener('click', function (o) {
        var c = o.target.closest('[data-u]'); if (!c || !E.katmanimiKapat(c)) return; var is = c.dataset.u;
        if (is === 'profil') E.yoldasSayfa(k.kunye);
        else if (is === 'rol') yap('oda_uye_rol', { p_kisi: k.id, p_yonetici: !yonetici });
        else if (is === 'susac') yap('oda_uye_sustur', { p_kisi: k.id, p_dakika: null });
        else if (is === 'sus') E.secimAc('Ne kadar susturulsun?', [[60, '1 saat'], [1440, '1 gün'], [10080, '7 gün']].map(function (s) { return { id: s[0], ikon: 'clock-outline', ad: s[1] }; }), function (dk) { yap('oda_uye_sustur', { p_kisi: k.id, p_dakika: +dk }); });
        else if (is === 'sil') E.sor('Mesajları silinsin mi?', ad + ' bu odada ne yazdıysa herkesten silinir. Geri getirilemez.', 'Sil', true).then(function (e) { if (e) yap('oda_uye_mesajlari_sil', { p_kisi: k.id }).then(function (oldu) { if (oldu) t.kisiSil(k.id); }); });
        else if (is === 'cikar') E.sor(ad + ' çıkarılsın mı?', 'Odayı ve yeni mesajları göremez.', 'Çıkar', true).then(function (e) { if (e) yap('oda_uye_cikar', { p_kisi: k.id }); });
      });
    }
    function gitti() { E.veri.odalar = (E.veri.odalar || []).filter(function (x) { return x.id !== oda().id; }); E.sayfamiKapat(el); E.sayfamiKapat(t.el); }
    function ayrilSor() { E.odaAyrilSor(t, 'Odadan ayrılıyor musun?', 'Yeni mesajları göremezsin. Yazdıkların odada kalır.', 'Ayrıl', gitti); }
    function dokun(ev) {
      var ip = ev.target.closest('[data-iptal]'), u = ev.target.closest('[data-uye]'), z = ev.target.closest('[data-izin]'), c = ev.target.closest('[data-o]');
      if (E.katmanlar.length || E.yigin[E.yigin.length - 1] !== b) return;
      if (ip) { ip.disabled = true; E.rpc('oda_davet_iptal', { p_oda: oda().id, p_kisi: ip.dataset.iptal }).then(davetler).catch(function (h) { ip.disabled = false; E.tost(E.hataMetni(h), 'kotu'); }); return; }
      if (u) { var k = t.veri.uyeler.filter(function (x) { return x.id === u.dataset.uye; })[0]; if (!k) return; if (yonetebilir(k)) uyeMenu(k); else if (k.id !== E.ben.id) E.yoldasSayfa(k.kunye); return; }
      if (z) {
        var n = z.dataset.izin, bas = IZIN.filter(function (x) { return x[0] === n; })[0][2], simdi = !!oda().izin[n];
        E.secimAc(bas + '?', [{ id: '1', ikon: 'account-group-outline', ad: 'Herkes', on: simdi }, { id: '0', ikon: 'shield-crown-outline', ad: 'Yalnız yöneticiler', on: !simdi }], function (s) { if ((s === '1') !== simdi) yap('oda_izin_ayarla', { p_izin: n, p_herkes: s === '1' }); }); return;
      }
      if (!c) return; var is = c.dataset.o;
      if (is === 'ayril') ayrilSor();
      else if (is === 'ekle') {
        var haric = {}; t.veri.uyeler.forEach(function (k) { haric[k.id] = 1; });
        yoldasSecici('Yoldaş ekle', 'Ekle', haric, function (l, bt) {
          bt.disabled = true;
          E.rpc('oda_uye_ekle', { p_oda: oda().id, p_kisiler: l }).then(function () { E.katmanimiKapat(bt); E.dokun('basari'); t.yenile(); davetler(); }).catch(function (h) { bt.disabled = false; E.tost(E.hataMetni(h), 'kotu'); });
        });
      } else if (is === 'ad') {
        var p = E.katmanAc('<div class="tdl"><div class="tdl-b">' + ikon('pencil-outline') + '<b>Odanın adı</b></div><input class="girdi" maxlength="40" value="' + esc(oda().ad) + '">' +
          '<div class="dgm"><button class="cerceve" data-is="katman-kapat">Vazgeç</button><button class="dolu">Kaydet</button></div></div>', 'yaprak kisa');
        E.$('.dolu', p).onclick = function () {
          var ad = E.$('input', p).value.trim(); if (ad === oda().ad) { E.katmanimiKapat(p); return; }
          E.rpc('oda_duzenle', { p_oda: oda().id, p_ad: ad }).then(function () { E.katmanimiKapat(p); E.dokun('basari'); t.yenile(); }).catch(function (h) { E.tost(E.hataMetni(h), 'kotu'); });
        };
      }
    }
    b.ciz = function () { if (el && el.isConnected) ciz(); };
    t.bilgi = b; E.sayfaAc(b);
  };
})();
