// ERKAM — Emanet ve Hukuk: ilk giriş tanıtımı + onay (ahid), metin okuyucu, verilerimi indir, KVKK başvurusu
(function () {
  'use strict';
  var E = window.E, esc = E.esc, ikon = E.ikon, H = window.HUKUK;

  // ---------- Selçuklu yıldızı onay rozeti ----------
  var YILDIZ = 'M19.78 19.78 4.22 19.78 4.22 4.22 19.78 4.22ZM12 23 1 12 12 1 23 12Z';
  var TIK = 'M7.6 12.3 10.6 15.3 16.6 9.1';
  E.rozet = function (sinif) {
    return '<svg class="ik onayr' + (sinif ? ' ' + sinif : '') + '" viewBox="0 0 24 24" aria-label="Onaylı"><path d="' + YILDIZ + '" fill="#10b981"/>' +
      '<path d="' + TIK + '" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  };
  E.rozetVar = function (k) { return k && (k.rol === 'yonetim' || k.onayli) ? E.rozet() : ''; };
  E.rozetCanvas = function (x, ox, oy, boy) {
    x.save(); x.translate(ox, oy); x.scale(boy / 24, boy / 24);
    x.fillStyle = '#10b981'; x.fill(new Path2D(YILDIZ));
    x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(new Path2D(TIK));
    x.restore();
  };

  // ---------- tanıtım adımları: [şekil, başlık, içerik] ----------
  function liste(l) {
    return '<dl class="tn-l">' + l.map(function (m) { return '<div><dt>' + esc(m[0]) + '</dt><dd>' + esc(m[1]) + '</dd></div>'; }).join('') + '</dl>';
  }
  var ANLAT = [
    { sekil: 'star-crescent', baslik: 'Burası bir meclis.',
      govde: '<p>Adını, ilk Müslümanların emniyetle toplanıp ilim öğrendiği evden alıyor: Safa tepesinin eteğindeki Erkam\'ın evi.</p>' +
        '<p>ERKAM, o evin emniyetini dijital dünyaya taşıma gayretidir.</p>' },
    { sekil: 'lock', baslik: 'Verilerin satılmaz.',
      govde: liste([
        ['Reklam da takip de yok', 'Reklam gösterilmez, profilin çıkarılmaz, izleme aracı kullanılmaz.'],
        ['Gerekenden fazlası istenmez', 'Yalnızca meclisin çalışması için zorunlu olan bilgiler alınır.'],
        ['Son söz senin', 'Verilerini istediğin an indirir, düzeltir ya da tamamen silersin.']]) },
    { sekil: 'eye', baslik: 'Neyi, niçin aldığımızı bil.',
      govde: liste([
        ['E-posta', 'Giriş, kod ile tasdik ve şifre yenileme için. Kimse göremez.'],
        ['Doğum tarihi', 'Yasal yaş sınırı için. Kimseye gösterilmez.'],
        ['Profil ve kelamlar', 'Meclisle paylaşmayı kendin seçtiklerin.'],
        ['Mesajlar', 'Yalnızca sen ve karşındaki yoldaş görür.'],
        ['Bildirim anahtarı', 'Sadece sana ulak gönderebilmek için.']]) +
        '<p class="tn-yok"><b>Asla almadıklarımız:</b> konum, rehber, mikrofon, arama kayıtları, reklam kimliği.</p>' +
        '<p class="tn-kucuk">Verilerin Almanya\'daki (AB) sunucularda, şifreli bağlantıyla saklanır. KVKK başvurularına 30 gün içinde cevap verilir.</p>' },
    { sekil: 'scale-balance', baslik: 'Söze itiraz et, kişiye değil.',
      govde: liste([
        ['Edep', 'Hakaret ve alay yoktur.'],
        ['Mahremiyet', 'Kimsenin fotoğrafı, sırrı, mesajı izinsiz paylaşılmaz.'],
        ['Doğruluk', 'Yalan haber, iftira ve fitne yayılmaz.'],
        ['Temiz içerik', 'Müstehcenlik, şiddet ve yasa dışı içerik barınmaz.']]) +
        '<p class="tn-kucuk"><b>Kelamının mesuliyeti sana aittir.</b> Kurala aykırı içerik kaldırılır; gerekirse hesap susturulur veya meclisten uzaklaştırılır.</p>' }
  ];
  var DOGUM = { sekil: { yazi: '15+' }, baslik: 'Doğum tarihin ne?', dogum: true,
    govde: '<p>15 yaşından küçükler meclise katılamaz. Doğum tarihin kimseye gösterilmez.</p><div class="tkr-k" id="em-dogum"></div>' +
      '<div id="em-uyari" role="alert" hidden>Geçersiz tarih; günü veya ayı kontrol et.</div>' };
  var AHID = { sekil: 'muhur', baslik: 'Son adım, ahdin.', son: true };

  // Giriş filminde yazılan kod (satır en çok 34 karakter). m: anahtar söz, b: ad, s: işaret, a: metin, y: işlev, p: sayı
  function filmKod(ad) {
    if (ad.length > 12) ad = ad.slice(0, 11) + '…';
    return [
      [['m', 'const '], ['b', 'yoldaş'], ['s', ' = '], ['a', '"' + ad + '"']],
      [['b', 'meclis.'], ['y', 'kapıyıAç'], ['s', '({']],
      [['b', '  bölüm'], ['s', ': ['], ['a', '"şûra"'], ['s', ', '], ['a', '"suffe"'], ['s', '],']],
      [['b', '  reklam'], ['s', ': '], ['p', '0'], ['s', ', '], ['b', 'takip'], ['s', ': '], ['p', '0'], ['s', ',']],
      [['b', '  verin'], ['s', ': '], ['a', '"satılmaz"']],
      [['s', '})']],
      [['y', 'gir'], ['s', '('], ['b', 'yoldaş'], ['s', ')']]
    ];
  }

  var AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function ahidHtml(guncelleme) {
    return (guncelleme ? '<p>Emanet metinlerimiz güncellendi. Devam etmeden önce yeni hâllerini onaylaman gerekiyor.</p>' : '') +
      '<button class="tn-onay" data-o="sartlar" aria-pressed="false"><i>' + ikon('check') + '</i><span><a data-metin="sartlar">Kullanım Şartları</a>\'nı ve <a data-metin="nizam">Topluluk Nizamı</a>\'nı okudum; kabul ediyorum.</span></button>' +
      '<button class="tn-onay" data-o="aydinlatma" aria-pressed="false"><i>' + ikon('check') + '</i><span><a data-metin="aydinlatma">KVKK Aydınlatma Metni</a>\'ni ve <a data-metin="gizlilik">Gizlilik Politikası</a>\'nı okudum.</span></button>' +
      '<p class="tn-kucuk">Veri sorumlusu: ' + esc(H.sorumlu) + ', ' + esc(H.eposta) + '</p>';
  }

  // Tanıtım + onay. tamam(): meclise giriş devam eder.
  E.is['tanitim-izle']=function(){ E.emanetSihirbaz(function(){},{izle:true}); };
  E.emanetSihirbaz = function (tamam,ayar) {
    if (E.$('.emn')) return;
    var izle=ayar && ayar.izle, bir=ayar && ayar.bir, kilit=false, kapandi=false;
    var b = E.ben || {}, guncelleme = !izle && !bir && (b.emanet_surum || 0) > 0, dogumVar = !!b.dogum_var;
    var A = guncelleme ? [] : ANLAT.slice();
    if (!izle && !bir) { if (!dogumVar) A.push(DOGUM); A.push(AHID); }
    var sira = 0, onay = { sartlar: false, aydinlatma: false }, tarih = null, tkr = null, tz = null, filmDur = null;
    var kok = document.createElement('div');
    kok.className = 'emn tn';
    kok.innerHTML = '<div class="tn-ust"><button class="tn-geri" aria-label="Geri">' + ikon('arrow-left') + '</button><div class="tn-cizgi">' + A.map(function () { return '<i></i>'; }).join('') + '</div></div>' +
      '<div class="tn-sahne"></div><div class="tn-alt"><button class="tn-ileri"></button></div>';
    document.getElementById('uyg').appendChild(kok);
    document.body.classList.add('emn-acik');
    var sahne = E.$('.tn-sahne', kok), ileri = E.$('.tn-ileri', kok), geri = E.$('.tn-geri', kok);
    // Noktaların yeri: başlığın üstündeki boşluğun ortası
    function yerles() {
      if (kok.classList.contains('bitti')) return;      // film kendi yerini bilir
      var h = kok.clientHeight, ust = h * (h < 700 ? .27 : .34);
      kok.style.setProperty('--ust', ust + 'px');
      E.sahne.yer(kok.clientWidth / 2, (60 + ust) / 2, Math.max(40, Math.min(200, (ust - 76) * .92)));
    }
    E.sahneIste(function () {
      if (kapandi) return;
      E.sahne.tasi(kok).oran(1); yerles(); E.sahne.bicim(sekil());
    });
    function sekil() {
      var a = A[sira];
      if (!a.dogum || !tarih) return a.sekil;
      var y = yas(dogum());
      return y >= 0 ? { yazi: String(y) } : a.sekil;      // ışıklı rakam: doğum yılı değil, bugünkü yaş
    }
    function ciz(yon) {
      var a = A[sira];
      onay = { sartlar: false, aydinlatma: false };
      [].forEach.call(E.$('.tn-cizgi', kok).children, function (n, i) { n.className = i <= sira ? 'dolu' : ''; });
      sahne.innerHTML = '<div class="tn-kart"><h2>' + esc(a.baslik) + '</h2>' + (a.son ? ahidHtml(guncelleme) : a.govde) + '</div>';
      sahne.scrollTop = 0;
      if (sahne.firstChild.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches && yon)
        sahne.firstChild.animate([{ opacity: 0, transform: 'translateX(' + (yon === 'geri' ? -44 : 44) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
      if (E.sahne.burada(kok)) E.sahne.bicim(sekil());
      geri.style.visibility = sira === 0 && !izle && !guncelleme ? 'hidden' : '';
      ileri.classList.toggle('son', !!a.son);
      ileri.textContent = a.son ? 'Ahdimi veriyorum' : sira === A.length - 1 ? (izle ? (E.oturum && E.ben ? 'Giriş filmini izle' : 'Bitti') : 'Meclise gir') : 'Devam';
      if (a.dogum) dogumKur();
      if (a.son || (bir || izle) && sira === A.length - 1) E.sesHazirla(E.ahitSesi);
      denetle();
    }
    function dogumKur() {
      var yil = new Date().getFullYear(), g = [], y = [], i, k = E.$('#em-dogum', sahne), eski = tarih;
      for (i = 1; i <= 31; i++) g.push([i, i]);
      for (i = yil - 15; i >= yil - 100; i--) y.push([i, i]);
      tkr = [E.tekerlek(k, 'Gün', g, degisti), E.tekerlek(k, 'Ay', AY.map(function (a, i) { return [i + 1, a]; }), degisti), E.tekerlek(k, 'Yıl', y, degisti)];
      if (eski) tkr.forEach(function (t, i) { if (eski[i]) t.sec(eski[i]); });
    }
    function degisti() {
      if (!tkr || tkr.length < 3) return;
      tarih = tkr.map(function (t) { return t.deger(); });
      denetle();
      clearTimeout(tz); tz = setTimeout(function () { if (!kapandi && A[sira].dogum && E.sahne.burada(kok)) E.sahne.bicim(sekil()); }, 140);
    }
    function dogum() {
      if (dogumVar) return null;
      if (!tarih) return undefined;
      var g = tarih[0], a = tarih[1], y = tarih[2];
      if (g && a && new Date(y || 2000, a - 1, g).getMonth() !== a - 1) return false;
      if (!g || !a || !y) return undefined;
      return y + '-' + (a < 10 ? '0' : '') + a + '-' + (g < 10 ? '0' : '') + g;
    }
    function yas(d) {
      if (!d) return -1;
      var p = d.split('-'), a = +p[1], g = +p[2], b = new Date(), ba = b.getMonth() + 1;
      return b.getFullYear() - p[0] - (ba < a || (ba === a && b.getDate() < g) ? 1 : 0);
    }
    function yasKucukMu(d) { return !!d && yas(d) < 15; }
    function denetle() {
      var a = A[sira], d = dogum(), u = E.$('#em-uyari', kok);
      if (u) u.hidden = d !== false;
      ileri.disabled = a.dogum ? !d : a.son ? !(onay.sartlar && onay.aydinlatma) : false;
    }
    sahne.addEventListener('click', function (o) {
      if(kilit || izle) return;
      var m = o.target.closest('[data-metin]');
      if (m) { o.preventDefault(); o.stopPropagation(); metinAc(m.getAttribute('data-metin'), true); return; }
      var k = o.target.closest('[data-o]');
      if (k) { var ad = k.getAttribute('data-o'); onay[ad] = !onay[ad]; k.classList.toggle('on', onay[ad]); k.setAttribute('aria-pressed', onay[ad]); E.dokun('hafif'); denetle(); }
    });
    var bas;
    kok.addEventListener('touchstart',o=>{bas=o.touches.length===1 && !o.target.closest('.tkr,button')?o.touches[0]:null;},{passive:true});
    kok.addEventListener('touchcancel',()=>{bas=null;});
    kok.addEventListener('touchend',o=>{
      if (!bas || kilit) return;
      var t=o.changedTouches[0],dx=t.clientX-bas.clientX,dy=t.clientY-bas.clientY;
      bas=null;
      if(Math.abs(dx)<Math.max(65,Math.abs(dy)*1.6)) return;
      if(dx<0 && !A[sira].son && !((izle || bir) && sira===A.length-1)) ileri.click();
      if(dx>0 && sira) geri.click();
    },{passive:true});
    kok._geri=()=>geri.click();
    geri.onclick = function () {
      if(kilit) return;
      if(izle && !sira){ kapat(); tamam(); return; }
      if (guncelleme && !sira) {
        E.sor('Ahid vermeden çık', 'Onay vermeden meclise giremezsin. Oturumun kapatılacak; istediğin zaman geri dönebilirsin.', 'Çıkış Yap', true).then(function (e) {
          if (!kapandi && e) { kapat(); E.cikisYap(); }
        });
        return;
      }
      if (sira > 0) { sira--; ciz('geri'); }
    };
    function gonder(d) {
      kilit=geri.disabled=sahne.inert=true;
      ileri.disabled = true; ileri.innerHTML = '<span class="cark kucuk"></span>';
      E.rpc('emanet_onayla', { p_surum: H.surum, p_dogum: d, p_onaylar: { sartlar: true, aydinlatma: true, nizam: true, gizlilik: true, metin_tarihi: H.tarih } }).then(function (r) {
        if(kapandi || !kok.isConnected || !E.ben || E.ben.id!==b.id) return;
        E.ben.emanet_surum = H.surum; E.ben.emanet_tarih = new Date().toISOString(); E.ben.dogum_var = true; E.ben.genc = !!(r && r.genc);
        if (r && r.genc) E.ben.izole = true;
        muhurle(r && r.genc);
      }).catch(function (h) {
        if(kapandi || !kok.isConnected) return;
        var m = String(h && h.message || '');
        if (m.indexOf('yas_kucuk') !== -1) { kucukEkrani(); return; }
        kilit=geri.disabled=sahne.inert=false; ileri.textContent = 'Ahdimi veriyorum'; denetle(); E.sahne.sars();
        E.tost(m.indexOf('dogum_gecersiz') !== -1 ? 'Geçerli bir doğum tarihi seç.' : E.hataMetni(h), 'kotu');
      });
    }
    ileri.onclick = function () {
      if(kilit) return;
      var a = A[sira], d = dogum();
      if (izle && sira === A.length - 1 && !(E.oturum && E.ben)) { kapat(); tamam(); return; }
      if ((bir || izle) && sira === A.length - 1) { kilit=geri.disabled=sahne.inert=true; muhurle(false); return; }
      if (a.dogum && !d) return;
      if (a.dogum && yasKucukMu(d)) {
        var p = d.split('-'), yazi = (+p[2]) + ' ' + AY[+p[1] - 1] + ' ' + p[0];
        kilit = true;
        E.sor('Doğum tarihin doğru mu?', 'Seçtiğin tarih ' + yazi + '. 15 yaşını doldurmamış kişilerin hesabı kalıcı olarak silinir. Tarihi yanlış seçtiysen iptal edip düzeltebilirsin.', 'Evet, doğru', true).then(function (evet) {
          if (kapandi || !kok.isConnected) return;
          kilit = false;
          if (evet) { sira++; ciz('ileri'); }
        });
        return;
      }
      if (!a.son) { sira++; ciz('ileri'); return; }
      if (!onay.sartlar || !onay.aydinlatma || (!dogumVar && !d)) return;
      gonder(d);
    };
    // Ahit verilince küçük bir giriş filmi oynar (14 sn, dokununca geçilir): ay-yıldız ve kod, ses dalgası, mahya.
    // Mahyanın boş satırında yoldaşın adı yanar, gün ağarır ve gerçek Şûra görünür. Bütün anlar müzikle aynı saattedir.
    function muhurle(genc) {
      if (!izle) E.tanitimGoruldu(b.id);         // ayarlardan yeniden izleyen zaten görmüştür
      var ad = String(E.ben.isim || '').trim().split(/\s+/)[0] || '', kisa = ad && ad.length <= 9;
      var w = kok.clientWidth, h = kok.clientHeight, az = matchMedia('(prefers-reduced-motion: reduce)').matches, bitti = false, bas = 0, muzik = null, filmZ = [];
      kok.classList.add('bitti'); 
      sahne.innerHTML = '<div class="tn-hazir" role="status"></div>';
      var yazi = sahne.firstChild, ust = h * .38 + Math.min(w * .47, h * .3) + 26;
      if (!az) sahne.style.top = ust - 6 + 'px';
      function yaz(html) { ter.bitir(); if (kod) kod.bitir(); yazi.innerHTML = html; }
      var ter = E.terminal(yazi), OLCU = E.FILM_OLCU, kod = null;
      var devir = null;
      // Şûra filmin altında hazırlanır; tuval, terminal ve "Geç" üstteki katmana taşınır.
      function devret() {
        if (devir || kapandi || !kok.isConnected || !E.oturum || !E.ben || E.ben.id !== b.id) return false;
        devir = document.createElement('div'); devir.className = 'acilis-isik kapi tn bitti';
        document.getElementById('uyg').appendChild(devir);
        yazi.className = 'kapi-yazi dar'; yazi.style.top = ust + 'px'; devir.appendChild(yazi);
        var g = E.$('.tn-gec', kok); if (g) devir.appendChild(g);
        devir.addEventListener('click', dokun);
        E.sahne.tasi(devir);
        E.filmde = true; E.gecisBitir = function () { son(true); return true; };
        kapat();
        if (izle) { E.tumSayfalariKapat(); if (E.ekran !== 'sura') E.git('sura'); }     // film ayarların değil Şûra'nın üstünde açılır
        tamam();
        return true;
      }
      function son(hizli) {
        if (bitti || (!devir && !devret())) return;
        bitti = true; clearTimeout(enGec); filmZ.forEach(clearTimeout); E.gecisBitir = null; ter.bitir(); if (kod) kod.bitir(); E.sesKis(muzik, hizli ? 500 : 1800);
        var kb = E.$('#kabuk'), k = devir;
        if (hizli) k.classList.add('gidiyor', 'solar');
        setTimeout(function () {
          k.remove(); E.sahne.birak(); if (kb) { kb.style.transform = ''; kb.style.willChange = ''; }
          E.filmde = false; if (E.filmSonu) { var f = E.filmSonu; E.filmSonu = null; f(); }
          if (genc) E.katmanAc('<div class="yi" style="padding:22px 24px 26px"><h3 style="margin:0 0 8px">Hesabın gizli açıldı</h3><p style="margin:0 0 18px;line-height:1.55">Yaşına uygun olarak profilini yalnızca onayladığın yoldaşlar görecek.</p><button class="dolu" data-is="katman-kapat" style="width:100%;height:54px;border-radius:14px;font-size:16px;font-weight:700">Tamam</button></div>', 'yaprak kisa');
        }, hizli ? 380 : 30);
      }
      filmDur = function () {                  // film uygulamaya geçmeden pencere kapandı (çıkış, hesap değişimi)
        if (devir || bitti) return;
        bitti = true; clearTimeout(enGec); E.gecisBitir = null; filmZ.forEach(clearTimeout); ter.bitir(); if (kod) kod.bitir(); E.sesKis(muzik, 300);
      };
      E.gecisBitir = function () { son(true); return true; };   // geri tuşu filmi baştan itibaren geçer
      function dokun() { if (performance.now() - bas > 700) son(true); }
      function adYaz() {
        E.dokun('basari');
        E.sahne.yer(w / 2, h * .42, Math.min(200, w * .5)).bicim(kisa ? { yazi: ad.toLocaleUpperCase('tr') } : 'star-crescent').vur();
        yaz('<h2>Hazırsın' + (kisa ? '' : ', ' + esc(ad)) + '.</h2>' + (genc ? '<p>Hesabın, yaşına uygun olarak gizli açıldı. Profilini yalnızca onayladığın yoldaşlar görecek.</p>' : ''));
      }
      if (az) { adYaz(); bas = 0; filmZ.push(setTimeout(function () { son(true); }, genc ? 4200 : 2200)); return; }
      muzik = E.sesCal(E.ahitSesi, .85, E.ahitBas); bas = performance.now();
      // Filmin saati telefonun saatidir, hiçbir şey onu durduramaz. İlerleyen müzik yalnız ince ayar yapar;
      // müzik takılır ya da çok geç başlarsa susturulur, film sonuna kadar sürer.
      var kay = 0, sonSes = -1, sonAn = 0, ayarli = false;
      function saat() {
        var t = performance.now() - bas - kay;
        if (muzik && muzik._calan && !muzik.paused) {
          var s = (muzik.currentTime - E.ahitBas) * 1000, fark = t - s;
          if (Math.abs(fark) > 2200) { E.sesKis(muzik, 200); muzik = null; }
          else if (s > 20 && s !== sonSes) { sonSes = s; if (!ayarli || Math.abs(fark) > 250) { ayarli = true; kay += fark; t = s; } else { kay += fark * .15; t -= fark * .15; } }
        }
        return sonAn = Math.max(sonAn, t);
      }
      // Son çare: ne olursa olsun film kapanır, yoldaş bu ekranda kalmaz
      filmZ.push(0); var enGec = setTimeout(function () { if (!bitti) son(true); }, OLCU * 6 + 3500);
      kok.insertAdjacentHTML('beforeend', '<button class="tn-gec">Geç</button>');
      E.sahne.yer(w / 2, h * .38, Math.min(170, w * .42)).solgun().bicim('star-crescent');
      function sirala(l) {
        filmZ[0] = (setTimeout(function bak() {
          if (bitti || !l.length || (kapandi && !devir)) return;
          if (saat() >= l[0][0]) { var adim = l.shift()[1]; try { adim(); } catch (h) { try { console.error('ERKAM', h); } catch (e) { /* yok */ } } }     // bir adım bozulsa da film sürer
          if (l.length && !bitti) filmZ[0] = setTimeout(bak, 16);
        }, 16));
      }
      sirala([
        // Satırların başlama ve bitme anları müziğin ölçüsüne bağlıdır
        [0, function () {
          kod = E.kodYaz(E.$('.ter', yazi), filmKod(ad || 'Yoldaş'), [[300, 1500], [1620, OLCU - 60], [OLCU, OLCU * 1.45], [OLCU * 1.5, OLCU * 1.95], [OLCU * 2, OLCU * 2.32], [OLCU * 2.36, OLCU * 2.42], [OLCU * 2.5, OLCU * 2.8]], saat);
        }],
        [1550, function () { E.sahne.vur(); }],
        [OLCU, function () { E.sahne.yer(w / 2, h * .38, Math.min(w * .47, h * .3)).film({ saat: saat, ad: ad, ust: ust, imlec: function () { return E.$('.ter p:last-child i', yazi); } }).vur(); }],
        [OLCU * 3, function () { kod.bitir(); ter.sil(); var t = E.$('.ter', yazi); t.className = 'ter'; t.removeAttribute('aria-hidden'); yazi.classList.add('dar'); }],
        [OLCU * 3 + 280, function () { ter.yaz('Mahyada bir satır boş.'); }],
        [OLCU * 4, function () { ter.yaz('O satır senin.', 'altin'); }],
        [OLCU * 4.55, function () {
          if (!devir && !devret()) return;
          var kb = E.$('#kabuk'); kb.style.willChange = 'transform';
          E.sahne.safak(function (o) { kb.style.transform = 'scale(' + o.toFixed(4) + ')'; });
        }],
        [OLCU * 5 - 160, function () { ter.sil(); }],
        [OLCU * 5, function () { E.dokun('basari'); ter.yaz('kapı açık. gir' + (kisa ? ', ' + ad.toLocaleLowerCase('tr') : '') + '.'); }],
        [OLCU * 5 + 1080, function () { yazi.classList.add('sonsun'); var g = E.$('.tn-gec', devir); if (g) g.classList.add('sonsun'); }],
        [OLCU * 6 + 20, function () { son(); }]
      ]);
      kok.addEventListener('click', dokun);      // dokunan bekletilmez
    }
    function kucukEkrani() {
      kok.classList.add('bitti');
      sahne.innerHTML='<div class="tn-hazir"><h2>Biraz daha büyümelisin</h2><p></p></div>';
      var bilgi=E.$('p',sahne);
      function sil(){
        ileri.disabled=true; ileri.textContent='…';
        bilgi.textContent='Kanun gereği 15 yaşını doldurmamış kişiler sosyal ağlara üye olamaz. Hesabın siliniyor.';
        E.dosyalarimiSil().then(function(){
          if(!kapandi && kok.isConnected && E.ben && E.ben.id===b.id) return E.rpc('hesabimi_sil');
        }).then(function(r){
          if(kapandi || !kok.isConnected) return;
          if(r===false) throw Error();
          bilgi.textContent='Kanun gereği 15 yaşını doldurmamış kişiler sosyal ağlara üye olamaz. Hesabın silindi; 15 yaşına girdiğinde seni meclisimizde görmekten mutluluk duyarız.';
          ileri.disabled=false; ileri.textContent='Tamam'; ileri.onclick=()=>{ kapat(); E.cikisYap(); };
        }).catch(function(){
          if(kapandi || !kok.isConnected) return;
          bilgi.textContent='Hesabının silindiğini doğrulayamadık. Tekrar dene veya destek için yaz: '+H.eposta;
          ileri.disabled=false; ileri.textContent='Tekrar dene'; ileri.onclick=sil;
        });
      }
      kok.classList.add('kucuk'); geri.hidden=true; E.sahne.bicim('star-crescent'); sil();
    }
    function kapat() {
      kapandi = true; if (filmDur) filmDur();
      clearTimeout(tz); removeEventListener('resize', yerles);
      if (E.sahne.burada(kok)) E.sahne.birak();
      document.body.classList.remove('emn-acik');
      if (kok.parentNode) kok.parentNode.removeChild(kok);
      if (E._emanetKapat === kapat) E._emanetKapat = null;
    }
    E._emanetKapat = kapat;
    ciz(); addEventListener('resize', yerles);
  };
  // Yeni tanıtımı ve filmi görmemiş üye ilk girişinde bir kez görür. Kayıt hesapta durur, telefon değişse de tekrar etmez.
  E.tanitimGoruldu = function (id) {
    E.tercih('tanitim2_' + id, '0');            // 0: bu telefonda bitti, sunucuya yazılacak; 1: ikisinde de kayıtlı
    E.rpc('tanitim_goruldu').then(function () { E.tercih('tanitim2_' + id, '1'); }, function () { /* sonraki açılışta yeniden denenir */ });
  };
  E.tanitimBak = function () {                // Promise<boolean>: gösterilsin mi? Sunucu gecikirse bekletme, sonraki girişte sor
    var id = E.ben && E.ben.id;
    if (!id || E.tercih('tanitim2_' + id)) return Promise.resolve(false);
    return Promise.race([E.rpc('tanitim_gorulmedi'), new Promise(function (c) { setTimeout(c, 3000, null); })]).then(function (r) {
      if (r === false) E.tercih('tanitim2_' + id, '1');
      return r === true;
    }).catch(function () { return false; });
  };
  E.emanetGerekli = function () { return E.ben && (E.ben.emanet_surum || 0) < H.surum; };

  // ---------- metin okuyucu ----------
  function paragraf(t) {
    return t.split('\n').map(function (s) {
      if (!s.trim()) return '<div class="hk-ara"></div>';
      if (/^• /.test(s)) return '<div class="hk-li"><i></i><span>' + esc(s.slice(2)) + '</span></div>';
      if (/^[a-zçğıöşü]\) /.test(s)) return '<div class="hk-li harf"><em>' + esc(s.slice(0, 2)) + '</em><span>' + esc(s.slice(3)) + '</span></div>';
      return '<p>' + esc(s) + '</p>';
    }).join('');
  }
  function metinAc(ad, katman) {
    var m = H.metinler[ad];
    if (!m) return;
    var govde = '<div class="hk-kahraman"><span class="hk-ik">' + ikon(m.ikon) + '</span><h2>' + esc(m.baslik) + '</h2><p>' + esc(m.ozet) + '</p>' +
        '<div class="hk-etiket"><span>' + ikon('calendar-check') + 'Yürürlük: ' + esc(H.tarih) + '</span><span>Sürüm ' + H.surum + '</span></div></div>' +
      '<div class="hk-icindekiler">' + m.bolumler.map(function (b, i) { return '<button data-b="' + i + '">' + esc(b[0]) + '</button>'; }).join('') + '</div>' +
      m.bolumler.map(function (b, i) { return '<section class="hk-bolum" id="hk-' + ad + '-' + i + '"><h3>' + esc(b[0]) + '</h3>' + paragraf(b[1]) + '</section>'; }).join('') +
      '<div class="hk-imza">' + E.rozet() + '<span>ERKAM · ' + esc(H.sorumlu) + '<br>' + esc(H.eposta) + '</span></div>';
    function kur(el) {
      el.addEventListener('click', function (o) {
        var b = o.target.closest('[data-b]');
        if (b) { var s = E.$('#hk-' + ad + '-' + b.getAttribute('data-b'), el); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      });
    }
    if (katman) {
      var p = E.katmanAc('<div class="hk-yaprak"><div class="hk-tutamac"></div><button class="hk-kapat" data-is="katman-kapat" aria-label="Kapat">' + ikon('close') + '</button><div class="hk-kay">' + govde + '</div>' +
        '<button class="dolu hk-tamam" data-is="katman-kapat">Okudum</button></div>', 'yaprak hk-tam');
      kur(p);
    } else {
      E.sayfaAc({ ad: 'hukuk-' + ad, html: E.sayfaBasligi('<div class="ad">' + esc(m.baslik) + '</div>') + '<div class="ic hk">' + govde + '</div>', kur: kur });
    }
  }
  E.hukukMetni = metinAc;
  E.is['hukuk-metin'] = function (el) { metinAc(el.getAttribute('data-metin'), el.hasAttribute('data-katman')); };

  // ---------- Emanet ve Hukuk sayfası ----------
  E.is['emanet-ac'] = function () {
    var b = E.ben || {};
    function satir(ik, ad, alt, is, ek) {
      return '<button class="satir duz' + (ek || '') + '" data-is="' + is[0] + '"' + (is[1] ? ' data-metin="' + is[1] + '"' : '') + '><span class="ikon-kutu">' + ikon(ik) + '</span>' +
        '<span class="orta"><b>' + ad + '</b><span>' + alt + '</span></span>' + ikon('chevron-right', 'ok') + '</button>';
    }
    var tarih = b.emanet_tarih ? new Date(b.emanet_tarih).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    E.sayfaAc({
      ad: 'emanet',
      html: E.sayfaBasligi('<div class="ad">Emanet ve Hukuk</div>') + '<div class="ic emh">' +
        '<div class="emh-kahraman">' + '<div class="emh-yazi"><b>Verilerin sana emanettir</b><span>Satılmaz · reklama verilmez · istediğinde silinir</span>' +
          (tarih ? '<em>' + E.rozet() + 'Ahdin ' + esc(tarih) + ' tarihinde mühürlendi · Sürüm ' + (b.emanet_surum || 0) + '</em>' : '') + '</div></div>' +
        '<div class="grup">' + satir('book-open-variant','Tanıtımı yeniden izle','Dört sayfa ve giriş filmi',['tanitim-izle']) + '</div>' +
        '<div class="bolum">Metinler</div><div class="grup">' +
          satir('script-text-outline', 'KVKK Aydınlatma Metni', 'Veri sorumlusu, amaçlar, hukuki sebepler', ['hukuk-metin', 'aydinlatma']) +
          satir('lock-outline', 'Gizlilik Politikası', 'Kim neyi görür, nasıl korunur', ['hukuk-metin', 'gizlilik']) +
          satir('scale-balance', 'Kullanım Şartları', 'Meclisin hukuku', ['hukuk-metin', 'sartlar']) +
          satir('musafaha', 'Topluluk Nizamı', 'Edep ve kurallar', ['hukuk-metin', 'nizam']) + '</div>' +
        '<div class="bolum">Hakların</div><div class="grup">' +
          satir('download-outline', 'Verilerimi İndir', 'Tüm verilerin tek dosyada', ['verilerim-indir']) +
          satir('gavel', 'KVKK Başvurusu', 'Bilgi, düzeltme, silme, itiraz', ['kvkk-basvuru']) +
          satir('file-document-edit-outline', 'Başvurularım', 'Durum ve cevaplar', ['kvkk-basvurularim']) +
          satir('account-remove', 'Hesabımı Sil', 'Kalıcı ve geri dönüşsüz', ['hesap-sil'], ' kirmizi') + '</div>' +
        '<div class="emh-alt">Veri sorumlusu: <b>' + esc(H.sorumlu) + '</b><br>' + esc(H.eposta) + '<br>Metinlerin yürürlük tarihi: ' + esc(H.tarih) + '</div></div>'
    });
  };

  // ---------- verilerimi indir ----------
  E.is['verilerim-indir'] = function () {
    E.katmanAc('<div class="vi">' + ikon('database-lock') + '<h3>Verilerimi İndir</h3><p>Hesabın, profilin, kelamların, mesajların, yoldaşlıkların, heyben, şikâyetlerin, onay kayıtların ve KVKK başvuruların tek bir dosyada hazırlanır.</p>' +
      '<div class="vi-l"><span>' + ikon('file-download-outline') + 'JSON dosyası</span><span>' + ikon('folder-outline') + 'İndirilenler klasörü</span></div>' +
      '<div class="dgm"><button class="cerceve" data-is="katman-kapat">Vazgeç</button><button class="dolu" data-is="verilerim-hazirla">Hazırla ve İndir</button></div></div>', 'yaprak kisa');
  };
  E.is['verilerim-hazirla'] = function (el) {
    el.disabled = true; el.innerHTML = '<span class="cark kucuk"></span>';
    return E.rpc('verilerim').then(function (v) {
      var ad = 'erkam-verilerim-' + new Date().toISOString().slice(0, 10) + '.json';
      var metin = JSON.stringify(v, null, 2), ok = false;
      try { if (window.Android && Android.dosyaKaydet) ok = Android.dosyaKaydet(ad, metin, 'application/json'); } catch (e) { ok = false; }
      if (!ok && !window.Android) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([metin], { type: 'application/json' })); a.download = ad; a.click();
        ok = true;
      }
      E.katmanimiKapat(el);
      E.tost(ok ? 'Dosya İndirilenler klasörüne kaydedildi: ' + ad : 'Dosya kaydedilemedi. Tekrar dene.', ok ? 'iyi' : 'kotu');
    }, function (h) { el.disabled = false; el.textContent = 'Hazırla ve İndir'; throw h; });
  };

  // ---------- KVKK başvurusu ----------
  var TUR = [['bilgi', 'Bilgi talebi', 'information-outline'], ['duzeltme', 'Düzeltme', 'pencil-outline'], ['silme', 'Silme', 'delete-outline'],
    ['itiraz', 'İtiraz', 'hand-back-left-outline'], ['tazmin', 'Zararın giderilmesi', 'scale-balance'], ['diger', 'Diğer', 'dots-horizontal-circle-outline']];
  E.KVKK_TUR = {}; TUR.forEach(function (t) { E.KVKK_TUR[t[0]] = t[1]; });
  E.is['kvkk-basvuru'] = function () {
    var secili = 'bilgi';
    E.sayfaAc({
      ad: 'kvkk-basvuru',
      html: E.sayfaBasligi('<div class="ad">KVKK Başvurusu</div>') + '<div class="ic kb">' +
        '<div class="kb-bilgi">' + ikon('gavel') + '<span>KVKK m.11 kapsamındaki haklarını kullanmak için başvur. Başvurun <b>en geç 30 gün</b> içinde ücretsiz olarak cevaplanır; cevap bildirim olarak gelir.</span></div>' +
        '<label class="emn-et">Başvuru konusu</label><div class="kb-tur">' + TUR.map(function (t) {
          return '<button data-t="' + t[0] + '"' + (t[0] === secili ? ' class="on"' : '') + '>' + ikon(t[2]) + t[1] + '</button>'; }).join('') + '</div>' +
        '<label class="emn-et">Talebin</label><textarea class="girdi" id="kb-metin" maxlength="2000" rows="7" placeholder="Talebini açıkça yaz. Örn: Hakkımda işlenen verilerin hangi üçüncü kişilere aktarıldığını öğrenmek istiyorum."></textarea>' +
        '<div class="kb-say"><span id="kb-say">0</span>/2000</div>' +
        '<button class="dolu genis" id="kb-gonder" disabled>Başvuruyu Gönder</button>' +
        '<p class="kb-alt">Dilersen ERKAM\'a kayıtlı e-posta adresinden ' + esc(H.eposta) + ' adresine de yazabilirsin.</p></div>',
      kur: function (el) {
        var t = E.$('#kb-metin', el), g = E.$('#kb-gonder', el);
        E.$('.kb-tur', el).onclick = function (o) {
          var b = o.target.closest('[data-t]'); if (!b) return;
          secili = b.getAttribute('data-t');
          [].forEach.call(this.children, function (c) { c.classList.toggle('on', c === b); });
        };
        t.oninput = function () { E.$('#kb-say', el).textContent = t.value.length; g.disabled = t.value.trim().length < 10; };
        g.onclick = function () {
          g.disabled = true;
          E.rpc('kvkk_basvur', { p_tur: secili, p_metin: t.value }).then(function () {
            E.sayfamiKapat(el);
            E.tost('Başvurun alındı. En geç 30 gün içinde cevaplanacak.', 'iyi');
          }).catch(function (h) {
            g.disabled = false;
            E.tost(String(h && h.message).indexOf('basvuru_cok') !== -1 ? 'Cevap bekleyen 3 başvurun var. Önce onların sonuçlanmasını bekle.' : E.hataMetni(h), 'kotu');
          });
        };
      }
    });
  };
  E.is['kvkk-basvurularim'] = function () {
    E.sayfaAc({
      ad: 'kvkk-basvurularim',
      html: E.sayfaBasligi('<div class="ad">Başvurularım</div>') + '<div class="ic kb" id="kb-liste"><div class="yukleniyor"><div class="cark"></div></div></div>',
      kur: function (el) {
        E.rpc('basvurularim').then(function (l) {
          l = l || [];
          E.$('#kb-liste', el).innerHTML = l.length ? l.map(function (b) {
            return '<div class="kb-kart"><div class="kb-ust"><b>' + esc(E.KVKK_TUR[b.tur] || b.tur) + '</b><em class="' + b.durum + '">' + (b.durum === 'yeni' ? 'İnceleniyor' : 'Cevaplandı') + '</em></div>' +
              '<p>' + esc(b.metin) + '</p><small>' + esc(new Date(b.tarih).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })) + '</small>' +
              (b.cevap ? '<div class="kb-cevap">' + E.rozet() + '<div><b>ERKAM cevabı</b><span>' + esc(b.cevap) + '</span></div></div>' : '') + '</div>';
          }).join('') : '<div class="bos-not">' + ikon('file-document-edit-outline') + 'Henüz bir başvurun yok.</div>';
        }).catch(function (h) { E.$('#kb-liste', el).innerHTML = '<div class="bos-not">' + ikon('wifi-off') + esc(E.hataMetni(h)) + '</div>'; });
      }
    });
  };
})();
