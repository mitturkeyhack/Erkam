// ERKAM — uygulama içi güncelleme: GitHub'daki son sürümü denetler, indirir ve kurar
(function () {
  'use strict';
  var E = window.E, esc = E.esc, ikon = E.ikon;
  var API = 'https://api.github.com/repos/mitturkeyhack/Erkam/releases?per_page=15';
  var aktif = null;   // açık güncelleme penceresi

  function no(s) { var m = String(s || '').match(/(\d+)\.(\d+)\.(\d+)/); return m ? (+m[1]) * 1e6 + (+m[2]) * 1e3 + (+m[3]) : 0; }
  function buSurum() { try { return (window.Android && Android.surum) ? Android.surum() : ''; } catch (e) { return ''; } }
  // Play'den kurulan sürümü Play günceller; kendi güncelleyicimiz susar
  E.playSurumu = function () { try { return !!(window.Android && Android.playSurumu && Android.playSurumu()); } catch (e) { return false; } };
  function bugun() { return new Date().toISOString().slice(0, 10); }
  function mb(b) { return b ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : ''; }

  function notlar(govde) {
    return String(govde || '').split('---')[0].split('\n')
      .map(function (s) { return s.replace(/^[-*•\s]+/, '').trim(); })
      .filter(function (s) { return s && !/^Telefona indir/i.test(s); })
      .slice(0, 6);
  }

  // Bu sürümün ve öncekilerin yenilikleri. Mağazadaki daha yeni sürümünküler sunucudan gelir (surum_listesi).
  var YENILIK = [
    { s: '0.1.77', t: '', y: [
      ['shield-crown-outline', 'Oda yönetimi', 'Yönetici seç, yazmayı kapat, üyeyi sustur'],
      ['emoticon-outline', 'Mesaja ifade ve yanıt', 'Mesaja basılı tut, seç'],
      ['igne', 'Sabit mesaj', 'Önemli mesaj odanın üstünde durur'],
      ['image-outline', 'Sohbette fotoğraf ve GIF', 'Emoji ve çıkartmalarla birlikte'],
      ['temizle', 'Sohbeti sil ve temizle', 'Basılı tut, birkaçını birden seç'],
      ['pencil-outline', 'Yerinde tadil', 'Kelamını olduğu yerde düzenle'],
      ['flag-outline', 'Mesaj ve hesap şikâyeti', 'Sebebini seç, yönetime bildir'],
      ['palette-outline', 'Yenilenen görünüm', 'Akıcı geçişler, yeni profil ve Suffe rafı']] },
    { s: '0.1.50', t: '2026-12-17', y: [['', 'Misafir girişi: üye olmadan gezme']] },
    { s: '0.1.41', t: '2026-11-13', y: [['', 'Bildirimleri türüne göre seçme'], ['', 'Engelleme ve sessize alma']] },
    { s: '0.1.35', t: '2026-11-12', y: [['', 'İstişare'], ['', 'Meclis odaları'], ['', 'Nakil, iktibas ve tadil'], ['', 'Uzlete çekilme']] }
  ];
  function surumListesi(uzak) {
    var l = YENILIK.slice(), bu = buSurum();
    (uzak || []).forEach(function (x) { if (x && no(x.s) && Array.isArray(x.y)) { l = l.filter(function (y) { return y.s !== x.s; }); l.push(x); } });
    l.sort(function (a, b) { return no(b.s) - no(a.s); });
    // Kullanılan sürüm listedekilerin arasına düşüyorsa kendinden önceki son maddeleri taşır
    var i = l.findIndex(function (x) { return no(x.s) <= no(bu); });
    return l.map(function (x, n) { return Object.assign({ bu: n === i, yeni: bu && no(x.s) > no(bu) }, x); });
  }
  var PLAY = 'com.mitturkeyhack.erkam', durum = null;
  E.PLAY_ADRES = 'https://play.google.com/store/apps/details?id=' + PLAY;
  // Yeni sürüm var mı? Play sürümü sunucudaki listeye, GitHub sürümü GitHub'a bakar. On dakikada bir sorulur.
  function sor() {
    if (durum && Date.now() - durum.z < 6e5) return durum.p;
    var bu = buSurum(), p = E.rpc('surum_listesi').catch(function () { return null; }).then(function (uzak) {
      var l = surumListesi(uzak || []);
      if (!bu) return { liste: l };
      if (E.playSurumu()) return { liste: l, belirsiz: !uzak || !uzak.length, yeni: l[0] && l[0].yeni ? { s: l[0].s, y: l[0].y } : null };
      return sonGithub(bu).then(function (g) { return { liste: l, yeni: g && { s: g.tag.replace(/^v/, ''), y: (l.filter(function (x) { return no(x.s) === no(g.tag); })[0] || { y: g.notlar.map(function (n) { return ['', n]; }) }).y, g: g } }; }, function () { return { liste: l, belirsiz: true }; });
    }).then(function (d) { if (d.belirsiz) durum = null; return d; });
    durum = { z: Date.now(), p: p }; return p;
  }
  function madde(x) { return x[0] ? '<div class="srm-m"><i>' + ikon(x[0]) + '</i><div><b>' + esc(x[1]) + '</b>' + (x[2] ? '<small>' + esc(x[2]) + '</small>' : '') + '</div></div>' : '<p>' + esc(x[1]) + '</p>'; }
  function dugme(play) { return '<button class="dolu srm-g" data-is="surum-guncelle">' + ikon('download') + (play ? 'Play Store\'da güncelle' : 'Şimdi güncelle') + '</button>'; }
  // Nizam'ın üstündeki kart yalnız yeni sürüm varken görünür
  E.surumKarti = function (yer, yazi) {
    sor().then(function (d) {
      if (!yer || !yer.isConnected) return;
      if (yazi && buSurum()) yazi.textContent = d.yeni || d.belirsiz ? 'Kullandığın sürüm ' + buSurum() : 'Uygulaman güncel, sürüm ' + buSurum();
      if (!d.yeni) return;
      yer.innerHTML = '<div class="srm-k"><div class="srm-b"><h3>Yeni sürüm hazır</h3><span>' + esc(buSurum()) + ' › ' + esc(d.yeni.s) + '</span></div>' + d.yeni.y.slice(0, 3).map(madde).join('') + dugme(E.playSurumu()) + '</div>';
    });
  };
  E.is['surum-guncelle'] = function () {
    if (E.playSurumu()) { location.href = 'market://details?id=' + PLAY; return; }
    return sor().then(function (d) { if (d.yeni && d.yeni.g) goster(d.yeni.g); else return E.guncellemeDenetle(true); });
  };
  E.is['surumler-ac'] = function () {
    E.sayfaAc({ ad: 'surumler', html: E.sayfaBasligi('<div class="ad">Sürümler</div>') + '<div class="ic srm"></div><div class="srm-alt" hidden></div>', kur: function (el) {
      function ciz(d) {
        E.$('.ic', el).innerHTML = d.liste.map(function (x) {
          return '<section class="' + (x.yeni ? 'yeni' : x.bu ? 'bu' : '') + '"><h3>' + esc(x.bu ? buSurum() : x.s) + (x.t ? '<small>' + esc(new Date(x.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })) + '</small>' : '') + '</h3>' + (x.yeni ? '<em class="y">Bu telefonda yok</em>' : x.bu ? '<em>Kullandığın sürüm</em>' : '') + x.y.map(madde).join('') + '</section>';
        }).join('');
        var a = E.$('.srm-alt', el); a.hidden = !d.yeni; if (d.yeni) a.innerHTML = dugme(E.playSurumu());
      }
      ciz({ liste: surumListesi() }); sor().then(function (d) { if (el.isConnected) ciz(d); });
    } });
  };

  // GitHub'daki en yüksek numaralı sürüm; elimizdekinden yeni değilse null
  function sonGithub(simdiki) {
    return fetch(API, { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) {
      if (!r.ok) throw new Error('github ' + r.status);
      return r.json();
    }).then(function (l) {
      // "latest" etiketine güvenme: en yüksek numaralı sürümü seç (geç biten eski derlemeler karışmasın)
      var s = (Array.isArray(l) ? l : [l]).filter(function (x) { return x && !x.draft && !x.prerelease && (x.assets || []).some(function (a) { return /\.apk$/i.test(a.name); }); })
        .sort(function (a, b) { return no(b.tag_name) - no(a.tag_name); })[0] || {};
      var tag = s.tag_name || '', apk = (s.assets || []).filter(function (a) { return /\.apk$/i.test(a.name); })[0];
      if (!apk || no(tag) <= no(simdiki)) return null;
      return { tag: tag, eski: simdiki, url: apk.browser_download_url, boy: apk.size, notlar: notlar(s.body), tarih: s.published_at };
    });
  }

  // elle: Nizam'dan basıldıysa sonuç ne olursa olsun haber ver
  E.guncellemeDenetle = function (elle) {
    if (E.playSurumu()) { if (elle) E.tost('Güncellemeler Google Play üzerinden gelir.'); return Promise.resolve(); }
    var simdiki = buSurum();
    if (!simdiki) { if (elle) E.tost('Güncelleme yalnızca Android uygulamasında denetlenir.'); return Promise.resolve(); }
    return sonGithub(simdiki).then(function (g) {
      if (!g) { if (elle) E.tost('ERKAM güncel. En son sürümü kullanıyorsun.', 'iyi'); return; }
      if (!elle && E.tercih('guncelleme_ertele') === g.tag + '|' + bugun()) return;
      goster(g);
    }).catch(function () { if (elle) E.tost('Güncelleme denetlenemedi. İnternetini kontrol et.', 'kotu'); });
  };

  function goster(g) {
    if (aktif) return;
    var liste = g.notlar.length ? g.notlar : ['Hata düzeltmeleri ve iyileştirmeler'];
    var p = E.katmanAc(
      '<div class="gn-ust"><div class="gn-isik"></div>' +
        '<div class="gn-simge"><span class="gn-halka"></span>' + ikon('star-crescent') + '<i class="gn-ok">' + ikon('arrow-up-bold') + '</i></div>' +
        '<b>Yeni sürüm hazır</b>' +
        '<div class="gn-surum"><span>v' + esc(g.eski) + '</span>' + ikon('arrow-right') + '<span class="yeni">' + esc(g.tag) + '</span></div>' +
      '</div>' +
      '<div class="gn-ic"><div class="gn-baslik">' + ikon('creation') + 'Neler yeni' + (g.boy ? '<small>' + mb(g.boy) + '</small>' : '') + '</div>' +
        '<ul class="gn-not">' + liste.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
        '<div class="gn-guven">' + ikon('shield-check-outline') + '<span>Kelamların, mesajların ve girişin korunur.</span></div>' +
        '<button class="gn-dgm" data-g="indir"><span class="gn-dolu"></span><span class="gn-yazi">' + ikon('download') + 'Şimdi Güncelle</span></button>' +
        '<button class="gn-sonra" data-g="sonra">Daha sonra</button>' +
      '</div>', 'gnc');
    aktif = p;
    var dgm = E.$('.gn-dgm', p), dolu = E.$('.gn-dolu', p), yazi = E.$('.gn-yazi', p), sonra = E.$('.gn-sonra', p);
    var durum = 'bekliyor';
    function yaz(h) { yazi.innerHTML = h; }
    window.E_guncelleme = function (o) {
      if (!aktif) return;
      if (o.tur === 'ilerleme') {
        durum = 'iniyor';
        var y = o.yuzde >= 0 ? o.yuzde : 0;
        dolu.style.width = y + '%';
        yaz('<span class="gn-cark"></span>' + (o.yuzde >= 0 ? 'İndiriliyor %' + o.yuzde : 'İndiriliyor...'));
      } else if (o.tur === 'indi' || o.tur === 'kurulum') {
        durum = 'hazir';
        dolu.style.width = '100%';
        yaz(ikon('check') + 'Kurulum açılıyor');
        sonra.textContent = 'Kurulum açılmadıysa tekrar dene';
        sonra.setAttribute('data-g', 'kur');
      } else if (o.tur === 'izin') {
        durum = 'izin';
        dolu.style.width = '100%';
        yaz(ikon('shield-key-outline') + 'İzni verdim, kur');
        p.classList.add('izin');
        E.$('.gn-guven', p).innerHTML = ikon('information-outline') + '<span>Açılan ayarda <b>“Bu kaynaktan izin ver”</b> seçeneğini aç, geri dön ve düğmeye bas.</span>';
      } else if (o.tur === 'hata') {
        durum = 'bekliyor';
        dolu.style.width = '0';
        yaz(ikon('refresh') + 'Tekrar dene');
        if (o.hata !== 'iptal') E.tost('Güncelleme indirilemedi: ' + (o.hata || 'bilinmeyen hata'), 'kotu');
      }
    };
    p.addEventListener('click', function (o) {
      var b = o.target.closest('[data-g]');
      if (!b) return;
      var k = b.getAttribute('data-g');
      if (k === 'sonra') { E.tercih('guncelleme_ertele', g.tag + '|' + bugun()); E.katmanKapat(); return; }
      if (k === 'kur' || durum === 'izin' || durum === 'hazir') { try { Android.guncellemeKur(); } catch (e) { /* yok */ } return; }
      if (durum !== 'bekliyor') return;
      if (window.Android && Android.guncellemeIndir) {
        durum = 'iniyor';
        yaz('<span class="gn-cark"></span>Başlıyor...');
        Android.guncellemeIndir(g.url);
      } else {
        location.href = g.url;
      }
    });
    p.parentNode._kapaninca = function () {
      if (durum === 'iniyor') { try { Android.guncellemeIptal(); } catch (e) { /* yok */ } }
      aktif = null; window.E_guncelleme = null;
    };
  }
  E._guncellemeGoster = goster;   // önizleme için

})();
