// ERKAM — Meclis odaları: birkaç yoldaşın birlikte konuştuğu grup sohbetleri
(function () {
  'use strict';
  var E = window.E, esc = E.esc, ikon = E.ikon;

  // Oda mührü: odanın kimliğinden üretilen yıldız motifi ve adının baş harfleri. Aynı oda her yerde aynı mührü taşır.
  var MUHUR = [['#0B5947', '#4FD6AA'], ['#0C4A60', '#6CC3E0'], ['#48305F', '#C3A0E8'], ['#5B3E14', '#F0AE4B']];
  function odaAvatar(o) {
    var ad = String(o.ad || ''), s = 7, yol = '', nokta = '', i, a, P = Math.PI * 2;
    Array.from(String(o.id || ad)).forEach(function (c) { s = (s * 31 + c.codePointAt(0)) >>> 0; });
    var r = MUHUR[s % 4], n = [8, 10, 12][(s >>> 4) % 3], adim = n === 8 ? 3 : n === 10 ? 3 : 5, don = (s >>> 7) % 24 / 24 * P / n;
    for (i = 0; i <= n; i++) { a = don + i * adim * P / n; yol += (i ? 'L' : 'M') + (24 + 19 * Math.cos(a)).toFixed(1) + ' ' + (24 + 19 * Math.sin(a)).toFixed(1); }
    for (i = 0; i < n; i++) { a = don + i * P / n; nokta += '<circle cx="' + (24 + 19 * Math.cos(a)).toFixed(1) + '" cy="' + (24 + 19 * Math.sin(a)).toFixed(1) + '" r="1.25"/>'; }
    var harf = ad.trim().split(/\s+/).filter(function (x) { return /[\p{L}\d]/u.test(x); }).slice(0, 2).map(function (x) { return x.match(/[\p{L}\d]/u)[0]; }).join('').toLocaleUpperCase('tr') || 'M';
    return '<span class="oda-av" style="--mz:' + r[0] + ';--mc:' + r[1] + '"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="' + yol + 'Z"/>' + nokta + '</svg><b>' + esc(harf) + '</b></span>';
  }

  // Mesajlar › Meclis Odaları listesi
  E.odaListesi = function (kap, q) {
    var hesap = E.veri;
    function ciz() {
      var l = (E.veri.odalar || []).filter(function (o) { return !q || o.ad.toLocaleLowerCase('tr').indexOf(q) !== -1; });
      if (!E.veri.odalar) { kap.innerHTML = '<div class="yukleniyor"><div class="cark"></div></div>'; return; }
      kap.innerHTML = l.length ? l.map(function (o) {
        var s = o.son || {};
        var son = s.tur === 'sistem' ? '<i>' + esc(s.icerik) + '</i>' : (s.benden ? 'Sen: ' : (s.isim ? esc(s.isim) + ': ' : '')) + esc(s.icerik || '');
        return '<div class="kart sohbet-satir oda-satir" data-is="oda-ac" data-id="' + esc(o.id) + '">' + odaAvatar(o) +
          '<div class="orta"><b><em>' + esc(o.ad) + '</em><small>' + o.uye_sayisi + ' yoldaş</small></b><span>' + son + '</span></div>' +
          '<div class="sag' + (o.okunmamis > 0 ? ' yeni' : '') + '">' + esc(E.kisaZaman(o.son_mesaj)) +
          (o.okunmamis > 0 ? '<span class="sayi">' + o.okunmamis + '</span>' : '') + '</div></div>';
      }).join('') : '<div class="oda-bos">' + ikon('account-group-outline') + '<b>' + (q ? 'Aradığın oda bulunamadı.' : 'Henüz bir meclis odan yok') + '</b>' +
        (q ? '' : '<span>Yoldaşlarınla bir oda kurup birlikte istişare et. Risale okumaları, ders halkaları, aile meclisi...</span>' +
        '<button class="dolu" data-is="oda-kur">' + ikon('account-multiple-plus-outline') + 'Meclis Odası Kur</button>') + '</div>';
    }
    ciz();
    E.rpc('odalarim').then(function (d) {
      if (hesap !== E.veri) return;
      E.veri.odalar = d || [];
      if (E.veri.mesajCip === 'meclis' && E.$('#mesaj-liste') === kap) ciz();
    }).catch(function (h) { if (!E.veri.odalar) kap.innerHTML = '<div class="bos-not">' + ikon('wifi-off') + esc(E.hataMetni(h)) + '</div>'; });
  };
  E.is['oda-ac'] = function (el) {
    var id = el.getAttribute('data-id');
    var o = (E.veri.odalar || []).filter(function (x) { return x.id === id; })[0];
    E.odaSayfa(id, o);
  };

  // ---------- Yoldaş seçici (oda kurma / üye ekleme) ----------
  function yoldasSecici(baslik, dugme, haric, bitti) {
    var secili = {}, liste = [];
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
      }).join('') : '<div class="bos-not">' + (liste.length ? 'Bu isimde yoldaş yok.' : 'Odaya ekleyebilmek için önce yoldaş edinmelisin.') + '</div>';
      var s = Object.keys(secili);
      sec.innerHTML = s.map(function (id) { var k = secili[id]; return '<button data-cikar="' + esc(id) + '">' + E.avatar(k) + '<span>' + esc(k.isim.split(' ')[0]) + '</span>' + ikon('close') + '</button>'; }).join('');
      sec.hidden = !s.length;
      b.disabled = !s.length;
      b.textContent = dugme + (s.length ? ' (' + s.length + ')' : '');
    }
    // her iki yöndeki yoldaşları birleştir
    var ben = E.ben || {};
    Promise.all([
      E.rpc('yoldas_listesi', { p_kisi: ben.id, p_yon: 'edindigi', p_metin: null }).catch(function () { return []; }),
      E.rpc('yoldas_listesi', { p_kisi: ben.id, p_yon: 'yoldaslari', p_metin: null }).catch(function () { return []; })
    ]).then(function (r) {
      var gor = {};
      [].concat(r[0] || [], r[1] || []).forEach(function (k) {
        var p = k.profil || k;
        if (!p.id || gor[p.id] || p.id === ben.id || (haric && haric[p.id])) return;
        gor[p.id] = 1; liste.push(p);
      });
      liste.sort(function (a, b2) { return a.isim.localeCompare(b2.isim, 'tr'); });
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
          E.katmanKapat();
          E.veri.odalar = null;
          E.odaSayfa(id, { ad: isim });
        }).catch(function (h) { b.disabled = false; E.tost(h && String(h.message).indexOf('oda_cok') !== -1 ? 'En fazla 20 oda kurabilirsin.' : E.hataMetni(h), 'kotu'); });
      });
    };
  };

  // ---------- Oda sohbeti ----------
  E.odaSayfa = function (id, ozet) {
    var veri = null, zamanlayici = null, kapandi = false, hesap = E.veri, mesajlar = [], kanal = null, canli = false, cekiliyor = false, sonCekim = 0, yazi, ag, birakDinle;
    var tanim = {
      ad: 'oda', odaId: id,
      html: E.sayfaBasligi('<button class="ad oda-bas" data-is="oda-bilgi">' + odaAvatar({ id: id, ad: (ozet && ozet.ad) || 'Meclis Odası' }) + '<span>' + esc((ozet && ozet.ad) || 'Meclis Odası') + '<small>Meclis odası</small></span></button>',
          '<button class="ikb" data-is="oda-bilgi" aria-label="Oda bilgisi">' + ikon('information-outline') + '</button>') +
        '<div class="ic sb-ic"><div class="yukleniyor"><div class="cark"></div></div></div><div></div>',
      kur: function (el) {
        // sonId yalnız sunucudan çekilenlerle ilerler: kendi mesajım araya giren bir yoldaşın mesajını atlatmasın
        var ic = E.$('.ic', el), kap = document.createElement('div'), satir = new Map(), silinen = new Set(), sonId = 0, eskiBitti = false, eskiAl = false, kay;
        kap.className = 'balonlar';
        yazi = E.yazAlani(el.lastElementChild, { yer: 'Meclise kelamını söyle...', taslak: 'oda-' + id, ekler: '<button class="yaz-ist" aria-label="İstişare aç">' + ikon('poll') + '</button>',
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
        function basCiz() {
          var o = veri.oda, b = E.$('.oda-bas', el);
          if (b) b.innerHTML = odaAvatar({ id: id, ad: o.ad }) +
            '<span>' + esc(o.ad) + '<small>' + (veri.uyeler || []).length + ' yoldaş</small></span>';
        }
        function satirYap(m, yeniKisi) {
          var k = m.kisi || {}, b = document.createElement('div'), ek = m.ek && E.ekEl(m.ek), e = b;
          b._m = m; e._b = b;
          if (m.tur === 'sistem') { b.className = 'oda-sis'; b.textContent = m.icerik; return b; }
          b.className = 'balon ' + (m.benden ? 'ben' : 'onlar') + (m.istisare ? ' anketli' : '') + E.balonSinifi(m, ek);
          if (yeniKisi) b.insertAdjacentHTML('beforeend', '<b class="oda-ki">' + esc(k.isim || 'Ayrılan yoldaş') + '</b>');
          if (m.istisare) b.insertAdjacentHTML('beforeend', '<span class="ist-soru">' + ikon('poll') + '</span>');
          if (ek) b.appendChild(ek); else E.metinKoy(b, m.icerik);
          if (m.istisare) b.insertAdjacentHTML('beforeend', E.istisareHtml(m.istisare));
          b.appendChild(document.createElement('small')); E.balonDurum(b, m);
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
            imza = yeniKisi + (i ? [i.toplam, i.benim, i.bitti].join(':') : ''); s = satir.get(m.id);
            if (!s || s._im !== imza) { if (!s) yeniler.push(m); s = satirYap(m, yeniKisi); s._im = imza; satir.set(m.id, s); }
            s._b.classList.toggle('ard', !!ard); duran.add(m.id); l.push(s);
          });
          satir.forEach(function (_, k) { if (!duran.has(k)) satir.delete(k); });
          if (!mesajlar.length) { ic.innerHTML = '<div class="bos-not">' + ikon('account-group-outline') + 'Meclise ilk selamı sen ver.</div>'; return; }
          E.sirala(kap, l); if (!kap.parentNode) ic.replaceChildren(kap);
          if (ustten) { ic.scrollTop = ic.scrollHeight - boy; return; }
          if (!ilkCizim) yeniler.forEach(function (m) { if (m.tur !== 'sistem') E.balonHareket(satir.get(m.id)._b, m.benden); });
          if (dibe || dip) kay.alt(!ilkCizim && !dibe); else if (yeniler.length) kay.yeni(yeniler.length);
        }
        function sakla() { if (veri && hesap === E.veri) E.yerel('meclis/' + id, { oda: veri.oda, uyeler: veri.uyeler, mesajlar: mesajlar.filter(function (m) { return typeof m.id === 'number'; }).slice(-30) }); }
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
          if (!kapandi) { kapandi = true; clearInterval(zamanlayici); E.yerel('meclis/' + id, null); E.tost('Bu odada artık değilsin.', 'kotu'); E.sayfaKapat(); } return true;
        }
        function yukle(ilk) {
          var anlik = new Set(mesajlar.map(function (m) { return m.id; }));
          return E.rpc('oda_getir', { p_oda: id, p_once: null, p_limit: 80 }).then(function (d) {
            if (kapandi || !d || hesap !== E.veri) return;
            veri = d; tanim.veri = d;
            var l = d.mesajlar || [], enk = l.length ? l[0].id : Infinity, bende = new Map();
            l.forEach(function (m) { if (m.benden && m.anahtar) mesajlar.forEach(function (x) { if (x.q && x.an === m.anahtar) E.kuyruk.bitti(x.q, m); }); });
            mesajlar.forEach(function (m) { bende.set(m.id, m); });
            // Bekleyenler, istek sürerken onaylananlar ve yukarı kaydırılarak açılan geçmiş korunur.
            // Son 80 mesaj elimizdekilere değmiyorsa arada boşluk vardır: eskiyi bırak, yukarı kaydırınca sırayla gelsin.
            var gelen = new Set(l.map(function (m) { return m.id; })), kopuk = l.length >= 80 && anlik.size > 0 && !l.some(function (m) { return anlik.has(m.id); }); if (kopuk) eskiBitti = false;
            mesajlar = mesajlar.filter(function (m) { return typeof m.id !== 'number' || !gelen.has(m.id) && (!anlik.has(m.id) || m.id < enk && !kopuk); }).concat(l.map(function (m) { var v = bende.get(m.id); return v ? Object.assign(v, m) : m; }));
            if (l.length) sonId = Math.max(sonId, l[l.length - 1].id); if (l.length < 80) eskiBitti = true;
            basCiz(); ciz(ilk); sakla();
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
        function yolla(metin, ek, dosya, kuc) {
          var q = E.kuyruk.yeni('oda-' + id, metin, ek, dosya, kuc); mesajlar.push(E.bekleyenBalon(q)); ciz(true); E.kuyruk.gonder(q);
        }
        birakDinle = E.kuyruk.dinle('oda-' + id, function (q, olay, veri) {
          var m = mesajlar.filter(function (x) { return x.q === q; })[0], e = m && satir.get(m.id); if (!m || kapandi) return;
          if (olay === 'onay') { onayla(m, veri); sakla(); return; }
          if (olay === 'yuzde') { if (e) e._b.style.setProperty('--y', veri + '%'); return; }
          m.bekle = q.bekle; m.hata = q.hata; if (e) E.balonDurum(e._b, m); if (veri && !ayrildi(veri) && q.kesin) E.tost(E.hataMetni(veri), 'kotu');
        });
        kap.addEventListener('click', function (o) { var b = o.target.closest('.basarisiz'); if (b && b._m.hata) E.kuyruk.gonder(b._m.q); });
        function kaldir(m) { var e = satir.get(m.id); if (!e || silinen.has(m.id)) return; E.balonDagit(e._b, function () { silinen.add(m.id); ciz(); sakla(); }); }
        E.basiliTut(kap, function (b) {
          E.mesajSecenek(b._m, function (m, herkes) {
            E.mesajSil(m, herkes, { on: 'oda_', kaldir: kaldir, sur: function (m) { var e = satir.get(m.id); if (e) E.balonDurum(e._b, m); }, geri: function (m) { if (kapandi) return; m.bekle = false; silinen.delete(m.id); mesajlar.push(m); ciz(); sakla(); } });
          }, function (m) { mesajlar = mesajlar.filter(function (x) { return x !== m; }); ciz(); });
        });
        function abone() {
          if (!E.sb || !E.sb.channel) return;
          var kur = function () {
            if (kapandi) return;
            kanal = E.sb.channel('oda:' + id, { config: { private: true } })
              .on('broadcast', { event: 'mesaj' }, function () { yeniCek(); })
              .on('broadcast', { event: 'sil' }, function (o) { var m = o && o.payload && mesajlar.filter(function (x) { return x.id === o.payload.id; })[0]; if (m) kaldir(m); })
              .on('broadcast', { event: 'oy' }, function (o) {
                var ist = o && o.payload && o.payload.istisare;
                if (!ist) return;
                E.rpc('istisare_json', { p_id: ist }).then(function (y) { if (y && !kapandi) E.istisareGuncelle(y); }, function () { /* önemsiz */ });
              })
              .subscribe(function (durum) {
                var once = canli;
                canli = durum === 'SUBSCRIBED';
                if (canli && !once) yeniCek();   // bağlanana kadar kaçan olduysa
              });
          };
          try {
            var r = E.sb.realtime && E.sb.realtime.setAuth ? E.sb.realtime.setAuth() : null;
            if (r && r.then) r.then(kur, kur); else kur();
          } catch (e) { kur(); }
        }
        tanim.yenile = function () { return yukle(false); };
        var kayit = E.yerel('meclis/' + id); if (kayit && kayit.mesajlar.length) { veri = kayit; mesajlar = kayit.mesajlar; basCiz(); }
        E.kuyruk.hedefin('oda-' + id).forEach(function (q) { mesajlar.push(E.bekleyenBalon(q)); }); if (mesajlar.length) ciz(true);
        yukle(true).then(abone);
        // yedek yoklama: canlı bağlantı varsa dakikada bir, yoksa 8 saniyede bir — yalnızca yeni mesajlar
        zamanlayici = setInterval(function () {
          if (document.hidden || kapandi) return;
          if (Date.now() - sonCekim >= (canli ? 60000 : 8000)) yeniCek();
        }, 4000);
        tanim._gorunur = function () { if (!document.hidden) yeniCek(); };
        document.addEventListener('visibilitychange', tanim._gorunur);
        ag = function () { if (!kapandi) yeniCek(); }; addEventListener('online', ag);
      },
      kapaninca: function () {
        kapandi = true;
        if (birakDinle) birakDinle(); if (yazi) yazi.birak(); removeEventListener('online', ag);
        clearInterval(zamanlayici);
        if (tanim._gorunur) document.removeEventListener('visibilitychange', tanim._gorunur);
        if (kanal && E.sb && E.sb.removeChannel) { try { E.sb.removeChannel(kanal); } catch (e) { /* önemsiz */ } kanal = null; }
        E._istisareDinle = null;
        E.veri.odalar = null;
        if (E.ekran === 'mesajlar' && E._mesajCiz) E._mesajCiz();
        E.beniYenile();
      }
    };
    E.sayfaAc(tanim);
  };

  // ---------- Oda bilgisi: üyeler, ad değiştir, ayrıl ----------
  E.is['oda-bilgi'] = function () {
    var t = E.yigin[E.yigin.length - 1];
    if (!t || t.ad !== 'oda' || !t.veri) return;
    var d = t.veri, o = d.oda, kurucu = o.ben_kurucu;
    var y = E.katmanAc('<div class="obl"><div class="obl-b">' + odaAvatar(o) + '<h3>' + esc(o.ad) + '</h3><small>' + d.uyeler.length + ' yoldaş · ' +
        esc(new Date(o.olusturma).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })) + ' tarihinde kuruldu</small></div>' +
      (kurucu ? '<div class="obl-d"><button data-o="ekle">' + ikon('account-plus-outline') + 'Yoldaş Ekle</button><button data-o="ad">' + ikon('pencil-outline') + 'Adı Değiştir</button></div>' : '') +
      '<div class="bolum">Üyeler</div><div class="obl-l">' + d.uyeler.map(function (k) {
        return '<div class="kisi-satir">' + E.avatar(k) + '<span><b>' + esc(k.isim) + E.rozetVar(k) + (k.id === E.ben.id ? ' <em>(sen)</em>' : '') + '</b><span>@' + esc(k.kunye) + '</span></span>' +
          (k.oda_rol === 'kurucu' ? '<i class="obl-r">Kurucu</i>' : kurucu ? '<button class="obl-x" data-cikar="' + esc(k.id) + '" data-ad="' + esc(k.isim) + '" aria-label="Çıkar">' + ikon('account-remove-outline') + '</button>' : '') + '</div>';
      }).join('') + '</div>' +
      '<button class="obl-ayril" data-o="ayril">' + ikon('logout') + 'Odadan Ayrıl</button></div>', 'yaprak');
    y.onclick = function (ev) {
      var c = ev.target.closest('[data-cikar]');
      if (c) {
        var kid = c.getAttribute('data-cikar'), ad = c.getAttribute('data-ad');
        E.sor('Odadan çıkar', ad + ' meclis odasından çıkarılacak.', 'Çıkar', true).then(function (e) {
          if (!e) return;
          E.rpc('oda_uye_cikar', { p_oda: o.id, p_kisi: kid }).then(function () { E.katmanKapat(); t.yenile(); }).catch(function (h) { E.tost(E.hataMetni(h), 'kotu'); });
        });
        return;
      }
      var b = ev.target.closest('[data-o]'); if (!b) return;
      var is = b.getAttribute('data-o');
      if (is === 'ayril') {
        E.sor('Odadan ayrıl', '"' + o.ad + '" odasından ayrılacaksın.' + (kurucu && d.uyeler.length > 1 ? ' Kuruculuk en eski üyeye geçecek.' : ''), 'Ayrıl', true).then(function (e) {
          if (!e) return;
          E.rpc('oda_ayril', { p_oda: o.id }).then(function () { E.katmanKapat(); E.sayfaKapat(); }).catch(function (h) { E.tost(E.hataMetni(h), 'kotu'); });
        });
      } else if (is === 'ekle') {
        var haric = {}; d.uyeler.forEach(function (k) { haric[k.id] = 1; });
        E.katmanKapat();
        yoldasSecici('Yoldaş ekle', 'Ekle', haric, function (l, bt) {
          bt.disabled = true;
          E.rpc('oda_uye_ekle', { p_oda: o.id, p_kisiler: l }).then(function () { E.katmanKapat(); t.yenile(); }).catch(function (h) { bt.disabled = false; E.tost(E.hataMetni(h), 'kotu'); });
        });
      } else if (is === 'ad') {
        E.katmanKapat();
        var p = E.katmanAc('<div class="tdl"><div class="tdl-b">' + ikon('pencil-outline') + '<b>Odanın adı</b></div><input class="girdi" maxlength="40" value="' + esc(o.ad) + '">' +
          '<div class="dgm"><button class="cerceve" data-is="katman-kapat">Vazgeç</button><button class="dolu">Kaydet</button></div></div>', 'yaprak kisa');
        E.$('.dolu', p).onclick = function () {
          E.rpc('oda_duzenle', { p_oda: o.id, p_ad: E.$('input', p).value }).then(function () { E.katmanKapat(); t.yenile(); }).catch(function (h) { E.tost(E.hataMetni(h), 'kotu'); });
        };
      }
    };
  };
})();
