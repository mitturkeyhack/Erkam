// ERKAM — Suffe Kütüphanesi ve ders okuma ekranı önerisi (Antigravity). E.suffeYeni açılmadıkça kullanılmaz.
(function (E) {
  'use strict';
  if (window.SUFFE_YENI) E.suffeYeni = true;

  var KAT_AD = {
    siber: 'Siber Güvenlik',
    yazilim: 'Yazılım',
    adap: 'Adap'
  };
  var KAT_SIRA = ['siber', 'yazilim', 'adap'];
  var DEPO_ANAHTAR = 'erkam_sf_okuma_v1';
  var KELIME_HIZ = 180; // dakikada ortalama okuma hızı

  // ---------- Yerel okuma durumu (kaldığı bölüm, son okuma zamanı, kelime sayısı) ----------
  function depoOku() {
    try {
      var ham = localStorage.getItem(DEPO_ANAHTAR);
      var veri = ham ? JSON.parse(ham) : {};
      return veri && typeof veri === 'object' ? veri : {};
    } catch (e) {
      return {};
    }
  }

  function depoYaz(tum) {
    try {
      var anahtarlar = Object.keys(tum);
      if (anahtarlar.length > 60) {
        anahtarlar.sort(function (a, b) {
          return ((tum[a] && tum[a].zaman) || 0) - ((tum[b] && tum[b].zaman) || 0);
        });
        while (anahtarlar.length > 50) {
          delete tum[anahtarlar.shift()];
        }
      }
      localStorage.setItem(DEPO_ANAHTAR, JSON.stringify(tum));
    } catch (e) { /* depolama kapalıysa sessiz geç */ }
  }

  function kayitGetir(id) {
    var tum = depoOku();
    return tum[String(id)] || null;
  }

  function kayitGuncelle(id, ek) {
    var tum = depoOku();
    var k = String(id);
    var mevcut = tum[k] || {};
    var yeni = {};
    Object.keys(mevcut).forEach(function (a) { yeni[a] = mevcut[a]; });
    Object.keys(ek).forEach(function (a) { yeni[a] = ek[a]; });
    tum[k] = yeni;
    depoYaz(tum);
    return yeni;
  }

  // ---------- Kelime sayısı ve süre hesabı (uydurma sayı yok) ----------
  function kelimeSay(metin) {
    var s = String(metin || '')
      .replace(/```[^\n]*/g, ' ')
      .replace(/^[#>\-\s]+/gm, ' ')
      .replace(/[`*_~]/g, ' ')
      .trim();
    if (!s) return 0;
    return s.split(/\s+/).filter(Boolean).length;
  }

  function ornekMetin(id) {
    var o = window.SUFFE_ORNEK;
    if (!o) return '';
    return typeof o[id] === 'string' ? o[id] : (typeof o[String(id)] === 'string' ? o[String(id)] : '');
  }

  function metinBasliklari(metin) {
    var liste = [];
    var satirlar = String(metin || '').replace(/\r\n/g, '\n').split('\n');
    var kodda = false;
    for (var i = 0; i < satirlar.length; i++) {
      var s = satirlar[i];
      if (/^\s*```/.test(s)) {
        kodda = !kodda;
        continue;
      }
      if (!kodda && /^##\s+/.test(s)) {
        liste.push(s.replace(/^##\s+/, '').trim());
      }
    }
    return liste;
  }

  // Dersin metni gerçekten var mı? Sözleşme: sure_dk 0 ise dersin metni henüz yok.
  function dersHazirMi(x) {
    if (!x) return false;
    if (String(x.icerik || '').trim()) return true;
    return (+x.sure_dk || 0) > 0;
  }

  function dersKelimeSayisi(x) {
    if (!x) return 0;
    if (String(x.icerik || '').trim()) return kelimeSay(x.icerik);
    var kayit = kayitGetir(x.id);
    if (kayit && kayit.kelime > 0) return kayit.kelime;
    var orn = ornekMetin(x.id);
    if (orn && (+x.sure_dk || 0) > 0) return kelimeSay(orn);
    return 0;
  }

  function dersSureDk(x) {
    if (!dersHazirMi(x)) return 0;
    var k = dersKelimeSayisi(x);
    if (k > 0) return Math.ceil(k / KELIME_HIZ);
    return Math.max(1, Math.ceil(+x.sure_dk || 0));
  }

  function kalanSureDk(x, yuzde) {
    var y = Math.max(0, Math.min(100, Math.round(+yuzde || 0)));
    if (y >= 100) return 0;
    var k = dersKelimeSayisi(x);
    if (k > 0) {
      var kalanKelime = (k * (100 - y)) / 100;
      return Math.max(1, Math.ceil(kalanKelime / KELIME_HIZ));
    }
    var top = dersSureDk(x);
    if (!top) return 0;
    return Math.max(1, Math.ceil((top * (100 - y)) / 100));
  }

  function dersBolumAdi(x) {
    var kayit = kayitGetir(x.id);
    if (kayit && kayit.bolumAd) return kayit.bolumAd;
    var metin = String(x.icerik || '').trim() || ((+x.sure_dk || 0) > 0 ? ornekMetin(x.id) : '');
    if (!metin) return '';
    var basliklar = metinBasliklari(metin);
    if (!basliklar.length) return '';
    var y = Math.max(0, Math.min(99, +x.yuzde || 0));
    var idx = Math.min(basliklar.length - 1, Math.floor((y / 100) * basliklar.length));
    return basliklar[idx];
  }

  // ---------- Satır içi özel SVG simgeler (24x24, currentColor) ----------
  function muhurSvg() {
    // 8 köşeli kehribar mühür rozeti + ortada onay işareti
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path fill="currentColor" d="M12 1.8l2.5 2.1 3.3-.2 1.1 3.1 2.9 1.6-.8 3.2 1.8 2.8-2.3 2.4.1 3.3-3.1 1-1.7 2.8-3.2-.9-2.8 1.8-2.3-2.4-3.3.1-1-3.1-2.8-1.7.9-3.2L1.8 12l2.1-2.5-.2-3.3 3.1-1.1 1.6-2.9 3.2.8z"/>' +
      '<path fill="none" stroke="#1E1302" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M8.6 12.2l2.3 2.3 4.6-4.8"/>' +
      '</svg>';
  }

  function sayfaSimgeSvg() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4z"/>' +
      '<path d="M5 17a3 3 0 0 1 3-3h11"/>' +
      '</svg>';
  }

  // ---------- Geometrik yıldız motifli SVG kitap kapağı ----------
  function iz(metin) {
    var n = 23;
    var s = String(metin || '');
    for (var i = 0; i < s.length; i++) {
      n = (Math.imul(n, 31) + s.charCodeAt(i)) >>> 0;
    }
    return n;
  }

  function yildizYolu(cx, cy, dis, ic, kose, aciBas) {
    var noktalar = [];
    var toplam = kose * 2;
    for (var i = 0; i < toplam; i++) {
      var r = i % 2 === 0 ? dis : ic;
      var a = aciBas + (Math.PI * i) / kose;
      var x = (cx + Math.cos(a) * r).toFixed(1);
      var y = (cy + Math.sin(a) * r).toFixed(1);
      noktalar.push((i === 0 ? 'M' : 'L') + x + ' ' + y);
    }
    return noktalar.join(' ') + ' Z';
  }

  function cokgenYolu(cx, cy, r, kose, aciBas) {
    var noktalar = [];
    for (var i = 0; i < kose; i++) {
      var a = aciBas + (Math.PI * 2 * i) / kose;
      var x = (cx + Math.cos(a) * r).toFixed(1);
      var y = (cy + Math.sin(a) * r).toFixed(1);
      noktalar.push((i === 0 ? 'M' : 'L') + x + ' ' + y);
    }
    return noktalar.join(' ') + ' Z';
  }

  function kapakDesenSvg(ders, cizgiHali, kucuk) {
    var tohum = iz((ders.id || 0) + ':' + (ders.baslik || '') + ':' + (ders.kategori || ''));
    var kat = ders.kategori;
    var kose = kat === 'yazilim' ? 12 : kat === 'adap' ? 10 : 8;
    var aci = ((tohum % 6) * Math.PI) / (kose * 2);
    var cx = kucuk ? 95 : 108 + (tohum % 12) - 6;
    var cy = kucuk ? 120 : 82 + ((tohum >> 3) % 8) - 4;
    var rDis = kucuk ? 54 : 44 + (tohum % 6);
    var rIc = Math.round(rDis * (kat === 'yazilim' ? 0.56 : kat === 'adap' ? 0.5 : 0.44));

    var zeminRenk = kat === 'yazilim' ? '#0f3d52' : kat === 'adap' ? '#442856' : '#0c4436';
    var cizgiRenk = cizgiHali
      ? 'currentColor'
      : kat === 'yazilim'
        ? '#9ADCF0'
        : kat === 'adap'
          ? '#E3C3F7'
          : '#8BE4C2';
    var anaOp = cizgiHali ? '0.26' : '0.32';
    var inceOp = cizgiHali ? '0.16' : '0.18';
    var dolguOp = cizgiHali ? '0' : '0.07';

    var h = '<svg class="sf-kapak-svg" viewBox="0 0 180 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';

    // Sol cilt sırtı ve dikey kat çizgisi
    if (!cizgiHali) {
      h += '<rect x="0" y="0" width="11" height="240" fill="#000" fill-opacity="0.24"/>';
      h += '<line x1="11.5" y1="0" x2="11.5" y2="240" stroke="#fff" stroke-opacity="0.16" stroke-width="1"/>';
      // Sağ kenarda ince sayfa kalınlığı hissi
      h += '<rect x="177" y="4" width="3" height="232" fill="#fff" fill-opacity="0.16"/>';
    } else {
      h += '<line x1="12" y1="0" x2="12" y2="240" stroke="currentColor" stroke-opacity="0.22" stroke-width="1" stroke-dasharray="4 4"/>';
    }

    // Geometrik yıldız ve eş merkezli çokgen örgüsü
    h += '<g stroke="' + cizgiRenk + '" stroke-width="' + (kucuk ? '1.3' : '1.15') + '" fill="none">';
    h += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (rDis + 8) + '" stroke-opacity="' + inceOp + '" stroke-dasharray="' + (kat === 'adap' ? '2 4' : 'none') + '"/>';
    h += '<path d="' + cokgenYolu(cx, cy, rDis, kose, aci) + '" stroke-opacity="' + inceOp + '"/>';
    h += '<path d="' + yildizYolu(cx, cy, rDis, rIc, kose, aci) + '" stroke-opacity="' + anaOp + '" fill="' + cizgiRenk + '" fill-opacity="' + dolguOp + '"/>';
    h += '<path d="' + yildizYolu(cx, cy, Math.round(rDis * 0.52), Math.round(rIc * 0.48), kose, aci + Math.PI / kose) + '" stroke-opacity="' + anaOp + '"/>';
    h += '<circle cx="' + cx + '" cy="' + cy + '" r="' + Math.round(rIc * 0.24) + '" stroke-opacity="' + anaOp + '"/>';

    // Kategoriye özgü yardımcı geometri çizgileri
    if (!kucuk) {
      if (kat === 'siber') {
        h += '<path d="' + cokgenYolu(cx, cy, Math.round(rDis * 0.74), 8, aci + Math.PI / 8) + '" stroke-opacity="' + inceOp + '"/>';
      } else if (kat === 'yazilim') {
        h += '<path d="' + cokgenYolu(cx, cy, Math.round(rDis * 0.78), 6, aci) + '" stroke-opacity="' + inceOp + '"/>';
      } else {
        h += '<circle cx="' + cx + '" cy="' + cy + '" r="' + Math.round(rDis * 0.74) + '" stroke-opacity="' + inceOp + '"/>';
      }
    }
    h += '</g>';

    // Başlık okunurluğu için alt kısımda sade düz zemin ve ince ayrım çizgisi
    if (!kucuk) {
      if (!cizgiHali) {
        h += '<rect x="12" y="144" width="165" height="96" fill="' + zeminRenk + '"/>';
        h += '<line x1="25" y1="148" x2="72" y2="148" stroke="' + cizgiRenk + '" stroke-opacity="0.38" stroke-width="1"/>';
      }
      // İnce iç çerçeve (klasik cilt çerçevesi)
      h += '<rect x="19" y="10" width="149" height="220" rx="5" fill="none" stroke="' + cizgiRenk + '" stroke-opacity="' + inceOp + '" stroke-width="1"/>';
    }

    h += '</svg>';
    return h;
  }

  function katSinifi(kat) {
    return kat === 'siber' ? 'sf-kat-siber' : kat === 'yazilim' ? 'sf-kat-yazilim' : kat === 'adap' ? 'sf-kat-adap' : 'sf-kat-siber';
  }

  // ---------- Kütüphane ekranı: E.suffeOneri(g) ----------
  var etkinKat = 'tumu';

  function sonYarimDers(liste) {
    var adaylar = (liste || []).filter(function (x) {
      var y = +x.yuzde || 0;
      return dersHazirMi(x) && y > 0 && y < 100;
    });
    if (!adaylar.length) return null;
    var depo = depoOku();
    adaylar.sort(function (a, b) {
      var ta = (depo[String(a.id)] && depo[String(a.id)].zaman) || 0;
      var tb = (depo[String(b.id)] && depo[String(b.id)].zaman) || 0;
      return tb - ta;
    });
    return adaylar[0];
  }

  function devamHtml(ders) {
    if (!ders) return '';
    var y = Math.max(1, Math.min(99, Math.round(+ders.yuzde || 0)));
    var kalan = kalanSureDk(ders, y);
    var bolum = dersBolumAdi(ders);
    return '<button type="button" class="sf-devam" data-sf-ders="' + E.esc(ders.id) + '">' +
      '<span class="sf-devam-kapak ' + katSinifi(ders.kategori) + '">' + kapakDesenSvg(ders, false, true) + '</span>' +
      '<span class="sf-devam-govde">' +
        '<span class="sf-devam-not">Kaldığın yerden</span>' +
        '<span class="sf-devam-baslik">' + E.esc(ders.baslik) + '</span>' +
        (bolum ? '<span class="sf-devam-bolum">' + E.esc(bolum) + '</span>' : '') +
        '<span class="sf-devam-alt">' +
          '<span class="sf-devam-iz"><i style="transform:scaleX(' + (y / 100).toFixed(3) + ')"></i></span>' +
          '<span class="sf-devam-bilgi">' + kalan + ' dk kaldı · %' + y + '</span>' +
        '</span>' +
      '</span>' +
      '<span class="sf-devam-ok">' + E.ikon('chevron-right') + '</span>' +
    '</button>';
  }

  function ciltHtml(ders) {
    var hazir = dersHazirMi(ders);
    var katAd = KAT_AD[ders.kategori] || '';
    var y = Math.max(0, Math.min(100, Math.round(+ders.yuzde || 0)));

    if (!hazir) {
      // Metni olmayan ders: çizgi halinde kapak, süresiz, yüzdesiz, dokunulmaz
      return '<div class="sf-cilt sf-cilt-hazir-degil" aria-disabled="true">' +
        '<div class="sf-kapak sf-kapak-cizgi">' +
          kapakDesenSvg(ders, true, false) +
          '<div class="sf-kapak-ust"><span class="sf-kapak-kat">' + E.esc(katAd) + '</span></div>' +
          '<div class="sf-kapak-alt"><span class="sf-kapak-ad">' + E.esc(ders.baslik) + '</span></div>' +
        '</div>' +
        '<div class="sf-cilt-meta">' +
          '<div class="sf-cilt-hazir-not">Hazırlanıyor</div>' +
        '</div>' +
      '</div>';
    }

    var bitti = y >= 100;
    var okunuyor = y > 0 && y < 100;
    var sure = dersSureDk(ders);
    var kalan = kalanSureDk(ders, y);
    var durumYazi = bitti
      ? 'Tamamlandı · ' + sure + ' dk'
      : okunuyor
        ? kalan + ' dk kaldı · %' + y
        : sure + ' dk okuma';
    var durumSinif = bitti ? ' sf-bitti' : okunuyor ? ' sf-okunuyor' : '';

    return '<button type="button" class="sf-cilt sf-cilt-ac" data-sf-ders="' + E.esc(ders.id) + '">' +
      '<span class="sf-kapak ' + katSinifi(ders.kategori) + '">' +
        kapakDesenSvg(ders, false, false) +
        '<span class="sf-kapak-ust">' +
          '<span class="sf-kapak-kat">' + E.esc(katAd) + '</span>' +
          (bitti ? '<span class="sf-muhur" aria-label="Tamamlandı">' + muhurSvg() + '</span>' : '') +
        '</span>' +
        '<span class="sf-kapak-alt"><span class="sf-kapak-ad">' + E.esc(ders.baslik) + '</span></span>' +
        (okunuyor ? '<span class="sf-kapak-iz"><i style="transform:scaleX(' + (y / 100).toFixed(3) + ')"></i></span>' : '') +
      '</span>' +
      '<span class="sf-cilt-meta">' +
        '<span class="sf-cilt-durum' + durumSinif + '">' + E.esc(durumYazi) + '</span>' +
        (ders.ozet ? '<span class="sf-cilt-ozet">' + E.esc(ders.ozet) + '</span>' : '') +
      '</span>' +
    '</button>';
  }

  function rafIcerikHtml(tumListe, seciliKat) {
    if (!tumListe) {
      return '<div class="sf-iskelet"><div class="sf-iskelet-kutu"></div><div class="sf-iskelet-kutu"></div><div class="sf-iskelet-kutu"></div><div class="sf-iskelet-kutu"></div></div>';
    }
    var suzulen = seciliKat === 'tumu'
      ? tumListe
      : tumListe.filter(function (x) { return x.kategori === seciliKat; });

    if (!suzulen.length) {
      return '<div class="sf-bos">' + sayfaSimgeSvg() + '<div>Bu rafta henüz ders yok.</div></div>';
    }

    // "Tümü" seçiliyken raflara ayırarak kütüphane hissi ver
    if (seciliKat === 'tumu') {
      var gruplar = [];
      var bilinen = {};
      KAT_SIRA.forEach(function (k) {
        var parca = suzulen.filter(function (x) { return x.kategori === k; });
        if (parca.length) {
          gruplar.push({ ad: KAT_AD[k] || k, liste: parca });
          bilinen[k] = true;
        }
      });
      var diger = suzulen.filter(function (x) { return !bilinen[x.kategori]; });
      if (diger.length) gruplar.push({ ad: 'Diğer', liste: diger });

      return gruplar.map(function (gr) {
        return '<section class="sf-raf-bolum">' +
          '<div class="sf-raf-bas"><h3 class="sf-raf-ad">' + E.esc(gr.ad) + '</h3>' +
          '<span class="sf-raf-say">' + gr.liste.length + ' cilt</span></div>' +
          '<div class="sf-izgara">' + gr.liste.map(ciltHtml).join('') + '</div>' +
          '<div class="sf-raf-tahta" aria-hidden="true"></div>' +
        '</section>';
      }).join('');
    }

    return '<section class="sf-raf-bolum">' +
      '<div class="sf-izgara">' + suzulen.map(ciltHtml).join('') + '</div>' +
      '<div class="sf-raf-tahta" aria-hidden="true"></div>' +
    '</section>';
  }

  E.suffeOneri = function (g) {
    if (!g) return;
    if (E.veri && E.veri.suffeCip && (E.veri.suffeCip === 'tumu' || KAT_AD[E.veri.suffeCip])) {
      etkinKat = E.veri.suffeCip;
    }

    g.innerHTML =
      '<div class="sf-kok">' +
        '<header class="sf-ust">' +
          '<h2 class="sf-ust-baslik">Suffe</h2>' +
          '<p class="sf-ust-alt" data-sf-ozet></p>' +
        '</header>' +
        '<div class="sf-devam-kap" data-sf-devam></div>' +
        '<nav class="sf-raflar" aria-label="Kütüphane rafları" data-sf-raflar></nav>' +
        '<div data-sf-icerik></div>' +
      '</div>';

    var kok = E.$('.sf-kok', g);
    var ozetEl = E.$('[data-sf-ozet]', kok);
    var devamEl = E.$('[data-sf-devam]', kok);
    var raflarEl = E.$('[data-sf-raflar]', kok);
    var icerikEl = E.$('[data-sf-icerik]', kok);

    function ciz() {
      if (!kok.isConnected) return;
      var liste = E.veri ? E.veri.suffe : null;

      // Üst özet satırı
      if (!liste) {
        ozetEl.textContent = 'Kütüphane hazırlanıyor';
      } else {
        var hazirSayi = 0;
        var bitenSayi = 0;
        liste.forEach(function (x) {
          if (dersHazirMi(x)) {
            hazirSayi++;
            if ((+x.yuzde || 0) >= 100) bitenSayi++;
          }
        });
        if (!liste.length) {
          ozetEl.textContent = 'Okuma kütüphanesi';
        } else if (bitenSayi > 0) {
          ozetEl.textContent = hazirSayi + ' cilt okunabilir · ' + bitenSayi + ' tamamlandı';
        } else {
          ozetEl.textContent = hazirSayi + ' cilt okunabilir';
        }
      }

      // Yalnız gerçekten başlanıp bitmemiş son ders
      devamEl.innerHTML = liste ? devamHtml(sonYarimDers(liste)) : '';

      // Raf sekmeleri
      var sekmeler = [
        ['tumu', 'Tümü'],
        ['siber', 'Siber Güvenlik'],
        ['yazilim', 'Yazılım'],
        ['adap', 'Adap']
      ];
      raflarEl.innerHTML = sekmeler.map(function (s) {
        var aktif = etkinKat === s[0];
        return '<button type="button" class="sf-raf-btn' + (aktif ? ' sf-aktif' : '') + '" data-sf-kat="' + s[0] + '" aria-pressed="' + aktif + '">' + E.esc(s[1]) + '</button>';
      }).join('');

      // Raflar ve kapaklar
      icerikEl.innerHTML = rafIcerikHtml(liste, etkinKat);
    }

    // Olay delegasyonu: mevcut ekranın E.is işleyicilerine dokunmaz
    kok.addEventListener('click', function (o) {
      var katBtn = o.target.closest('[data-sf-kat]');
      if (katBtn) {
        var yeniKat = katBtn.getAttribute('data-sf-kat');
        if (yeniKat && yeniKat !== etkinKat) {
          etkinKat = yeniKat;
          if (E.veri) E.veri.suffeCip = yeniKat;
          if (E.dokun) E.dokun('hafif');
          ciz();
        }
        return;
      }

      var dersBtn = o.target.closest('[data-sf-ders]');
      if (dersBtn) {
        var hamId = dersBtn.getAttribute('data-sf-ders');
        var sayiId = Number(hamId);
        var id = !isNaN(sayiId) && String(sayiId) === hamId ? sayiId : hamId;
        if (E.dokun) E.dokun('hafif');
        E.dersOneri(id);
      }
    });

    E._suffeCiz = ciz;
    ciz();
  };

  // ---------- Ders metni ayrıştırıcısı (## başlık, - madde, > not, ``` kod ```) ----------
  function satirIciBicim(metin) {
    // Önce bütün metni E.esc ile kaçır, sonra güvenli satır içi biçimleri sar
    var temiz = E.esc(metin);
    temiz = temiz.replace(/`([^`\n]+)`/g, '<code class="sf-satir-kod">$1</code>');
    temiz = temiz.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    return temiz;
  }

  function dersMetniCiz(metin) {
    var satirlar = String(metin || '').replace(/\r\n/g, '\n').split('\n');
    var parcalar = [];
    var bolumler = [];
    var i = 0;

    function paragrafTopla() {
      var p = [];
      while (i < satirlar.length) {
        var s = satirlar[i];
        if (!s.trim() || /^#{2,3}\s+/.test(s) || /^\s*[-*]\s+/.test(s) || /^\s*>\s?/.test(s) || /^\s*```/.test(s)) {
          break;
        }
        p.push(s.trim());
        i++;
      }
      if (p.length) {
        parcalar.push('<p class="sf-oku-p">' + satirIciBicim(p.join(' ')) + '</p>');
      }
    }

    while (i < satirlar.length) {
      var satir = satirlar[i];
      var kirp = satir.trim();
      if (!kirp) {
        i++;
        continue;
      }

      // Kod bloğu: ```dil ... ```
      if (/^```/.test(kirp)) {
        var dil = kirp.replace(/^```/, '').trim();
        i++;
        var kodSatirlari = [];
        while (i < satirlar.length && !/^\s*```/.test(satirlar[i])) {
          kodSatirlari.push(satirlar[i]);
          i++;
        }
        if (i < satirlar.length) i++; // kapanış ``` satırını atla
        var kodMetni = kodSatirlari.join('\n');
        parcalar.push(
          '<div class="sf-kod">' +
            '<div class="sf-kod-ust">' +
              '<span class="sf-kod-dil">' + E.esc(dil || 'kod') + '</span>' +
              '<button type="button" class="sf-kod-kopyala" data-sf-kopyala aria-label="Kodu kopyala">' +
                E.ikon('content-copy') + '<span>Kopyala</span>' +
              '</button>' +
            '</div>' +
            '<pre class="sf-kod-on"><code>' + E.esc(kodMetni) + '</code></pre>' +
          '</div>'
        );
        continue;
      }

      // Bölüm başlığı: ## Başlık
      if (/^##\s+/.test(kirp)) {
        var baslik = kirp.replace(/^##\s+/, '').trim();
        var sira = bolumler.length;
        bolumler.push({ sira: sira, ad: baslik });
        parcalar.push('<h2 class="sf-oku-h2" data-sf-bolum="' + sira + '">' + E.esc(baslik) + '</h2>');
        i++;
        continue;
      }

      // Alt başlık: ### Başlık
      if (/^###\s+/.test(kirp)) {
        var alt = kirp.replace(/^###\s+/, '').trim();
        parcalar.push('<h3 class="sf-oku-h3">' + E.esc(alt) + '</h3>');
        i++;
        continue;
      }

      // Madde listesi: - madde
      if (/^[-*]\s+/.test(kirp)) {
        var maddeler = [];
        while (i < satirlar.length && /^\s*[-*]\s+/.test(satirlar[i])) {
          maddeler.push('<li>' + satirIciBicim(satirlar[i].replace(/^\s*[-*]\s+/, '').trim()) + '</li>');
          i++;
        }
        parcalar.push('<ul class="sf-oku-liste">' + maddeler.join('') + '</ul>');
        continue;
      }

      // Not bloğu: > not
      if (/^>\s?/.test(kirp)) {
        var notSatirlari = [];
        while (i < satirlar.length && /^\s*>\s?/.test(satirlar[i])) {
          notSatirlari.push(satirlar[i].replace(/^\s*>\s?/, '').trim());
          i++;
        }
        parcalar.push('<blockquote class="sf-oku-not"><p>' + satirIciBicim(notSatirlari.join(' ')) + '</p></blockquote>');
        continue;
      }

      paragrafTopla();
    }

    return { html: parcalar.join(''), bolumler: bolumler };
  }

  // Panoya güvenli kopyalama (Android WebView yedekli)
  function panoyaKopyala(metin) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(metin).catch(function () {
        return yedekKopyala(metin);
      });
    }
    return Promise.resolve(yedekKopyala(metin));
  }

  function yedekKopyala(metin) {
    var alan = document.createElement('textarea');
    alan.value = metin;
    alan.setAttribute('readonly', '');
    alan.style.position = 'fixed';
    alan.style.opacity = '0';
    alan.style.left = '-9999px';
    document.body.appendChild(alan);
    alan.select();
    try {
      document.execCommand('copy');
    } catch (e) { /* desteklenmiyorsa sessiz geç */ }
    document.body.removeChild(alan);
  }

  // ---------- Ders okuma sayfası: E.dersOneri(id) ----------
  E.dersOneri = function (id) {
    var sonGonderilen = 0;
    var gonderiliyor = false;
    var yuzde = 0;
    var tamamlandi = false;
    var aktifBolum = -1;
    var bolumListesi = [];
    var hesap = E.veri;
    var kayitZamanlayici = null;
    var kapanisGonder = null;
    var azalt = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function baslikSag() {
      return '<button type="button" class="ikb sf-icindekiler-btn" data-sf-toc-btn aria-label="İçindekiler" aria-expanded="false" hidden>' +
        E.ikon('format-list-bulleted') + '</button>';
    }

    E.sayfaAc({
      ad: 'ders',
      html:
        E.sayfaBasligi('<div class="ad sf-ust-ad">Suffe</div>', baslikSag()) +
        '<div class="sf-ilerleme" data-sf-cubuk><i></i></div>' +
        '<div class="sf-icindekiler-panel" data-sf-toc-panel hidden></div>' +
        '<div class="ic sf-sayfa-ic"><div class="yukleniyor"><div class="cark"></div></div></div>',

      kur: function (el) {
        var ic = E.$('.ic', el);
        var cubukKap = E.$('[data-sf-cubuk]', el);
        var cubuk = E.$('i', cubukKap);
        var tocBtn = E.$('[data-sf-toc-btn]', el);
        var tocPanel = E.$('[data-sf-toc-panel]', el);
        var ustAd = E.$('.sf-ust-ad', el);
        var tocAcik = false;

        function cubukGuncelle(y) {
          var oran = Math.max(0, Math.min(100, y)) / 100;
          cubuk.style.transform = 'scaleX(' + oran.toFixed(4) + ')';
          cubukKap.classList.toggle('sf-tamam', tamamlandi || y >= 100);
        }

        function listeYuzdeYansit(y) {
          if (!hesap || !hesap.suffe) return;
          for (var i = 0; i < hesap.suffe.length; i++) {
            if (String(hesap.suffe[i].id) === String(id)) {
              hesap.suffe[i].yuzde = Math.max(+hesap.suffe[i].yuzde || 0, y);
            }
          }
        }

        function sunucuyaGonder(hedefYuzde, zorla) {
          if (E.misafir || typeof E.rpc !== 'function') return Promise.resolve();
          if (hedefYuzde <= sonGonderilen) return Promise.resolve();
          if (!zorla && hedefYuzde < 100 && hedefYuzde - sonGonderilen < 10) return Promise.resolve();
          if (gonderiliyor) return Promise.resolve();

          gonderiliyor = true;
          return Promise.resolve().then(function () {
            return E.rpc('ders_ilerlet', { p_id: id, p_yuzde: hedefYuzde });
          }).then(function () {
            sonGonderilen = hedefYuzde;
            listeYuzdeYansit(hedefYuzde);
          }).catch(function () {
            /* Son onaylı yüzde korunur. */
          }).finally(function () {
            gonderiliyor = false;
            if (hesap === E.veri && !tamamlandi && yuzde > sonGonderilen && yuzde - sonGonderilen >= 10) {
              sunucuyaGonder(yuzde, false);
            }
          });
        }

        function tocDurum(acik) {
          tocAcik = !!acik;
          tocPanel.hidden = !tocAcik;
          tocBtn.classList.toggle('sf-acik', tocAcik);
          tocBtn.setAttribute('aria-expanded', String(tocAcik));
          var metinBtn = E.$('[data-sf-toc-satir-btn]', ic);
          if (metinBtn) {
            metinBtn.classList.toggle('sf-acik', tocAcik);
            metinBtn.setAttribute('aria-expanded', String(tocAcik));
          }
        }

        function tocAktifIsaretle(sira) {
          if (sira === aktifBolum) return;
          aktifBolum = sira;
          var satirlar = E.$$('[data-sf-toc-git]', tocPanel);
          for (var i = 0; i < satirlar.length; i++) {
            satirlar[i].classList.toggle('sf-aktif', Number(satirlar[i].getAttribute('data-sf-toc-git')) === sira);
          }
        }

        function tocCiz(bolumler) {
          if (!bolumler.length) {
            tocBtn.hidden = true;
            tocPanel.hidden = true;
            return;
          }
          tocBtn.hidden = false;
          tocPanel.innerHTML =
            '<div class="sf-icindekiler-bas"><span>İçindekiler</span><span>' + bolumler.length + ' bölüm</span></div>' +
            '<div class="sf-icindekiler-liste">' +
              bolumler.map(function (b, idx) {
                var no = idx + 1 < 10 ? '0' + (idx + 1) : String(idx + 1);
                return '<button type="button" class="sf-icindekiler-satir" data-sf-toc-git="' + b.sira + '">' +
                  '<span class="sf-icindekiler-no">' + no + '</span>' +
                  '<span>' + E.esc(b.ad) + '</span>' +
                '</button>';
              }).join('') +
            '</div>';
        }

        function bolumeGit(sira, yumusak) {
          var hedef = E.$('[data-sf-bolum="' + sira + '"]', ic);
          if (!hedef) return;
          var konum = Math.max(0, hedef.offsetTop - 16);
          if (ic.scrollTo) {
            ic.scrollTo({ top: konum, behavior: yumusak && !azalt ? 'smooth' : 'auto' });
          } else {
            ic.scrollTop = konum;
          }
          tocAktifIsaretle(sira);
        }

        function sonAlaniHtml(bitti) {
          if (bitti) {
            return '<div class="sf-son-tamam">' +
              '<span class="sf-son-muhur" aria-hidden="true">' + muhurSvg() + '</span>' +
              '<div class="sf-son-tamam-baslik">Ders tamamlandı</div>' +
              '<p class="sf-son-tamam-alt">Bu ders kütüphanende kehribar mühürle işaretlendi.</p>' +
            '</div>';
          }
          return '<p class="sf-son-not">Okumanı bitirdiğinde dersi tamamlandı olarak işaretle.</p>' +
            '<button type="button" class="sf-tamamla-btn" data-sf-tamamla>' +
              E.ikon('check') + '<span>Dersi tamamla</span>' +
            '</button>';
        }

        function dersiYerlestir(d) {
          if (!d) {
            ic.innerHTML = '<div class="sf-bos">' + E.ikon('book-open-variant') + '<div>Ders bulunamadı.</div></div>';
            return;
          }
          if (el.inert || !el.isConnected) return;

          // Sunucu cevabında kategori eksikse listedeki kayıttan tamamla
          var listeKaydi = yedekDersBul();
          var dersKategori = d.kategori || (listeKaydi && listeKaydi.kategori) || 'siber';
          var kapakDers = { id: id, kategori: dersKategori, baslik: d.baslik || (listeKaydi && listeKaydi.baslik) || '' };

          // Sunucu içeriği boşsa ve örnek metin yüklüyse (hazır derslerde) yedek olarak kullan
          var hamIcerik = String(d.icerik || '').trim();
          if (!hamIcerik && (+d.sure_dk || 0) > 0) {
            hamIcerik = ornekMetin(id);
          }

          var kategoriAd = KAT_AD[dersKategori] || 'Suffe';
          ustAd.textContent = kategoriAd;

          if (!hamIcerik) {
            ic.innerHTML =
              '<article class="sf-okuma">' +
                '<header class="sf-oku-ust">' +
                  '<div class="sf-oku-mini-kapak sf-kapak-cizgi">' + kapakDesenSvg(kapakDers, true, true) + '</div>' +
                  '<div class="sf-oku-ust-yazi">' +
                    '<span class="sf-oku-kat">' + E.esc(kategoriAd) + '</span>' +
                    '<h1 class="sf-oku-baslik">' + E.esc(d.baslik) + '</h1>' +
                    '<div class="sf-oku-bilgi"><span>Hazırlanıyor</span></div>' +
                  '</div>' +
                '</header>' +
                '<div class="sf-bos">' + E.ikon('book-open-variant') + '<div>Bu dersin metni henüz hazırlanıyor.</div></div>' +
              '</article>';
            return;
          }

          var kelime = kelimeSay(hamIcerik);
          var sureDk = Math.max(1, Math.ceil(kelime / KELIME_HIZ));
          var ayrisan = dersMetniCiz(hamIcerik);
          bolumListesi = ayrisan.bolumler;

          sonGonderilen = Math.max(0, Math.min(100, Math.round(+d.yuzde || 0)));
          yuzde = sonGonderilen;
          tamamlandi = yuzde >= 100;
          cubukGuncelle(yuzde);

          kayitGuncelle(id, {
            kelime: kelime,
            sureDk: sureDk,
            zaman: Date.now()
          });

          tocCiz(bolumListesi);

          var baslikHtml =
            '<header class="sf-oku-ust">' +
              '<div class="sf-oku-mini-kapak ' + katSinifi(dersKategori) + '">' + kapakDesenSvg(kapakDers, false, true) + '</div>' +
              '<div class="sf-oku-ust-yazi">' +
                '<span class="sf-oku-kat">' + E.esc(kategoriAd) + '</span>' +
                '<h1 class="sf-oku-baslik">' + E.esc(d.baslik) + '</h1>' +
                '<div class="sf-oku-bilgi">' +
                  '<span>' + sureDk + ' dk okuma</span>' +
                  '<span>·</span>' +
                  '<span>' + kelime + ' kelime</span>' +
                  (tamamlandi ? '<span class="sf-oku-muhur-rozet">' + muhurSvg() + 'Tamamlandı</span>' : '') +
                '</div>' +
              '</div>' +
            '</header>';

          var icindekilerSatir = bolumListesi.length
            ? '<button type="button" class="sf-oku-icindekiler-ac" data-sf-toc-satir-btn aria-expanded="false">' +
                '<span class="sf-oku-icindekiler-sol">' + E.ikon('format-list-bulleted') + '<span>İçindekiler · ' + bolumListesi.length + ' bölüm</span></span>' +
                '<span class="sf-oku-icindekiler-ok">' + E.ikon('chevron-down') + '</span>' +
              '</button>'
            : '';

          ic.innerHTML =
            '<article class="sf-okuma">' +
              baslikHtml +
              icindekilerSatir +
              '<div class="sf-oku-govde">' + ayrisan.html + '</div>' +
              '<footer class="sf-son" data-sf-son>' + sonAlaniHtml(tamamlandi) + '</footer>' +
            '</article>';

          var baslikOgeleri = E.$$('[data-sf-bolum]', ic);
          var sonKap = E.$('[data-sf-son]', ic);
          var kare = null;
          var yerlestirmeBitti = false;

          function suAnkiBolumuBul() {
            if (!baslikOgeleri.length) return -1;
            var ust = ic.scrollTop + 96;
            var secili = 0;
            for (var i = 0; i < baslikOgeleri.length; i++) {
              if (baslikOgeleri[i].offsetTop <= ust) secili = i;
              else break;
            }
            return secili;
          }

          function yerelBolumKaydet(sira) {
            if (sira < 0 || !bolumListesi[sira]) return;
            kayitGuncelle(id, {
              bolum: sira,
              bolumAd: bolumListesi[sira].ad,
              yuzde: yuzde,
              zaman: Date.now()
            });
          }

          function kaydirmaOku() {
            kare = null;
            if (el.inert || !el.isConnected || hesap !== E.veri) return;
            var sira = suAnkiBolumuBul();
            tocAktifIsaretle(sira);

            if (!tamamlandi) {
              var toplam = ic.scrollHeight - ic.clientHeight;
              // Yalnız kaydırmak dersi tamamlamaz: en fazla %95'e kadar ilerler
              var oran = toplam <= 12 ? 0.95 : Math.max(0, Math.min(1, ic.scrollTop / toplam));
              var yeniYuzde = ic.scrollTop > 16 || toplam <= 12
                ? Math.min(95, Math.max(1, Math.round(oran * 95)))
                : 0;
              if (yeniYuzde > yuzde) {
                yuzde = yeniYuzde;
                cubukGuncelle(yuzde);
                listeYuzdeYansit(yuzde);
                sunucuyaGonder(yuzde, false);
              }
            }

            if (yerlestirmeBitti) {
              clearTimeout(kayitZamanlayici);
              kayitZamanlayici = setTimeout(function () {
                yerelBolumKaydet(sira);
              }, 220);
            }
          }

          kapanisGonder = function () {
            clearTimeout(kayitZamanlayici);
            var sira = suAnkiBolumuBul();
            if (!tamamlandi && sira >= 0) yerelBolumKaydet(sira);
            if (!tamamlandi && yuzde > sonGonderilen && yuzde < 100) {
              sunucuyaGonder(yuzde, true);
            }
          };

          ic.addEventListener('scroll', function () {
            if (!kare) kare = requestAnimationFrame(kaydirmaOku);
          }, { passive: true });

          // Yeniden açınca kaldığı bölümden devam et
          var oncekiKayit = kayitGetir(id);
          requestAnimationFrame(function () {
            if (el.inert || !el.isConnected) return;
            if (!tamamlandi && yuzde > 0) {
              if (oncekiKayit && typeof oncekiKayit.bolum === 'number' && oncekiKayit.bolum >= 0 && oncekiKayit.bolum < baslikOgeleri.length) {
                bolumeGit(oncekiKayit.bolum, false);
              } else {
                var toplam = ic.scrollHeight - ic.clientHeight;
                if (toplam > 20) ic.scrollTop = Math.round(toplam * Math.min(0.92, yuzde / 100));
              }
            }
            tocAktifIsaretle(suAnkiBolumuBul());
            yerlestirmeBitti = true;
          });

          // Ders sayfası içi tıklamalar: içindekiler, kopyala, dersi tamamla
          el.addEventListener('click', function (o) {
            if (o.target.closest('[data-sf-toc-btn]') || o.target.closest('[data-sf-toc-satir-btn]')) {
              if (E.dokun) E.dokun('hafif');
              tocDurum(!tocAcik);
              return;
            }

            var gitBtn = o.target.closest('[data-sf-toc-git]');
            if (gitBtn) {
              var sira = Number(gitBtn.getAttribute('data-sf-toc-git'));
              if (E.dokun) E.dokun('hafif');
              tocDurum(false);
              bolumeGit(sira, true);
              yerelBolumKaydet(sira);
              return;
            }

            var kopBtn = o.target.closest('[data-sf-kopyala]');
            if (kopBtn) {
              var kutu = kopBtn.closest('.sf-kod');
              var kodEl = kutu ? E.$('code', kutu) : null;
              if (!kodEl) return;
              panoyaKopyala(kodEl.textContent || '').then(function () {
                if (!kopBtn.isConnected) return;
                if (E.dokun) E.dokun('hafif');
                kopBtn.classList.add('sf-kopyalandi');
                kopBtn.innerHTML = E.ikon('check') + '<span>Kopyalandı</span>';
                clearTimeout(kopBtn._zaman);
                kopBtn._zaman = setTimeout(function () {
                  if (!kopBtn.isConnected) return;
                  kopBtn.classList.remove('sf-kopyalandi');
                  kopBtn.innerHTML = E.ikon('content-copy') + '<span>Kopyala</span>';
                }, 1800);
              });
              return;
            }

            var tamBtn = o.target.closest('[data-sf-tamamla]');
            if (tamBtn && !tamBtn.disabled && !tamamlandi) {
              tamBtn.disabled = true;
              var istek = (!E.misafir && typeof E.rpc === 'function')
                ? Promise.resolve().then(function () {
                    return E.rpc('ders_ilerlet', { p_id: id, p_yuzde: 100 });
                  }).catch(function (h) {
                    if (!E.sb) return;
                    throw h;
                  })
                : Promise.resolve();

              istek.then(function () {
                if (!el.isConnected) return;
                tamamlandi = true;
                yuzde = 100;
                sonGonderilen = 100;
                cubukGuncelle(100);
                listeYuzdeYansit(100);
                kayitGuncelle(id, { yuzde: 100, zaman: Date.now() });
                if (E.dokun) E.dokun('basari');
                sonKap.innerHTML = sonAlaniHtml(true);
                // Üst bilgi satırına da mühür rozetini ekle
                var bilgiSatir = E.$('.sf-oku-bilgi', ic);
                if (bilgiSatir && !E.$('.sf-oku-muhur-rozet', bilgiSatir)) {
                  bilgiSatir.insertAdjacentHTML('beforeend', '<span class="sf-oku-muhur-rozet">' + muhurSvg() + 'Tamamlandı</span>');
                }
              }).catch(function (h) {
                if (!tamBtn.isConnected) return;
                tamBtn.disabled = false;
                if (E.tost && E.hataMetni) E.tost(E.hataMetni(h), 'kotu');
              });
            }
          });
        }

        // Aynı sunucu çağrısını koru (ders_getir / misafir_ders)
        function yedekDersBul() {
          var liste = (E.veri && E.veri.suffe) || [];
          for (var i = 0; i < liste.length; i++) {
            if (String(liste[i].id) === String(id)) return liste[i];
          }
          return null;
        }

        function ornekYedekGoster() {
          var meta = yedekDersBul();
          var metin = ornekMetin(id);
          if (meta || metin) {
            dersiYerlestir({
              id: id,
              kategori: meta ? meta.kategori : 'siber',
              baslik: meta ? meta.baslik : 'Ders',
              sure_dk: meta ? meta.sure_dk : Math.ceil(kelimeSay(metin) / KELIME_HIZ),
              yuzde: meta ? meta.yuzde : 0,
              icerik: (meta && meta.icerik) || metin
            });
            return true;
          }
          return false;
        }

        if (typeof E.rpc === 'function') {
          Promise.resolve().then(function () {
            return E.rpc(E.misafir ? 'misafir_ders' : 'ders_getir', { p_id: id });
          }).then(dersiYerlestir).catch(function (h) {
            if (!ic.isConnected || el.inert) return;
            if (!E.sb && ornekYedekGoster()) return;
            var mesaj = E.hataMetni ? E.hataMetni(h) : 'Ders yüklenemedi.';
            ic.innerHTML = '<div class="sf-bos">' + E.ikon('wifi-off') + '<div>' + E.esc(mesaj) + '</div></div>';
          });
        } else if (!ornekYedekGoster()) {
          ic.innerHTML = '<div class="sf-bos">' + E.ikon('book-open-variant') + '<div>Ders bulunamadı.</div></div>';
        }
      },

      kapaninca: function () {
        if (kapanisGonder) kapanisGonder();
        if (E._suffeCiz) E._suffeCiz();
      }
    });
  };
})(window.E);
