// ERKAM — kabuk ekranları: Şûra, Suffe, Mesajlar, Profil, Künye, Adap, Gayemiz, Nizam, Heybe
(function () {
  'use strict';
  var E = window.E, esc = E.esc, ikon = E.ikon;

  var KATEGORI = { ilim: 'ilim', tecrube: 'tecrübe', infak: 'infak', adap: 'adap' };
  E.KATEGORI_AD = { ilim: 'İlim', tecrube: 'Tecrübe', infak: 'İnfak', adap: 'Adap' };
  E.veri = { sura: null, suffe: null, sohbetler: null, mesajCip: 'tumu', profilSekme: 'kelam' };

  // ---------- kelam kartı ----------
  E.metinHtml = function (s) {
    return esc(s).replace(/(^|[^a-z0-9_@])@([a-z0-9_]{3,20})(?![a-z0-9_])/gi, function (t, on, k) {
      return on + '<span class="etiket" data-is="yoldas" data-kunye="' + k.toLowerCase() + '">@' + k + '</span>';
    }).replace(/(^|[\s(])#([0-9A-Za-zÇĞİIÖŞÜçğıöşü_]{2,30})/g, function (t, on, m) {
      // yazının içindeki #mühür de dokunulabilir olsun
      return on + '<span class="etiket" data-is="muhur-ac" data-muhur="' + m.toLocaleLowerCase('tr') + '">#' + m + '</span>';
    });
  };
  E._kelamVeri = {};
  E.kelamKart = function (k, o) {
    o = o || {};
    var y = k.yazar || {};
    var sagUst = !o.zamanUstte && k.muhurler && k.muhurler[0] ? '#' + k.muhurler[0] : '';
    var nk = k.nakleden;
    var h = '<div class="kart kelam' + (o.cevap ? ' cevap' : '') + (nk ? ' nakilli' : '') + '" data-kelam="' + k.id + '">' +
      (nk ? '<button class="nakil-ust" data-is="yoldas" data-kunye="' + esc(nk.kunye) + '">' + ikon('repeat') +
        (E.ben && nk.id === E.ben.id ? 'Sen naklettin' : '<b>' + esc(nk.isim || 'Yoldaş') + '</b> nakletti') + '</button>' : '') +
      '<div class="bas"><button class="kim" data-is="yoldas" data-kunye="' + esc(y.kunye) + '">' + E.avatar(y) +
      '<b>' + esc(y.isim || 'Yoldaş') + '</b>' + E.rozetVar(y) + (o.acik ? '' : '<span class="kz">· ' + esc(E.kelamSure(k.olusturma)) + (k.tadil ? ' · tadil edildi' : '') + '</span>') + '</button>' +
      (!o.zamanUstte && k.muhurler && k.muhurler[0]
        ? '<button class="tur tur-muhur" data-is="muhur-ac" data-muhur="' + esc(k.muhurler[0]) + '">' + esc(sagUst) + '</button>'
        : '<span class="tur">' + esc(sagUst) + '</span>') +
      (o.acik ? '' : '<button class="bas-menu" data-is="kelam-menu" data-id="' + k.id + '" data-yazar="' + esc(y.id) + '" aria-label="Seçenekler">' + ikon('dots-vertical') + '</button>') + '</div>' +
      '<div class="metin"' + (o.acik ? '' : ' data-is="kelam-ac" data-id="' + k.id + '"') + '>' + E.metinHtml(k.icerik) + '</div>';
    h += E.medyaHtml(k);
    if (k.iktibas) h += E.iktibasHtml(k.iktibas);
    if (k.istisare && E.istisareHtml) h += E.istisareHtml(k.istisare);
    if ((o.muhurlu || o.acik) && k.muhurler && k.muhurler.length) {
      h += '<div class="muhurler">' + k.muhurler.map(function (m) {
        return '<button class="muhur" data-is="muhur-ac" data-muhur="' + esc(m) + '">' + ikon('pound') + esc(m) + '</button>';
      }).join('') + '</div>';
    }
    if (o.acik) h += '<div class="zaman tam">' + E.tamZaman(k.olusturma) + (k.tadil ? ' · <span class="tadil-n">Tadil edildi</span>' : '') +
      (k.gorulme ? ' · <b>' + E.sayiKisa(k.gorulme) + '</b> görülme' : '') + '</div>';
    h += '<div class="alt-satir">' +
      '<button data-is="tasdik" data-id="' + k.id + '" class="t' + (k.tasdikledim ? ' acik' : '') + '">' +
      ikon('star-crescent') + '<span>' + E.sayiKisa(k.tasdik_sayisi) + '</span></button>';
    if (!o.cevap) {
      h += '<button data-is="' + (o.acik ? 'cevap-odak' : 'kelam-ac') + '" data-id="' + k.id + '">' + ikon('cevap') +
        '<span>' + E.sayiKisa(k.cevap_sayisi) + '</span></button>';
      h += '<button data-is="nakil" data-id="' + k.id + '" class="n' + (k.nakledildi ? ' acik' : '') + '" aria-label="Nakil">' + ikon('repeat') +
        '<span>' + E.sayiKisa(k.nakil_sayisi) + '</span></button>';
      if (!o.acik) h += '<span class="gor" aria-label="Görülme">' + ikon('eye-outline') + '<span>' + E.sayiKisa(k.gorulme || 0) + '</span></span>';
    }
    E._kelamVeri[k.id] = k;
    return h + '</div></div>';
  };

  // Sayfalanan kelam listesi. arg: kelam_listesi parametreleri
  E.kelamListe = function (kap, arg, o) {
    o = o || {};
    var liste = [], bitti = false, mesgul = false;
    var eklenen = [], hesap = E.veri, hazir = false, tekrar = false, silinen = new Set();
    function ad(k) { return k.id + '/' + (k.nakleden ? k.nakleden.id || k.nakleden.kunye : ''); }
    function tarih(k) { return k.nakil_tarih || k.olusturma; }
    var sura=arg.kaynak==='sura', hata=false, sira=0;
    function haberler(d) {
      var bilinen=new Set(liste.map(ad)), yeni=[];
      for (var k of d) {
        if (bilinen.has(ad(k))) break;
        if (liste.length && Date.parse(tarih(k))<=Date.parse(tarih(liste[0]))) break;
        if (!E.ben || (k.nakleden||k.yazar||{}).id!==E.ben.id) yeni.push(k);
      }
      E.fener.kelam(yeni);
      return new Set(yeni.map(ad));
    }
    function sonDugme() {
      var b=E.$('[data-liste-daha]',kap);
      if (b) { if (goz) goz.unobserve(b); b.remove(); }
      if (bitti) return;
      kap.insertAdjacentHTML('beforeend','<button data-liste-daha class="daha'+(hata||!goz?'':' esik-yukle')+'">Daha eski kelamlar</button>');
      if (goz && !hata) goz.observe(kap.lastChild);
    }
    var goz=window.IntersectionObserver && new IntersectionObserver(function (l) {
      if (hesap!==E.veri) { goz.disconnect(); return; }
      if (!mesgul && !bitti && l.some(x=>x.isIntersecting && x.target.isConnected)) yukle(true);
    },{rootMargin:'420px'});
    function ekle(d) {
      var tur=++sira, i=0;
      function parcala() {
        if (hesap!==E.veri || tur!==sira) return;
        var son=Math.min(i+6,d.length);
        for (;i<son;i++) {
          var k=d[i];
          if (silinen.has(k.id) || o.haric===k.id && !k.nakleden) continue;
          kap.insertAdjacentHTML('beforeend',E.kelamKart(k,o.kart));
          var el=kap.lastElementChild;
          el._ad=ad(k); el._imza=JSON.stringify(k);
          if (E.gorulmeIzle) E.gorulmeIzle(el);
        }
        if (i<d.length) requestAnimationFrame(parcala); else sonDugme();
      }
      parcala();
    }
    function ciz() {
      sira++;
      var g = kap.closest('#govde,.ic,.sakli-akis'), eski = new Map(), konum;
      var y = g && g.scrollTop;
      var satirlar = liste.filter(function (k) { return !(o.haric && k.id === o.haric && !k.nakleden); });
      var canli = new Set(satirlar.map(ad)), kalkacak = [];
      Array.from(kap.children).forEach(function (el) {
        if (el._ad && canli.has(el._ad)) {
          eski.set(el._ad, el);
          if (!konum && y && el.offsetTop + el.offsetHeight > y) konum = { ad:el._ad, ust:el.offsetTop };
        } else kalkacak.push(el);
      });
      kalkacak.forEach(el => el.remove());
      var sirada = kap.firstChild;
      satirlar.forEach(function (k) {
        var key = ad(k), el = eski.get(key), imza = JSON.stringify(k);
        if (!el || el._imza !== imza) {
          var sar = document.createElement('div');
          sar.innerHTML = E.kelamKart(k, o.kart);
          var yeni = sar.firstElementChild;
          yeni._ad = key; yeni._imza = imza;
          if (el) { if (el === sirada) sirada = yeni; el.replaceWith(yeni); }
          el = yeni; eski.set(key, el);
        }
        if (el !== sirada) kap.insertBefore(el, sirada);
        sirada = el.nextSibling;
      });
      if (!liste.length) kap.innerHTML = o.bos === '' ? '' : '<div class="bos-not">' + ikon(o.bosIkon || 'star-crescent') + esc(o.bos || 'Henüz bir kelam nakşedilmemiş. İlk sen ol.') + '</div>';
      else sonDugme();
      if (konum) g.scrollTop = y + eski.get(konum.ad).offsetTop - konum.ust;
    }
    async function yukle(devam, kontrol, hemen) {
      if (hesap !== E.veri) return;
      if (mesgul) { if (!devam) tekrar = hemen || tekrar === 'hemen' ? 'hemen' : true; return; }
      mesgul = true; hata=false;
      if (sura && !devam) hesap.kontrol=Date.now();
      var ilk=!hazir, sayi=liste.length, bekleyen=new Set();
      if (!hazir) kap.innerHTML = '<div class="yukleniyor"><div class="cark"></div></div>';
      var son = liste.length ? tarih(liste[liste.length-1]) : null;
      var once = devam ? son : null, sonuc = devam ? liste.slice() : [], sonSayfa;
      try {
        // Görülen en eski tarihe kadar oku, tüm sayfalar gelmeden listeyi değiştirme.
        do {
          var p = { p_kaynak:arg.kaynak, p_yazar:arg.yazar || null, p_metin:arg.metin || null, p_limit:20, p_once:once };
          var d = (await (arg.rpc ? E.rpcTek(arg.rpc, {p_once:once,p_limit:20}) : E.rpcTek('kelam_listesi',p))) || [];
          if (hesap !== E.veri) return;
          if (sura && hesap.gizli) d=d.filter(k=>!hesap.gizli.has((k.yazar||{}).id) && !hesap.gizli.has((k.nakleden||{}).id));
          if (sura && !once && hazir) {
            if (!hemen) bekleyen=haberler(d);
            if (kontrol && liste.length>20) {
              var guncel=new Map(d.map(k=>[ad(k),k]));
              var sonTarih=d.length && Date.parse(tarih(d[d.length-1]));
              sonuc=liste.filter(k=>guncel.has(ad(k)) || d.length===20 && Date.parse(tarih(k))<sonTarih).map(k=>guncel.get(ad(k))||k);
              sonSayfa=d.length<20 || bitti;
              if (sonuc.length===liste.length && sonuc.every((k,i)=>k===liste[i] || JSON.stringify(k)===JSON.stringify(liste[i]))) return;
              break;
            }
          }
          var sinir = d.length && tarih(d[d.length-1]);
          if (once && sinir === once) return;
          sonuc = sonuc.concat(d);
          sonSayfa = d.length < 20 || arg.kaynak === 'heybe';
          once = sinir;
        } while (!devam && !sonSayfa && son && Date.parse(once) > Date.parse(son));
        var mevcut = new Set(sonuc.map(ad));
        sonuc = eklenen.filter(function (k) { return !mevcut.has(ad(k)); }).concat(sonuc);
        eklenen = [];
        var onceki=liste;
        liste = Array.from(new Map(sonuc.filter(function (k) { return !silinen.has(k.id) && !bekleyen.has(ad(k)); }).map(function (k) { return [ad(k),k]; })).values());
        if (sura && !devam) {
          var kalan=new Set(liste.map(k=>k.id));
          onceki.forEach(function (k) {
            if (!kalan.has(k.id) && !bekleyen.has(ad(k))) {
              E.yerel('detay/'+k.id,null); delete E._kelamVeri[k.id];
            }
          });
        }
        bitti = sonSayfa; hazir = true;
        if (hemen) E.fener.kelam([]);
        if (sura && !devam) {
          E.yerel('sura',liste.slice(0,20));
          if (!E.misafir && !hesap.onden) {
            hesap.onden=true;
            E.bosta(function () { E.onden('suffe_listesi',undefined,'suffe'); E.onden('sohbet_listesi',undefined,'sohbet'); });
          }
        }
        if ((ilk || devam) && liste.length) {
          if (ilk) kap.replaceChildren();
          else { var dugme=E.$('[data-liste-daha]',kap); if (dugme) dugme.remove(); }
          ekle(liste.slice(sayi));
        } else ciz();
        E.ilkListe(kap, arg.kaynak + (arg.yazar || ''));
        if (o.yuklendi) o.yuklendi(liste);
        if (!ilk && !devam && E.gorulmeIzle) E.gorulmeIzle(kap);
      } catch (h) {
        if (hesap !== E.veri) return;
        if (devam) { hata=true; sonDugme(); }
        else if (!hazir) kap.innerHTML = '<div class="bos-not">' + ikon('wifi-off') + esc(E.hataMetni(h)) +
          '<button class="tekrar" data-liste-tekrar>Tekrar dene</button></div>';
      } finally {
        mesgul = false;
        if (tekrar && hesap === E.veri) { var t = tekrar; tekrar = false; yukle(false, false, t === 'hemen'); }
      }
    }
    kap.onclick = function (ol) {
      if (ol.target.closest('[data-liste-daha]')) yukle(true);
      else if (ol.target.closest('[data-liste-tekrar]')) yukle(false);
    };
    var yerel=sura && E.yerel('sura');
    if (yerel && yerel.length) { liste=yerel; hazir=true; bitti=liste.length<20; ekle(liste); }
    yukle(false);
    return {
      gizle: function (reddet) {
        liste=liste.filter(k=>!reddet(k)); ciz();
        if (sura) E.yerel('sura',liste.slice(0,20));
      },
      kontrol: function () { return yukle(false,true); },
      kabul: function (d) {
        var gelen=new Set(d.map(ad));
        liste=d.concat(liste.filter(k=>!gelen.has(ad(k))));
        ciz(); E.yerel('sura',liste.slice(0,20));
      },
      yenile: function () { return yukle(false); },
      hemen: function () { return yukle(false,false,true); },
      basaEkle: function (k) {
        if (mesgul) eklenen.unshift(k);
        liste = liste.filter(function (x) { return ad(x) !== ad(k); });
        liste.unshift(k); ciz(); E.belir(kap.firstElementChild);
      },
      cikar: function (id) { silinen.add(id); liste = liste.filter(function (k) { return k.id !== id; }); ciz(); }
    };
  };

  // tasdik / heybe: ekrandaki bütün kopyaları güncelle
  function kelamDomGuncelle(id, f) {
    E.$$('[data-kelam="' + id + '"]').forEach(f);
  }
  E.is.tasdik = function (el) {
    var id = el.getAttribute('data-id');
    var once = el.classList.contains('acik'), sayi = +(E._kelamVeri[id] || {}).tasdik_sayisi || 0;
    function yansit(acik, adet, bekle) {
      kelamDomGuncelle(id, function (kart) {
        var b = E.$('.alt-satir .t', kart);
        if (!b) return;
        b.disabled = bekle;
        if (!bekle && E._kelamVeri[id]) {
          E._kelamVeri[id].tasdikledim = acik;
          E._kelamVeri[id].tasdik_sayisi = adet;
        }
        b.classList.toggle('acik', acik);
        b.setAttribute('aria-pressed', String(acik));
        E.$('span', b).textContent = E.sayiKisa(adet);
      });
    }
    yansit(!once, Math.max(0, sayi + (once ? -1 : 1)), true);
    if (!once) E.yak(el, sayi);
    else E.sondur(el);
    return E.rpc('tasdik_degistir', { p_kelam: id }).then(function (r) {
      if (!r) throw new Error('baglanti');
      yansit(r.tasdikledim, r.tasdik_sayisi, false);
    }).catch(function (h) { E.sondur(el); yansit(once, sayi, false); throw h; });
  };
  E.heybeDurum=function (id,acik) {
    kelamDomGuncelle(id,function (kart) { kart.classList.toggle('heybede',!!acik); });
  };
  E.is.heybe = function (el) {
    var id = el.getAttribute('data-id');
    var k=E._kelamVeri[id], eski=k && k.heybemde;
    if (k && k._heybeBekle) return;
    if (k) k._heybeBekle=true;
    if (k) k.heybemde=!eski;
    E.heybeDurum(id,!eski); if (!eski) E.dokun('hafif');
    return E.rpc('heybe_degistir', { p_kelam: id }).then(function (acik) {
      if (k) delete k._heybeBekle;
      if (E._kelamVeri[id]) E._kelamVeri[id].heybemde = acik;
      var ust = E.yigin.length && E.yigin[E.yigin.length - 1].veri;
      if (ust && ust.kelam && ust.kelam.id === id) ust.kelam.heybemde = acik;
      kelamDomGuncelle(id, function (kart) {
        var b = E.$('.alt-satir .heybe', kart);
        if (!b) return;
        b.className = 'heybe' + (acik ? ' acik' : '');
        b.innerHTML = ikon(acik ? 'bag-personal' : 'bag-personal-outline');
      });
      E.heybeDurum(id,acik);
      if (!acik && E.ekran === 'heybe' && !E.yigin.length && E._heybeListe) E._heybeListe.cikar(id);
    },function (h) { if (k) { delete k._heybeBekle; k.heybemde=eski; } E.heybeDurum(id,eski); throw h; });
  };
  E.is.yoldas = function (el) {
    var k = el.getAttribute('data-kunye');
    if (!k) return;
    if (E.ben && k === E.ben.kunye) { E.tumKatmanlariKapat(); E.tumSayfalariKapat(); E.git('profil'); return; }
    E.yoldasSayfa(k);
  };
  E.is['kelam-ac'] = function (el) { E.kelamSayfa(el.getAttribute('data-id'),el.matches('button') && !!el.querySelector('svg')); };
  E.is['muhur-ac'] = function (el) { E.muhurSayfa(el.getAttribute('data-muhur')); };

  // ---------- kabuk ----------
  var SEKME = [
    { ad: 'sura', etiket: 'Şûra', ikon: 'compass-outline', dolu: 'compass' },
    { ad: 'suffe', etiket: 'Suffe', ikon: 'book-open-page-variant-outline', dolu: 'book-open-page-variant' },
    { ad: 'nesret', etiket: 'Neşret', ikon: 'feather', orta: true },
    { ad: 'mesajlar', etiket: 'Mesajlar', ikon: 'message-text-outline', dolu: 'message-text' },
    { ad: 'profil', etiket: 'Profil', ikon: 'account-outline', dolu: 'account' }
  ];
  E.kabukCiz = function () {
    var k = E.$('#kabuk');
    k.innerHTML =
      '<div class="ust"><button class="ikb yesil" data-is="cekmece" aria-label="Menü">' + ikon('menu') + '</button>' +
      '<div class="marka katmanli"><span class="ust-logo">' + ikon('star-crescent') + 'ERKAM</span><span class="ust-isim" aria-hidden="true"></span></div>' +
      '<button class="ikb" data-is="ara" aria-label="Ara">' + ikon('magnify') + '</button>' +
      (E.misafir
        ? '<button class="katil-dugme" data-is="misafir-kapi" aria-label="Meclise katıl">Katıl</button></div>'
        : '<button class="ikb" data-is="bildirimler" aria-label="Bildirimler" id="zil">' + ikon('bell-outline') + '</button></div>') +
      '<div id="govde"></div><div id="yuzen-kok"></div><nav class="alt" id="alt"></nav>';
    k.hidden = false;
    E.kaydir(E.$('#govde'));
    E.altCiz();
    E.rozetCiz();
  };
  E.altCiz = function () {
    var a = E.$('#alt');
    if (!a) return;
    var yer = SEKME.findIndex(function (s) { return s.ad === E.ekran; });
    a.style.setProperty('--yer', Math.max(0, yer));
    a.classList.toggle('secili', yer >= 0);
    if (a.children.length) {
      E.$$('[data-is="sekme"]', a).forEach(function (b) {
        var s = SEKME.find(function (x) { return x.ad === b.dataset.ekran; });
        var aktif = s.ad === E.ekran;
        if (b.classList.contains('aktif') !== aktif) {
          b.classList.toggle('aktif', aktif);
          b.firstElementChild.outerHTML = ikon(aktif ? s.dolu : s.ikon);
        }
        if (s.ad === 'mesajlar') {
          var n = E.ben && E.ben.okunmamis_mesaj, rozet = E.$('.nokta', b);
          b.setAttribute('aria-label',n>0?'Mesajlar, '+n+' okunmamış':'Mesajlar');
          if (n > 0) {
            if (!rozet) { rozet = document.createElement('span'); rozet.className = 'nokta'; b.appendChild(rozet); }
            rozet.textContent='';
            if (n>(b._sayi||0)) E.belir(rozet);
          } else if (rozet) rozet.remove();
          b._sayi=n;
        }
      });
      return;
    }
    a.innerHTML = SEKME.map(function (s) {
      if (E.misafir && s.orta) return '<button class="orta kapali" data-is="misafir-kapi"><i>' + ikon(s.ikon) + '</i>' + s.etiket + '</button>';
      if (E.misafir && s.ad === 'mesajlar') return '<button data-is="misafir-kapi">' + ikon(s.ikon) + s.etiket + '</button>';
      if (E.misafir && s.ad === 'profil') return '<button data-is="misafir-kapi">' + ikon('account-plus-outline') + 'Katıl</button>';
      if (s.orta) return '<button class="orta" data-is="nesret"><i>' + ikon(s.ikon) + '</i>' + s.etiket + '</button>';
      var aktif = E.ekran === s.ad;
      return '<button data-is="sekme" data-ekran="' + s.ad + '" class="' + (aktif ? 'aktif' : '') + '">' + ikon(aktif ? s.dolu : s.ikon) +
        s.etiket + (s.ad === 'mesajlar' && E.ben && E.ben.okunmamis_mesaj > 0 ? '<span class="nokta">' + Math.min(E.ben.okunmamis_mesaj, 99) + '</span>' : '') + '</button>';
    }).join('');
    E.altCiz();
  };
  E.rozetCiz = function () {
    var z = E.$('#zil');
    if (!z || !E.ben) { E.altCiz(); return; }
    var n = (E.ben.okunmamis_bildirim || 0);
    z.innerHTML = ikon('bell-outline') + (n > 0 ? '<span class="rozet">' + (n>9?'9+':n) + '</span>' : '');
    E.altCiz();
  };
  var sekmeler = {};
  E.bellekTemizle = function (misafirBasliyor) {
    E.tumKatmanlariKapat(); E.tumSayfalariKapat(); E.cekmeceKapat(true);
    if (E.kuyruk) E.kuyruk.temizle();
    if (E.gorulmeSifirla) E.gorulmeSifirla();
    if (!misafirBasliyor) E.yerelSil();
    E.fener.temizle(); E._medya={};
    sekmeler = {};
    E.veri = { sura:null, suffe:null, sohbetler:null, mesajCip:'tumu', profilSekme:'kelam' };
    E._kelamVeri = {}; E._istisare = {};
    E._profilTazele = E._suraListe = E._heybeListe = E._suffeCiz = E._mesajCiz = E.suffeYukle = null;
    E._nesirIktibas = E._engelKisi = null;
    ['#katman','#sayfalar','#kabuk'].forEach(function (ad) { E.$(ad).replaceChildren(); });
    E.$('#kabuk').hidden = true;
    E.hareketSifirla();
  };
  function tazele() {
    if (E.ekran === 'sura' && E._suraListe) return E.yeniKelamKontrol();
    if (E.ekran === 'suffe' && E.suffeYukle) return E.suffeYukle();
    if (E.ekran === 'mesajlar') return E.sohbetleriYukle();
    if (E.ekran === 'profil') return E._profilTazele();
    if (E.ekran === 'heybe' && E._heybeListe) return E._heybeListe.yenile();
  }
  // Aşağı çekince: yeni kelamlar da beklemeden listeye girer
  E.hemenTazele = function () {
    if (E.ekran === 'sura' && E._suraListe) return E._suraListe.hemen();
    if (sekmeler[E.ekran]) return tazele();
  };
  // Bu ekranlar bir kez kurulur ve bölmesinde hazır bekler: geçişte yeniden çizilmez, kaydırma yeri de kaybolmaz
  var KALICI = ['sura', 'suffe', 'mesajlar', 'profil', 'heybe'], gecisSon = null;
  function gecisBitir() { var f = gecisSon; gecisSon = null; if (f) f(); }
  function yeri(ekran) { return SEKME.findIndex(function (s) { return s.ad === ekran; }); }
  E.git = function (ekran) {
    if (ekran === 'kunye') return E.kunyeSayfa();
    E.suruklemeIptal(); gecisBitir();
    var g = E.$('#govde'), yuzen = E.$('#yuzen-kok'), once = g.dataset.ekran;
    if (once === ekran && sekmeler[ekran]) { tazele(); return; }
    var eski = sekmeler[once], giden = once ? g : null, kayit = sekmeler[ekran], ilk = !kayit;
    if (eski) { eski.dugme.append(...yuzen.childNodes); eski.govde = g; }
    yuzen.replaceChildren();
    if (giden) { g.removeAttribute('id'); g.classList.add('sakli-akis'); g.setAttribute('aria-hidden', 'true'); }
    if (kayit) {
      g = kayit.govde; g.classList.remove('sakli-akis'); g.removeAttribute('aria-hidden');
    } else if (giden) {
      g = document.createElement('div'); giden.after(g); E.kaydir(g);
    }
    g.id = 'govde'; g.dataset.ekran = ekran;
    E.fener.guncelle(); E.ekran = ekran;
    E.altCiz();
    if (ilk) {
      if (KALICI.includes(ekran)) sekmeler[ekran] = { govde: g, dugme: document.createDocumentFragment() };
      (EKRAN[ekran] || EKRAN.sura)(g);
    } else {
      yuzen.append(kayit.dugme);
      if (ekran === 'suffe' && E.veri.suffe) E._suffeCiz();
      if (ekran === 'mesajlar') { if (E.veri.sohbetler) E._mesajCiz(); E.kilitOyna(); }
    }
    g._ust = null; E.ustGuncelle(g);
    // Tazeleme ve video seçimi geçiş bitince başlar, hareketin karelerini çalmaz
    gecisSon = E.sekmeGecis(g, giden, yeri(ekran), yeri(once), function () {
      gecisSon = null;
      if (giden && !eski) giden.remove();
      if (E.ekran !== ekran) return;
      if (!ilk) { if (ekran === 'mesajlar') E.sohbetleriYukle(true); else tazele(); }
      if (E.videoSec) E.videoSec();
      // Ağır ekranın (Suffe kapakları) resmi hazır olunca WebView onu hemen göstersin: kısa süre kare iste
      var son = performance.now() + 400; (function kare() { if (performance.now() < son) requestAnimationFrame(kare); })();
    });
  };
  E.geriTazele = function () {
    var profil = E.$('#profil-alt');
    if (E.ekran === 'profil' && profil && profil._liste && profil._seckin === (E.ben.seckin && E.ben.seckin.id)) {
      profil._liste.yenile();
      return;
    }
    E.kabukYenile(true);
  };
  E.kabukYenile = function (sessiz) {
    if (E._kunyeGorsel) E._kunyeGorsel();
    if (!E.oturum && !E.misafir) return;
    if (sekmeler[E.ekran]) return tazele();
    if (sessiz && (E.ekran === 'adap' || E.ekran === 'gayemiz')) return;
    var g = E.$('#govde'), y = g ? g.scrollTop : 0;
    E.$('#yuzen-kok').innerHTML = '';
    (EKRAN[E.ekran] || EKRAN.sura)(g, true);
    if (sessiz && g) g.scrollTop = y;
    if (g) E.ustGuncelle(g);
  };
  E.is.sekme = function (el) {
    if (E.ekran === el.dataset.ekran) {
      E.$('#govde').scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    } else E.git(el.dataset.ekran);
  };

  // ---------- çekmece ----------
  E.cekmeceCiz = function () {
    E.fener.guncelle();
    var b = E.ben || {}, bekleyen = (b.bekleyen_sikayet || 0) + (b.bekleyen_basvuru || 0);
    function it(x) {
      return '<button class="cm-it' + (E.ekran === x[0] ? ' on' : '') + '" data-is="cekmece-git" data-ekran="' + x[0] + '"><i>' + ikon(x[1]) + '</i>' + x[2] + '</button>';
    }
    E.$('#cekmece-kok').innerHTML = '<div class="perde" data-is="cekmece-kapat"></div><div class="cekmece">' +
      '<button class="cm-bas" data-is="cekmece-git" data-ekran="profil"><span class="cm-dev">' + ikon('star-crescent') + '</span>' +
      '<span class="cm-lg">' + ikon('star-crescent') + 'ERKAM</span>' + E.avatar(b, 'cm-av') +
      '<b>' + esc(b.isim || '') + '</b><span class="cm-kn">@' + esc(b.kunye || '') + '</span></button>' +
      '<div class="cm-ic"><div class="cm-gb">Meclis</div>' +
      [['profil', 'account-circle', 'Profil'], ['kunye', 'account-edit', 'Künye'], ['heybe', 'bag-personal', 'Heybe']].map(it).join('') +
      '<div class="cm-gb">Erkam</div>' +
      [['adap', 'scale-balance', 'Adap ve Usul'], ['gayemiz', 'compass-rose', 'Gayemiz'], ['nizam', 'cog', 'Nizam']].map(it).join('') +
      (b.rol === 'yonetim' ? '<div class="cm-gb">Yönetim</div><button class="cm-it cm-yon" data-is="yonetim-ac"><i>' + ikon('shield-crown-outline') + '</i>Yönetim Merkezi' +
        (bekleyen ? '<span class="cm-rozet">' + (bekleyen > 99 ? '99+' : bekleyen) + '</span>' : '') + '</button>' : '') +
      '</div><button class="cm-cik" data-is="cekmece-cikis"><i>' + ikon('logout') + '</i>Meclisten Ayrıl</button></div>';
  };
  E.is['cekmece-cikis'] = function () { E.cekmeceKapat(); return E.is.cikis(); };
  E.is.cekmece = function () { E.cekmeceAc(); };
  E.is['cekmece-kapat'] = function () { E.cekmeceKapat(); };
  E.is['cekmece-git'] = function (el) { E.cekmeceKapat(); E.git(el.getAttribute('data-ekran')); };

  // Yeni filtre veya hesap seçilirse eski çizimin kalan karelerini bırak.
  E.satirlariCiz = function (kap,liste,satir,bos) {
    var hesap=E.veri, is={}, i=0;
    kap._cizim=is; kap._odaHtml=null;
    kap.innerHTML=liste.length?'':bos;
    function parcala() {
      if (hesap!==E.veri || kap._cizim!==is) return;
      kap.insertAdjacentHTML('beforeend',liste.slice(i,i+6).map(satir).join(''));
      i+=6;
      if (i<liste.length) requestAnimationFrame(parcala);
    }
    if (liste.length) parcala();
  };
  var EKRAN = {};

  // ---------- Şûra ----------
  EKRAN.sura = function (g) {
    g.innerHTML = (E.misafir
      ? '<div class="serit misafir-serit" data-is="misafir-kapi">' + ikon('compass-outline') + '<span>Misafir olarak geziyorsun. Kelam neşretmek ve tasdiklemek için meclise katıl.</span></div>'
      : '') + '<div id="sura-liste"></div>';
    E._suraListe = E.kelamListe(E.$('#sura-liste'), { kaynak: 'sura', rpc: E.misafir ? 'misafir_sura' : null },
      { bos: E.misafir ? 'Mecliste henüz herkese açık bir kelam yok.' : 'Henüz bir kelam nakşedilmemiş. İlk sen ol.', bosIkon: 'feather' });
  };

  // Hazır derslerin ilk yerleşimini boş karede ve akışın arkasında yap.
  E.suffeHazirla = function () {
    if (sekmeler.suffe || E.ekran!=='sura' || E.misafir || !E.$('#govde')) return;
    var g=document.createElement('div');
    g.className='sakli-akis'; g.dataset.ekran='suffe'; g.setAttribute('aria-hidden','true');
    E.$('#govde').before(g);
    sekmeler.suffe={govde:g,dugme:document.createDocumentFragment()};
    E.kaydir(g); EKRAN.suffe(g);
  };
  // ---------- Suffe ----------
  EKRAN.suffe = function (g) {
    var ciz = E.kitaplik(g);
    E.veri.suffe=E.veri.suffe||E.yerel('suffe');
    if (E.veri.suffe) ciz();
    E.suffeYukle = function () {
      var hesap = E.veri;
      return E.rpcTek(E.misafir ? 'misafir_suffe' : 'suffe_listesi').then(function (d) {
        if (hesap !== E.veri) return;
        E.veri.suffe = d || []; E.yerel('suffe',E.veri.suffe);
        if (E.ekran === 'suffe') ciz();
      }).catch(function (h) {
        if (hesap === E.veri && !E.veri.suffe && E.ekran === 'suffe') E.$('#suffe-liste').innerHTML = '<div class="bos-not">' + ikon('wifi-off') + esc(E.hataMetni(h)) + '</div>';
      });
    };
    if (!g.classList.contains('sakli-akis')) E.suffeYukle();
  };
  E.is['ders-ac'] = function (el) { E.kitapSayfa(+el.getAttribute('data-id')); };

  // ---------- Mesajlar ----------
  EKRAN.mesajlar = function (g) {
    g.innerHTML = '<div class="baslik"><h2>Mesajlar</h2></div><div class="serit nk-serit">' + E.kilitHtml() + '<span>Kelamlarınız Dar-ul Erkam\'ın manevi emanetinde, mahremdir.</span></div>' +
      '<label class="ara-kutu">' + ikon('magnify') + '<input id="mesaj-ara" placeholder="Sohbet veya yoldaş ara..." autocomplete="off"></label>' +
      '<div class="cipler" id="mesaj-cip"></div><div id="mesaj-liste"><div class="yukleniyor"><div class="cark"></div></div></div><div id="mesaj-yoldas"></div>';
    E.$('#yuzen-kok').innerHTML = '<button class="yuzen" data-is="yeni-mesaj" aria-label="Yeni mesaj">' + ikon('message-plus') + '</button>';
    // Hiç yazışılmamış yoldaşlar da çıkar: dokununca boş sohbet açılır
    var araNo = 0, araBekle, araSon = { q: '', l: [] };
    function yoldasAra(q, sohbetler) {
      var no = ++araNo, hesap = E.veri, yer = E.$('#mesaj-yoldas'); clearTimeout(araBekle);
      if (!yer) return;
      function goster(l) {
        var var_ = new Set(sohbetler.map(function (s) { return s.kisi && s.kisi.id; }));
        l = l.filter(function (k) { return k && k.id !== (E.ben || {}).id && !var_.has(k.id); });
        var bos = E.$('#mesaj-liste .bos-not'); if (bos) bos.hidden = l.length > 0;
        yer.innerHTML = l.length ? '<div class="bolum">Yoldaşlar</div>' + l.map(function (k) {
          return '<div class="kart sohbet-satir" data-is="sohbet-ac" data-id="' + esc(k.id) + '">' + E.avatar(k) + '<div class="orta"><b>' + esc(k.isim || 'Yoldaş') + E.rozetVar(k) + '</b><span>@' + esc(k.kunye || '') + ', henüz yazışmadınız</span></div></div>';
        }).join('') : '';
      }
      if (!q) { araSon = { q: '', l: [] }; yer.innerHTML = ''; return; }
      goster(araSon.q && q.indexOf(araSon.q) === 0 ? araSon.l.filter(function (k) { return (k.isim + ' ' + k.kunye).toLocaleLowerCase('tr').indexOf(q) !== -1; }) : []);
      if (araSon.q === q) return;
      araBekle = setTimeout(function () {
        E.rpc('ara', { p_q: q }).then(function (r) { if (no !== araNo || hesap !== E.veri || !yer.isConnected) return; araSon = { q: q, l: (r && r.yoldaslar) || [] }; goster(araSon.l); }, function () { /* bağlantı yoksa yalnız sohbetler */ });
      }, 260);
    }
    function ciz() {
      var c = E.veri.mesajCip, q = (E.$('#mesaj-ara').value || '').toLocaleLowerCase('tr');
      var odaSay = (E.ben && E.ben.okunmamis_oda) || 0;
      var imza = JSON.stringify([c,q,odaSay,E.veri.sohbetler]), liste = E.$('#mesaj-liste');
      if (c !== 'meclis' && liste._imza === imza) return;
      liste._imza = imza;
      E.$('#mesaj-cip').innerHTML = [['tumu', 'Tümü'], ['okunmayan', 'Okunmayanlar'], ['meclis', 'Meclis Odaları']].map(function (x) {
        return '<button class="cip' + (c === x[0] ? ' aktif' : '') + '" data-is="mesaj-cip" data-cip="' + x[0] + '">' + x[1] +
          (x[0] === 'meclis' && odaSay ? '<i class="cip-say">' + Math.min(odaSay, 99) + '</i>' : '') + '</button>';
      }).join('');
      var kap = E.$('#mesaj-liste');
      E.$('#yuzen-kok').innerHTML = c === 'meclis'
        ? '<button class="yuzen" data-is="oda-kur" aria-label="Meclis odası kur">' + ikon('account-multiple-plus-outline') + '</button>'
        : '<button class="yuzen" data-is="yeni-mesaj" aria-label="Yeni mesaj">' + ikon('message-plus') + '</button>';
      if (c === 'meclis') { yoldasAra('', []); kap._cizim=null; if (E.odaListesi) E.odaListesi(kap, q); return; }
      var d = (E.veri.sohbetler || []).filter(function (s) {
        if (c === 'okunmayan' && !(s.okunmamis > 0)) return false;
        if (!q) return true;
        return ((s.kisi && (s.kisi.isim + ' ' + s.kisi.kunye)) + ' ' + s.son).toLocaleLowerCase('tr').indexOf(q) !== -1;
      });
      E.satirlariCiz(kap,d,function (s) {
        var k = s.kisi || {};
        return '<div class="kart sohbet-satir' + E.secimSinif(k.id) + '" data-is="sohbet-ac" data-id="' + esc(k.id) + '">' + E.avatar(k) +
          '<div class="orta"><b>' + esc(k.isim || 'Yoldaş') + E.rozetVar(k) + '</b><span>' + (s.benden ? 'Sen: ' : '') + (esc(s.son) || '<i>Mesaj yok</i>') + '</span></div>' +
          '<div class="sag' + (s.okunmamis > 0 ? ' yeni' : '') + '">' + esc(E.kisaZaman(s.zaman)) +
          (s.okunmamis > 0 ? '<span class="sayi">' + (s.okunmamis > 99 ? '99+' : s.okunmamis) + '</span>' : '') + '</div></div>';
      }, '<div class="bos-not">' + ikon('message-text-outline') +
        (c === 'okunmayan' ? 'Okunmamış mesajın yok.' : q ? 'Aradığın sohbet bulunamadı.' : 'Henüz bir sohbetin yok. Bir yoldaşa selam ver.') + '</div>');
      yoldasAra(c === 'tumu' && q.trim().length > 1 ? q.trim() : '', d);
      E.ilkListe(kap, "sohbetler");
    }
    E._mesajCiz = function () { ciz(); E.secimTazele(); };
    E.secimBagla(E.$('#mesaj-liste')); E.kilitKur(E.$('.nk-kilit', g));
    E.$('#mesaj-ara').oninput = ciz;
    E.veri.sohbetler=E.veri.sohbetler||E.yerel('sohbet');
    if (E.veri.sohbetler) ciz();
    E.sohbetleriYukle();
  };
  E.sohbetleriYukle = function (donus) {
    var hesap = E.veri;
    return E.rpcTek('sohbet_listesi').then(function (d) {
      if (hesap !== E.veri) return;
      var ayni = donus === true && hesap.sohbetler && JSON.stringify(hesap.sohbetler) === JSON.stringify(d || []);
      var idler=new Set((d||[]).map(s=>s.kisi && s.kisi.id));
      (hesap.sohbetler||[]).forEach(s=>{ if (s.kisi && !idler.has(s.kisi.id)) E.yerel('oda/'+s.kisi.id,null); });
      E.veri.sohbetler = d || []; E.yerel('sohbet',E.veri.sohbetler);
      if (!ayni && E.ekran === 'mesajlar' && E._mesajCiz && E.$('#mesaj-liste')) E._mesajCiz();
    }).catch(function (h) {
      if (hesap === E.veri && !E.veri.sohbetler && E.ekran === 'mesajlar' && E.$('#mesaj-liste')) {
        E.$('#mesaj-liste')._odaHtml = null; E.$('#mesaj-liste').innerHTML = '<div class="bos-not">' + ikon('wifi-off') + esc(E.hataMetni(h)) + '</div>';
      }
    });
  };
  // Okunan sohbetin sayısı ekran örtülüyken yerelde sıfırlanır: geri dönünce rozet sonradan sönmez, liste yeniden çizilmez
  E.okunduSay = function (tur, id) {
    var oda = tur === 'oda', l = (oda ? E.veri.odalar : E.veri.sohbetler) || [], s = l.find(function (x) { return (oda ? x.id : (x.kisi || {}).id) === id; });
    if (!s || !(s.okunmamis > 0)) return;
    s.okunmamis = 0;
    if (E.ben) E.ben[oda ? 'okunmamis_oda' : 'okunmamis_mesaj'] = l.reduce(function (t, x) { return t + (x.okunmamis > 0 ? +x.okunmamis : 0); }, 0);
    E.gecisSonra(function () { if (E.ekran === 'mesajlar' && E._mesajCiz) E._mesajCiz(); E.rozetCiz(); });
  };
  E.is['mesaj-cip'] = function (el) { E.veri.mesajCip = el.getAttribute('data-cip'); if (E._mesajCiz) E._mesajCiz(); };
  E.is['sohbet-ac'] = function (el) {
    var id = el.getAttribute('data-id');
    var s = (E.veri.sohbetler || []).filter(function (x) { return x.kisi && x.kisi.id === id; })[0];
    E.sohbetSayfa(s ? s.kisi : { id: id });
  };
  E.is['yeni-mesaj'] = function () { E.yoldasSec(); };

  // ---------- Profil ----------
  E.profilGovde = function (p, benim) {
    var kapak = p.kapak_yol ? ' style="background-image:url(\'' + esc(E.gorselUrl(p.kapak_yol)) + '\')"' : '';
    var h = '<div class="kapak"><div class="cerceve-kapak"><div class="ortu"' + kapak + '>' + (kapak ? '' : E.nakis(p.kunye)) + '</div></div>' + (benim ? '<button class="dgm" data-is="gorsel-degis" data-tur="kapak" aria-label="Kapak görseli">' + ikon('camera-plus') + '</button>' : '') + '</div>' +
      '<div class="profil-bas"><div class="buyuk">' + E.avatar(p) +
      (benim ? '<button class="kam" data-is="gorsel-degis" data-tur="avatar" aria-label="Profil görseli">' + ikon('camera') + '</button>' : '') + '</div>' +
      (benim ? '<button class="pr-duz" data-is="cekmece-git" data-ekran="kunye">Künyeyi düzenle</button>' : '') +
      '<h3>' + esc(p.isim) + E.rozetVar(p) + '</h3><div class="kunye">@' + esc(p.kunye) + '</div>' +
      (p.biyografi ? '<div class="bio">' + esc(p.biyografi) + '</div>' : '');
    if (!benim) {
      var d = p.iliski === 'onayli' ? ['cerceve', 'account-check', 'Yoldaşsınız'] : p.iliski === 'bekliyor' ? ['cerceve', 'account-clock', 'İstek Gönderildi'] : ['dolu', 'account-plus', 'Yoldaş Edin'];
      h += '<div class="profil-dgm"><button class="' + d[0] + '" data-is="yoldas-edin" data-id="' + esc(p.id) + '">' + ikon(d[1]) + d[2] + '</button>' +
        '<button class="cerceve" data-is="mesaj-yaz" data-id="' + esc(p.id) + '">' + ikon('message-text-outline') + 'Mesaj</button></div>';
    }
    h += '</div><div class="sayilar"><button data-is="yoldas-liste" data-id="' + esc(p.id) + '" data-yon="edindigi"><b>' + (p.takip_edilen_sayisi || 0) + '</b> Yoldaş Edindiği</button>' +
      '<i></i><button data-is="yoldas-liste" data-id="' + esc(p.id) + '" data-yon="yoldaslari"><b>' + (p.yoldas_sayisi || 0) + '</b> Yoldaşları</button></div>';
    return h;
  };
  E.profilSekmeleri = function (kap, p, benim, durum) {
    var s = durum.sekme;
    kap.innerHTML = '<div class="sekmeler">' + [['kelam', 'Kelamlar'], ['cevap', 'Cevaplar'], ['istisare', 'İstişareler']].map(function (x) {
      return '<button class="' + (s === x[0] ? 'aktif' : '') + '" data-psekme="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>' + (s === 'kelam' && p.seckin ? '<div class="seckin-kap"><div class="seckin-et">' + ikon('bookmark') + 'Seçkin kelam</div>' + E.kelamKart(p.seckin) + '</div>' : '') + '<div class="pl"></div>';
    var arg = s === 'kelam' ? { kaynak: 'yazar', yazar: p.id } : s === 'cevap' ? { kaynak: 'cevap', yazar: p.id } : { kaynak: 'ara', metin: '@' + p.kunye };
    var bos = s === 'kelam' ? (benim ? 'Henüz kelam nakşetmedin.' : 'Bu yoldaş henüz kelam nakşetmemiş.')
      : s === 'cevap' ? 'Henüz verilmiş bir cevap yok.' : 'Henüz bu künyenin anıldığı bir istişare yok.';
    kap._seckin = p.seckin && p.seckin.id;
    kap._liste = E.kelamListe(E.$('.pl', kap), arg, { bos: p.seckin && s === 'kelam' ? '' : bos, haric: p.seckin ? p.seckin.id : null, kart: s === 'cevap' ? { zamanUstte: true } : null });
    E.$('.sekmeler', kap).onclick = function (o) {
      var b = o.target.closest('[data-psekme]');
      if (!b) return;
      durum.sekme = b.getAttribute('data-psekme');
      E.profilSekmeleri(kap, p, benim, durum);
    };
  };
  EKRAN.profil = function (g) {
    var durum = { sekme: 'kelam' }, imza;
    // Sayaçlar sık değişir; künyede görünen bir şey değişmedikçe ekran yeniden kurulmaz
    function hal() { return JSON.stringify(E.ben, function (k, v) { return /^(okunmamis|bekleyen)_/.test(k) ? undefined : v; }); }
    function ciz() {
      var y = g.scrollTop; imza = hal();
      g.innerHTML = E.profilGovde(E.ben, true) + '<div id="profil-alt"></div>';
      E.profilSekmeleri(E.$('#profil-alt', g), E.ben, true, durum);
      g.scrollTop = y; if (E.ekran === 'profil') { g._ust = null; E.ustGuncelle(g); }
    }
    function bak() { return E.beniYenile().then(function () { if (g.isConnected && E.ekran === 'profil' && imza !== hal()) ciz(); }); }
    E._profilTazele = function () {
      if (imza !== hal()) ciz(); else E.$('#profil-alt', g)._liste.yenile();
      return bak();
    };
    ciz(); bak();
  };
  // ---------- Künye ----------
  // Tek sayfa: üstte gerçek kapak ve fotoğraf, altında tek grupta alanlar. Klavye açılınca kapak çekilir.
  E.kunyeSayfa = function () {
    var ust = E.yigin[E.yigin.length - 1];
    if (ust && ust.ad === 'kunye') return;
    var b = E.ben, sayfa;
    function gorsel() {
      if (!sayfa || !sayfa.isConnected) return;
      E.$$('.kn-av', sayfa).forEach(function (x) { x.innerHTML = E.avatar(E.ben); });
      var o = E.$('.ortu', sayfa), yol = E.ben.kapak_yol;
      o.style.backgroundImage = yol ? 'url("' + E.gorselUrl(yol) + '")' : '';
      o.innerHTML = yol ? '' : E.nakis(E.ben.kunye);
    }
    E.sayfaAc({
      ad: 'kunye',
      html: E.sayfaBasligi('<div class="ad">Künyeyi Nakşet</div>', '<button class="ust-kaydet" data-is="kunye-kaydet">Kaydet</button>') +
        '<div class="ic"><div class="kn-gor"><div class="kapak"><div class="cerceve-kapak"><div class="ortu"></div></div>' +
        '<button class="kn-kd" data-is="kunye-gorsel" data-tur="kapak">' + ikon('camera') + 'Kapağı değiştir</button></div>' +
        '<button class="kn-foto" data-is="kunye-gorsel" data-tur="avatar" aria-label="Profil fotoğrafını değiştir"><span class="kn-av"></span><i>' + ikon('camera') + '</i></button></div>' +
        '<div class="kn-kucuk" aria-hidden="true"><span class="kn-av"></span><div><b></b><small></small></div></div>' +
        '<div class="kn-gr"><label><span>İsim</span><input id="k-isim" maxlength="40" autocomplete="off" value="' + esc(b.isim) + '"></label>' +
        '<label><span>Kullanıcı adı</span><div><u>@</u><input id="k-kunye" maxlength="20" autocapitalize="none" autocomplete="off" spellcheck="false" value="' + esc(b.kunye) + '"></div></label>' +
        '<label><span>Biyografi<em></em></span><textarea id="k-bio" rows="1" maxlength="160">' + esc(b.biyografi || '') + '</textarea></label></div></div>',
      kur: function (el) {
        sayfa = el;
        var isim = E.$('#k-isim', el), kunye = E.$('#k-kunye', el), bio = E.$('#k-bio', el), say = E.$('.kn-gr em', el), kaydet = E.$('.ust-kaydet', el);
        function guncelle() {
          var i = isim.value.trim(), k = kunye.value.trim().replace(/^@+/, ''), n = bio.value.length;
          E.$('.kn-kucuk b', el).textContent = i || 'İsmin'; E.$('.kn-kucuk small', el).textContent = '@' + (k || 'kullaniciadi');
          say.textContent = n + ' / 160'; say.className = n >= 160 ? 'tam' : n >= 140 ? 'az' : '';
          kaydet.disabled = !i || !k;
          kaydet._ayni = i === (b.isim || '') && k === b.kunye && bio.value.trim() === (b.biyografi || '').trim();
        }
        el.addEventListener('input', guncelle); E.uzayanAlan(bio); gorsel(); guncelle(); E._kunyeGorsel = gorsel;
      },
      kapaninca: function () { sayfa = null; E._kunyeGorsel = null; }
    });
  };
  E.is['kunye-gorsel'] = function (el) {
    var tur = el.getAttribute('data-tur'), foto = tur === 'avatar';
    if (!(foto ? E.ben.avatar_yol : E.ben.kapak_yol)) return E.gorselDegis(tur, 'sec');
    E.secimAc(foto ? 'Profil fotoğrafı' : 'Kapak', [
      { id: 'sec', ikon: 'image-outline', ad: 'Fotoğraf seç' },
      { id: 'kaldir', ikon: 'delete-outline', ad: foto ? 'Fotoğrafı kaldır' : 'Kapağı kaldır', kirmizi: true }
    ], function (is) { E.gorselDegis(tur, is); });
  };
  E.is['kunye-kaydet'] = function (el) {
    if (el._ayni) { E.sayfamiKapat(el); return; }          // değişen bir şey yok
    el.disabled = true;
    return E.rpc('profil_guncelle', {
      p_isim: E.$('#k-isim').value, p_kunye: E.$('#k-kunye').value, p_biyografi: E.$('#k-bio').value
    }).then(function (b) {
      E.ben = b;
      if (E.sayfamiKapat(el)) E.git('profil');
    }, function (h) { el.disabled = false; throw h; });
  };

  // ---------- Adap ve Usul ----------
  EKRAN.adap = function (g) {
    var m = [
      ['incognito-circle', '1. Sırrın Muhafazası', 'Mecliste paylaşılan sıfırıncı gün (0-day) açıkları, özel kodlar ve yoldaş kimlikleri dışarıya aktarılamaz. Mahremiyet en büyük onurumuzdur.'],
      ['hand-heart', '2. İlmin İnfakı', 'Edinilen bilgi saklanmaz. Suffe meclisinde öğrenilen her siber güvenlik taktiği, bir diğer yoldaşa aktarılmak zorundadır.'],
      ['shield-sword', '3. Savunma Önceliği', 'Öğrenilen sızma testi ve zafiyet analiz yöntemleri, yalnızca sistemleri korumak ve açık kapatmak amacıyla kullanılır. Yıkıcı olmak yasaktır.'],
      ['handshake', '4. Yoldaşlık Hukuku', 'Şûra meclisinde hiçbir yoldaşın bilgisi hor görülmez. Üslup, bir ERKAM mensubunun kimliğidir.']
    ];
    g.innerHTML = '<div class="baslik cizgili">' + ikon('scale-balance') + '<h2>Adap ve Usul</h2></div>' +
      '<div class="anayasa">' + ikon('star-crescent') + '<h3>ERKAM anayasası</h3><p>Bu meclise adım atan her yoldaş, aşağıdaki düsturlara riayet etmekle mükelleftir.</p></div>' +
      m.map(function (x) {
        return '<div class="kart madde"><span class="ikon-kutu">' + ikon(x[0]) + '</span><div class="ic"><b>' + x[1] + '</b><span>' + esc(x[2]) + '</span></div></div>';
      }).join('') +
      '<p class="soz">"İlim, paylaşıldıkça çoğalır; ahlak, yaşatıldıkça yücelir."</p>' +
      '<p class="imza">ERKAM Meclisi olarak bu nizamın koruyucularıyız.</p>';
  };

  // ---------- Gayemiz ----------
  EKRAN.gayemiz = function (g) {
    var m = [
      ['Neden ERKAM?', 'İsmimizi, İslam tarihinin ilk gizli eğitim ve istişare merkezi olan Hz. Erkam bin Ebi\'l-Erkam\'ın evinden (Dar-ul Erkam) alıyoruz. O ev, bilginin, güvenin ve ahlakın sığınağıydı. Biz de bugün, dijital dünyanın karmaşasında mahremiyeti ve ahlaki değerleri merkeze alan bir "yoldaşlık evi" inşa ediyoruz.'],
      ['Dijital Ahlak', 'Amacımız; algoritmaların insan psikolojisini yönettiği değil, insanın teknolojiyi kendi değerleri ve ahlakı doğrultusunda şekillendirdiği bir meclis kurmaktır. ERKAM, nefret söyleminden uzak, bilgi paylaşımının esas olduğu, yoldaşlık hukukuna dayalı bir siber duruştur.'],
      ['Vizyonumuz', 'Siber güvenlikte uzmanlaşmış, teknolojiyle ahlakı harmanlayan bir yoldaş topluluğu oluşturmak. Bilginin infak edildiği, yardımlaşmanın kodlandığı ve dijital mahremiyetin bir hak olarak değil, bir kültür olarak yaşandığı bir gelecek tasarlıyoruz.']
    ];
    g.innerHTML = '<div class="gz"><h2>Gayemiz</h2>' + m.map(function (x, i) {
      return '<section><svg viewBox="3 0 354 206" aria-hidden="true">' + E.GAYE[i] + '</svg><h3>' + x[0] + '</h3><p>' + esc(x[1]) + '</p></section>';
    }).join('') + '</div>';
    // Çizim ekrana girince kendini çizer
    var goz = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { x.target.parentNode.classList.add('gor'); goz.unobserve(x.target); } }); }, { root: g, threshold: .15 });
    E.$$('.gz svg', g).forEach(function (x) { goz.observe(x); });
  };

  // ---------- Nizam ----------
  function anahtar(acik) { return '<span class="anahtar' + (acik ? ' acik' : '') + '"><i>' + ikon('star-crescent') + '</i></span>'; }
  E.$anahtar = anahtar;
  EKRAN.nizam = function (g) {
    var b = E.ben;
    var surum = '0.1';
    try { if (window.Android && Android.surum) surum = Android.surum(); } catch (e) { /* köprü yok */ }
    g.innerHTML = '<div class="baslik">' + ikon('cog') + '<h2>Nizam</h2></div><div class="srm-yer"></div>' +
      '<div class="bolum">Güvenlik ve gizlilik</div><div class="grup">' +
      '<button class="satir" data-is="ayar-biyometrik"><span class="ikon-kutu">' + ikon('fingerprint') + '</span><span class="orta"><b>Biyometrik Mühür</b><span>Girişte parmak izi / yüz tanıma ister</span></span>' + anahtar(E.tercih('biyometrik') === '1') + '</button>' +
      '<button class="satir" data-is="ayar-izole"><span class="ikon-kutu">' + ikon('incognito-circle') + '</span><span class="orta"><b>İzole Kimlik (Gizli Hesap)</b><span>Profilini sadece tasdikli yoldaşlar görür</span></span>' + anahtar(b.izole) + '</button>' +
      '<button class="satir" data-is="ayar-oda-izin"><span class="ikon-kutu">' + ikon('account-group-outline') + '</span><span class="orta"><b>Odalara Eklenme İzni</b><span>' + (b.oda_izin === false ? 'Kapalı: seni eklemek isteyen önce istek gönderir' : 'Açık: yoldaş edindiklerin seni odaya doğrudan ekler') + '</span></span>' + anahtar(b.oda_izin !== false) + '</button></div>' +
      '<div class="bolum">Sistem tercihleri</div><div class="grup">' +
      '<button class="satir" data-is="ayar-fecr"><span class="ikon-kutu">' + ikon('theme-light-dark') + '</span><span class="orta"><b>Fecr Modu (Açık Tema)</b><span>Meclis arayüzünü aydınlatır</span></span>' + anahtar(E.tercih('fecr') !== '0') + '</button>' +
      '<div class="satir renkler"><span class="ikon-kutu">' + ikon('palette-outline') + '</span><b>Meclis Rengi</b>' +
      [['zumrut','Zümrüt'],['cini','Çini'],['murdum','Mürdüm']].map(function (r) {
        return '<button data-is="ayar-renk" data-renk="' + r[0] + '" aria-pressed="' +
          (document.documentElement.dataset.renk === r[0]) + '"><i></i>' + r[1] + '</button>';
      }).join('') + '</div>' +
      (E.acilisSesi ? '<button class="satir" data-is="ayar-acilis-ses"><span class="ikon-kutu">' + ikon('volume-high') + '</span><span class="orta"><b>Açılış Sesi</b><span>Uygulama açılırken çalar</span></span>' + anahtar(E.tercih('acilis-ses') !== 'kapali') + '</button>' : '') +
      '<button class="satir" data-is="bildirim-ayar-ac" ><span class="ikon-kutu">' + ikon('bell-ring') + '</span><span class="orta"><b>Bildirim Ayarları</b><span>' + (E.tercih('bildirim') !== '0' ? 'Hangi bildirimlerin telefonuna geleceğini seç' : 'Telefon bildirimleri kapalı') + '</span></span>' + ikon('chevron-right', 'ok') + '</button></div>' +
      '<div class="bolum">Meclis huzuru</div><div class="grup">' +
      '<button class="satir" data-is="engeller-ac"><span class="ikon-kutu">' + ikon('engel') + '</span><span class="orta"><b>Engellenenler ve Sessize Alınanlar</b><span>Kimi görmek istemediğini sen seçersin</span></span>' + ikon('chevron-right', 'ok') + '</button></div>' +
      '<div class="bolum">Emanet ve hukuk</div><div class="grup">' +
      '<button class="satir" data-is="emanet-ac"><span class="ikon-kutu">' + ikon('shield-check-outline') + '</span><span class="orta"><b>Emanet ve Hukuk</b><span>KVKK, gizlilik, şartlar, verilerimi indir</span></span>' + ikon('chevron-right', 'ok') + '</button></div>' +
      '<div class="bolum">Hesap yönetimi</div><div class="grup">' +
      '<button class="satir" data-is="cekmece-git" data-ekran="kunye"><span class="ikon-kutu">' + ikon('at') + '</span><span class="orta"><b>Künye (Kullanıcı Adı) Değiştir</b></span>' + ikon('chevron-right', 'ok') + '</button>' +
      '<button class="satir" data-is="eposta-degistir"><span class="ikon-kutu">' + ikon('email-edit-outline') + '</span><span class="orta"><b>E-posta Adresi</b><span>' + esc((E.oturum && E.oturum.user && E.oturum.user.email) || '') + '</span></span>' + ikon('chevron-right', 'ok') + '</button>' +
      '<button class="satir" data-is="sifre-guncelle"><span class="ikon-kutu">' + ikon('key-chain') + '</span><span class="orta"><b>Şifre Güncelle</b></span>' + ikon('chevron-right', 'ok') + '</button>' +
      '<button class="satir" data-is="cihazlar-ac"><span class="ikon-kutu">' + ikon('devices') + '</span><span class="orta"><b>Oturum Açık Cihazlar</b><span>Hangi telefonlarda giriş yapılı</span></span>' + ikon('chevron-right', 'ok') + '</button>' +
      '<button class="satir" data-is="cikis" aria-expanded="false"><span class="ikon-kutu">' + ikon('logout-variant') + '</span><span class="orta"><b>Meclisten Ayrıl</b></span></button>' +
      '<div class="cks" inert><div><p>Bu telefondaki oturumun kapanacak. Emin misin?</p><div class="cks-d"><button class="cerceve" data-is="cikis">Kal</button><button class="dolu" data-is="cikis-evet">Çıkış yap</button></div></div></div></div>' +
      '<div class="grup"><button class="satir" data-is="uzlet-ac"><span class="ikon-kutu">' + ikon('uzlet') + '</span><span class="orta"><b>Uzlete Çekil</b><span>Hesabını silmeden bir süre gizle</span></span>' + ikon('chevron-right', 'ok') + '</button></div>' +
      '<div class="grup"><button class="satir kirmizi" data-is="hesap-sil"><span class="ikon-kutu">' + ikon('account-remove') + '</span><span class="orta"><b>Hesabımı Kalıcı Olarak Sil</b></span></button></div>' +
      '<div class="grup"><button class="satir" data-is="surumler-ac"><span class="ikon-kutu">' + ikon('history') + '</span><span class="orta"><b>Sürümler ve Yenilikler</b><span class="srm-d">Kullandığın sürüm ' + esc(surum) + '</span></span>' + ikon('chevron-right', 'ok') + '</button></div>' +
      '<div class="surum">ERKAM v' + esc(surum) + '</div>';
    E.surumKarti(E.$('.srm-yer', g), E.$('.srm-d', g));
  };
  E.is['ayar-acilis-ses'] = function (el) {
    var acik = E.tercih('acilis-ses') === 'kapali';
    E.tercih('acilis-ses', acik ? '1' : 'kapali');
    E.$('.anahtar', el).classList.toggle('acik', acik);
  };
  E.is['ayar-renk'] = function (el) {
    var renk = el.dataset.renk;
    E.temaGec(el, function () {
      E.tercih('renk', renk);
      E.temaUygula();
      E.$$('.renkler button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.renk === renk)); });
    });
  };
  E.is['ayar-fecr'] = function (el) {
    E.temaGec(el, function () {
      E.tercih('fecr', E.tercih('fecr') !== '0' ? '0' : '1');
      E.temaUygula();
      if (el) E.$('.anahtar', el).classList.toggle('acik', E.tercih('fecr') !== '0');
    });
  };
  E.is['ayar-bildirim'] = function () {
    var ac = E.tercih('bildirim') === '0';
    E.tercih('bildirim', ac ? '1' : '0'); E.fener.guncelle();
    if (ac) { E.bildirimKur(); }
    else {
      if (E._fcm) E.rpc('cihaz_sil', { p_token: E._fcm }).catch(function () {});
      E._fcm = null;
      try { if (window.Android && Android.bildirimDurdur) Android.bildirimDurdur(); } catch (e) { /* yok */ }
    }
    E.kabukYenile(true);
  };
  E.is['ayar-izole'] = function () {
    var yeni = !E.ben.izole;
    return E.rpc('izole_ayarla', { p_acik: yeni }).then(function (r) {
      E.ben.izole = !!r;
      E.kabukYenile(true);
    });
  };
  E.is['ayar-oda-izin'] = function () {
    var yeni = E.ben.oda_izin === false; E.ben.oda_izin = yeni; E.kabukYenile(true);
    return E.rpc('oda_izin_kaydet', { p_acik: yeni }).catch(function (h) { E.ben.oda_izin = !yeni; E.kabukYenile(true); throw h; });
  };
  E.is['ayar-biyometrik'] = function () {
    if (E.tercih('biyometrik') === '1') { E.tercih('biyometrik', '0'); E.kabukYenile(true); return; }
    var durum = 'yok';
    try { if (window.Android && Android.biyometrikDurum) durum = Android.biyometrikDurum(); } catch (e) { /* köprü yok */ }
    if (durum === 'yok') { E.tost('Cihazında biyometrik mühür (parmak izi/yüz) donanımı bulunmuyor.', 'kotu'); return; }
    if (durum === 'kayitsiz') { E.tost('Telefonuna önce bir parmak izi kaydetmelisin.', 'kotu'); return; }
    E.biyometrikSor(function (tamam) {
      if (!tamam) return;
      E.tercih('biyometrik', '1');
      if (E.ekran === 'nizam') E.kabukYenile(true);
    });
  };
  E.is['sifre-guncelle'] = function () {
    var p = E.katmanAc('<h3>Şifre Güncelle</h3><p>Yeni şifren en az 8 karakter olmalı.</p>' +
      '<input class="girdi" type="password" id="s1" placeholder="Yeni şifre" autocomplete="new-password">' +
      '<input class="girdi" type="password" id="s2" placeholder="Yeni şifre (tekrar)" autocomplete="new-password">' +
      '<div class="dgm"><button class="cerceve" data-is="katman-kapat">İptal</button><button class="dolu" data-is="sifre-kaydet">Güncelle</button></div>', 'pencere');
    setTimeout(function () { var g = E.$('#s1', p); if (g) g.focus(); }, 80);
  };
  E.is['sifre-kaydet'] = function (el) {
    var a = E.$('#s1').value, b = E.$('#s2').value;
    if (a.length < 8) { E.tost('Şifre en az 8 karakter olmalı.', 'kotu'); return; }
    if (a !== b) { E.tost('Şifreler birbirini tutmuyor.', 'kotu'); return; }
    el.disabled = true;
    return E.sb.auth.updateUser({ password: a }).then(function (r) {
      el.disabled = false;
      if (r.error) throw r.error;
      E.oldu(el, 'Güncellendi', function () { E.katmanimiKapat(el); });
    }, function (h) { el.disabled = false; throw h; });
  };
  // Pencere açılmaz: Nizam'da satırın altı açılıp orada sorar. Sol menüden gelince Nizam'da değilse kısa soru çıkar.
  E.is.cikis = function (el) {
    var s = el && el.closest('.grup'), k = s && E.$('.cks', s);
    if (k) { var ac = k.inert; k.inert = !ac; k.classList.toggle('acik', ac); E.$('[aria-expanded]', s).setAttribute('aria-expanded', ac); if (ac) setTimeout(function () { k.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 200); return; }
    return E.sor('Meclisten Ayrıl', 'Bu telefondaki oturumun kapanacak. Kelamların ve mesajların yerinde kalır.', 'Çıkış yap').then(function (evet) {
      if (evet) return E.cikisYap();
    });
  };
  E.is['cikis-evet'] = function () { return E.cikisYap(); };
  E.is['hesap-sil'] = function () {
    return E.sor('Hesabımı Sil', 'Künyen, kelamların, sohbet ve oda mesajların, heyben kalıcı olarak silinir. Bu işlem geri alınamaz.', 'Kalıcı Olarak Sil', true).then(function (evet) {
      if (!evet) return;
      return E.dosyalarimiSil().then(function () { return E.rpc('hesabimi_sil'); }).then(function () {
        E.tost('Hesabın silindi. Yolun açık olsun yoldaş.');
        return E.cikisYap();
      });
    });
  };

  // ---------- Heybe ----------
  EKRAN.heybe = function (g) {
    g.innerHTML = '<div class="baslik cizgili">' + ikon('bag-personal') + '<div><h2>Heybe</h2><p>Sır gibi sakladığın kelamlar</p></div></div><div id="heybe-liste"></div>';
    E._heybeListe = E.kelamListe(E.$('#heybe-liste'), { kaynak: 'heybe' }, { bos: 'Heyben şu an boş yoldaş.', bosIkon: 'bag-personal-outline', kart: { muhurlu: true } });
  };

  // ---------- profilimi tazele ----------
  E.beniYenile = function () {
    var hesap = E.veri;
    return E.rpcTek('ben').then(function (b) {
      if (hesap !== E.veri || !b) return false;
      var eski = JSON.stringify(E.ben);
      E.ben = b;
      E.yerel('ben',b);
      if (b.uzlet) E.yerelSil();
      if (b.uzak && E.uzakEkrani) { E.uzakEkrani(); return false; }
      E.rozetCiz();
      return eski !== JSON.stringify(b);
    }).catch(function () { return false; });
  };
})();
