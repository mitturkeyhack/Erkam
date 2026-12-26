(function (E) {
  'use strict';
  var $ = E.$, hepsi = E.$$, az = matchMedia('(prefers-reduced-motion: reduce)');
  var yay = 'cubic-bezier(.2,.9,.25,1.12)', cik = 'cubic-bezier(.2,.8,.2,1)';
  var hizli = 140, orta = 260, uzun = 420, NES = 220, KUCUK = .24;   // NES: Neşret açılırken erken dokunuşun yutulduğu süre; KUCUK: tüyden çıktığı andaki boyu
  // Titreşim yalnız kullanıcının yaptığı işin karşılığıdır; kaydırma, sekme, gelen mesaj ve açılışta yoktur.
  // tik: çark, hafif: tasdik/heybe, orta: basılı tut, ac/kapa: anahtar, basari, hata
  var sonTitre = 0, sonDokunus = -1e4;
  document.addEventListener('pointerdown', function () { sonDokunus = performance.now(); }, true);
  E.dokun = function (tur) {
    var an = performance.now(), ara = tur === 'tik' ? 32 : tur === 'basari' || tur === 'hata' ? 0 : 120;
    if (an - sonTitre < ara) return;
    sonTitre = an;
    try {
      if (!window.Android) return;
      if (Android.dokun) Android.dokun(tur);
      else if (Android.titret) Android.titret({ tik: 4, hafif: 8, ac: 10, kapa: 6, orta: 16, basari: 26, hata: 34 }[tur] || 8);
    } catch (e) { /* köprü isteğe bağlı */ }
  };
  E.hataTitre = function () { if (performance.now() - sonDokunus < 8000) E.dokun('hata'); };
  document.addEventListener('click', function (o) {
    var b = o.target.closest && o.target.closest('button'), a = b && !b.disabled && $('.anahtar', b);
    if (a) E.dokun(a.classList.contains('acik') ? 'kapa' : 'ac');
  }, true);
  function oynat(el, kareler, sure, ters, bitir, gecikme, egri) {
    if (!el || !el.animate) { if (bitir) bitir(); return; }
    if (az.matches) {
      var son = kareler[kareler.length-1].opacity;
      kareler = son===0 ? [{opacity:1},{opacity:0}] : [{opacity:0},{opacity:1}];
    }
    var a = el.animate(kareler, {duration: az.matches ? 100 : sure, delay: az.matches ? 0 : gecikme || 0,
      easing: egri || cik, direction: ters ? 'reverse' : 'normal', fill: bitir || (ters && el.classList.contains('perde')) ? 'both' : 'backwards'});
    if (bitir) a.onfinish = a.oncancel = bitir;
    return a;
  }
  E.balonHareket = function (el,ben) {
    oynat(el,[{opacity:0,transform:ben?'translateY(38px) scale(.9)':'translateX(-18px)'},{opacity:1,transform:'none'}],orta,false,null,0,yay);
  };
  // Mesaj, verilen küçük balonun (r) yerinden kendi boyuna açılır
  E.balonBuyu = function (el, r) {
    var b = el.getBoundingClientRect();
    oynat(el,[{clipPath:'inset('+Math.max(0,b.height-r.height)+'px '+Math.max(0,b.width-r.width)+'px 0 0 round 20px)',color:'transparent'},{color:'transparent',offset:.3},{clipPath:'inset(0 0 0 0 round 20px)'}],260);
  };
  // Sekme geçişi: yeni ekran gidilen yönden hafifçe kayarak belirir, eskisi altında aynı yöne çekilir.
  // Yalnız konum ve saydamlık oynar; ikisi de ekran kartında çizilir. bitince() bir kez çağrılır; dönen işlev geçişi hemen bitirir.
  E.sekmeGecis = function (gelen, giden, yer, eskiYer, bitince) {
    var bitti = false, a, b, saat;
    function bitir() {
      if (bitti) return; bitti = true; clearTimeout(saat);
      if (a) a.cancel(); if (b) b.cancel();
      if (giden) giden.classList.remove('giden'); bitince();
    }
    if (!giden || az.matches || !gelen.animate || document.hidden) { bitir(); return bitir; }
    // Sol menüden açılan ekranlar (Heybe, Gayemiz, Nizam…) sekmelerin sağında sayılır: girerken sağdan, dönerken soldan gelir
    var x = (yer < 0 ? 9 : yer) >= (eskiYer < 0 ? 9 : eskiYer) ? 20 : -20, ayar = { duration: 190, delay: 40, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' };
    giden.classList.add('giden');
    a = gelen.animate([{ opacity: 0, transform: 'translateX(' + x + 'px)' }, { opacity: 1, transform: 'none' }], ayar);
    b = giden.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + -x / 2 + 'px)' }], { duration: 70, easing: 'linear', fill: 'both' });
    a.onfinish = bitir; saat = setTimeout(bitir, 900);
    return bitir;
  };
  // Uygulamanın kullandığı boy: hareketle gezinen telefonda pencere alttaki çizginin de arkasına uzanır, sayfalar uzanmaz
  E.boy = function () { return $('#uyg').offsetHeight; };
  E.belir = function (el, i) {
    oynat(el, [{opacity:0, transform:'translateY(12px)'}, {opacity:1, transform:'none'}], orta, false, null, (i || 0) * 35);
  };
  E.halka = function (x) {
    var p = Math.min(100, Math.max(0, +x.yuzde || 0));
    return '<span class="halka' + (p === 100 ? ' tamam' : '') + '" style="--pay:' + p + '%"><i>' +
      (p && p < 100 ? '%' + p : E.ikon(p === 100 ? 'star-crescent' : x.ikon)) + '</i></span>';
  };
  E.sondur = function (b) {
    hepsi('.yanki,.eski-sayi', b).forEach(function (x) { x.remove(); });
    oynat($('svg', b), [{opacity:.35},{opacity:1}], hizli);
  };
  E.yak = function (b, sayi) {
    E.dokun('hafif');
    oynat($('svg', b), [{transform:'scale(.65)'},{transform:'scale(1.25)'},{transform:'scale(1.08)'}], orta);
    var eski = document.createElement('i');
    eski.className = 'eski-sayi';
    eski.textContent = sayi;
    b.appendChild(eski);
    oynat(eski, [{transform:'none',opacity:1},{transform:'translateY(-75%)',opacity:0}], hizli, false, function () { eski.remove(); });
    oynat($('span', b), [{transform:'translateY(65%)',opacity:0},{transform:'none',opacity:1}], orta);
    var halka = document.createElement('i');
    halka.className = 'yanki';
    for (var i = 0; i < 8; i++) {
      var isin = document.createElement('i');
      isin.style.transform = 'rotate(' + i*45 + 'deg)';
      halka.appendChild(isin);
    }
    b.appendChild(halka);
    oynat(halka, [{transform:'scale(.45)',opacity:1},{transform:'scale(.92)',opacity:1,offset:.55},{transform:'scale(1.1)',opacity:0}], 520, false, function () { halka.remove(); });
  };
  var sade = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 2;
  E.temaGec = function (el, uygula) {
    if (!document.startViewTransition || sade || az.matches || !el) {
      uygula();
      oynat($('#kabuk'), [{opacity:.45}, {opacity:1}], hizli);
      return;
    }
    var r = ($('.anahtar,i', el) || el).getBoundingClientRect();
    document.documentElement.style.setProperty('--merkez', (r.left + r.width / 2) + 'px ' + (r.top + r.height / 2) + 'px');
    document.startViewTransition(uygula).ready.catch(function () { /* geçiş atlandı */ });
  };
  function ustKatmanlari(c) {
    var m=c.marka;
    if (!m) return;
    c.logo=$('.ust-logo',m);
    if (!c.logo) {
      // Yoldaş sayfasının mevcut avatarını ve başlığını koru.
      c.logo=document.createElement('span');
      c.logo.className='ust-logo';
      c.logo.append(...m.childNodes);
      m.append(c.logo,document.createElement('span'));
      m.lastElementChild.className='ust-isim';
      m.classList.add('katmanli');
    }
    c.isim=$('.ust-isim',m);
    var ad=c.ortu ? c.ad : c.baslik;
    c.gecis=!!ad;
    var satir=c.baslik && c.baslik.closest('.baslik');
    var simge=c.baslik && (satir && $('svg',satir) || $('#alt [data-ekran="'+c.ekran+'"] svg'));
    c.isim.replaceChildren();
    if (simge) c.isim.append(simge.cloneNode(true));
    if (ad) { var yz=document.createElement('span'); yz.className='kes'; yz.textContent=ad.textContent; c.isim.append(yz); }
  }
  E.ustGuncelle = function (g) {
    var c=g._ust, y=g.scrollTop;
    if (!c || c.ilk!==g.firstElementChild || !c.ust.isConnected || c.ekran!==g.dataset.ekran) {
      var baslik=$('.ust',g.parentNode);
      if (!baslik) return;
      var profil=g.parentNode.dataset.sayfa==='yoldas';
      c=g._ust={ilk:g.firstElementChild,ekran:g.dataset.ekran,ust:baslik,
        marka:$(profil?'.ad':'.marka',baslik), ortu:$('.ortu',g),
        kapak:$('.ortu',g) ? $('.ortu',g).parentNode.offsetHeight : 0, ad:$('.profil-bas h3',g), baslik:$('.baslik h2,.sf-ust-baslik',g)};
      ustKatmanlari(c);
    }
    var ust=c.ust, marka=c.marka;
    if (ust._dar !== (y>24)) { ust._dar=y>24; ust.classList.toggle('daral',ust._dar); }
    var mesafe=Math.min(60,y*.36);
    if (c.ortu && !az.matches && c.son!==mesafe) {
      c.son=mesafe; c.ortu.style.transform='translateY('+mesafe+'px)';
    }
    if (marka) {
      // Eşik geçilince kısa bir geçişle değişir; parmak nerede durursa dursun başlık yarım kalmaz.
      var esik=c.ortu?c.kapak+86:56, p=c.gecis && y>(marka._oran?esik-16:esik) ? 1 : 0;
      if (marka._oran!==p) {
        marka._oran=p;
        if (!c.yerlesti) { marka.classList.add('ani'); requestAnimationFrame(()=>requestAnimationFrame(()=>marka.classList.remove('ani'))); }
        marka.style.setProperty('--ust-oran',p);
      }
      c.yerlesti=true;
      if (c.isimAcik!==(p>=.5)) {
        c.isimAcik=p>=.5;
        c.logo.setAttribute('aria-hidden',String(c.isimAcik));
        c.isim.setAttribute('aria-hidden',String(!c.isimAcik));
      }
    }
  };
  E.kaydir = function (g) {
    var kare;
    g.addEventListener('scroll', function () {
      if (!kare) kare = requestAnimationFrame(function () {
        kare = null;
        if (g.isConnected && !g.classList.contains('sakli-akis')) E.ustGuncelle(g);
      });
    }, {passive:true});
  };

  function alttaki() {
    var t = E.yigin[E.yigin.length - 1];
    return t ? t.el : $('#kabuk');
  }
  function kaldir(el) {
    el.inert = true;
    var yedek=setTimeout(function () { if (el.inert) el.remove(); }, uzun + 100);
    el.setAttribute('aria-hidden', 'true');
    return function () { clearTimeout(yedek); el.remove(); };
  }
  // Mantıksal kapanıştan sonra yalnız görsel katman sürüklenebilir.
  var kapanan;
  function kes(el) {
    if (el && el._gecis) { el._gecis.cancel(); el._gecis=null; }
  }
  function gecis(el,...ayar) {
    if (!el) return;
    kes(el);
    el._gecis=oynat(el,...ayar);
  }
  function yakala(o) {
    if (kapanan && o.touches.length===1) kapanan.bas(o);
  }
  function durdur() {
    document.removeEventListener('touchstart',yakala,true);
    if (kapanan && kapanan.birak) kapanan.birak();
    kapanan=null;
  }
  // Sayfa geçişinin tek kuralı: üstteki sayfa v px kayınca alttaki PAR kadarını kapatır, aradaki perde aynı oranda söner.
  var PAR = 30;
  function altta(oran) { return 'translateX(' + (-PAR * (1 - oran)).toFixed(3) + '%)'; }
  // Yayın yolunu (px, px/ms) 60'ta bir saniyelik karelere böler: hareket ana iş parçacığından bağımsız, ekran kartında oynar.
  // Kritik sönümlü yay: hızlı kalkar, hedefe taşmadan yumuşak oturur; parmağın hızı aynen sürer.
  // Yay hedefin biraz ötesine nişan alır, hedefe değince biter: son piksellerde oyalanmaz.
  function yol(x, hedef, hiz, boy, cik_) {
    var l=[x], v=(hiz||0)*1000, n=0, yon=hedef>=x?1:-1, nisan=hedef+yon*boy*(cik_?.05:.016);
    while (n++<42) {
      for (var k=0;k<4;k++) { v+=((nisan-x)*380-v*39)/240; x+=v/240; }
      if ((x-hedef)*yon>=0) break;
      l.push(x);
    }
    l.push(hedef); return l;
  }
  E.yayYolu = yol;
  // l karelerini öğeye, gölgesine ve alttaki sayfaya birlikte oynatır
  function konumX(e) { var t=e && getComputedStyle(e).transform; return t && t!=='none' ? new DOMMatrix(t).e : 0; }
  function kaydirYol(el, golge, alt, l, boy, yatay, bitince, altBas) {
    var ayar={duration:(l.length-1)*1000/60,easing:'linear',fill:'both'}, eks=yatay?'X':'Y';
    function o(v) { return Math.max(0,Math.min(1,v/boy)); }
    var a=el._gecis=el.animate(l.map(v=>({transform:'translate'+eks+'('+v.toFixed(2)+'px)'})),ayar);
    var g=golge && (golge._gecis=golge.animate(l.map(v=>({opacity:(1-o(v)).toFixed(4)})),ayar));
    var b=alt && (alt._gecis=alt.animate(l.map(v=>({transform:altBas ? 'translateX('+(altBas*o(v)-PAR/100*boy*(1-o(v))).toFixed(2)+'px)' : altta(o(v))})),ayar));
    var bitti=false, saat; basladi();
    function son() { if (bitti) return; bitti=true; clearTimeout(saat); if (el._gecis===a) bitince(); else [[golge,g],[alt,b]].forEach(function (x) { if (x[1]) { x[1].cancel(); if (x[0]._gecis===x[1]) x[0]._gecis=null; } }); bittiGecis(); }
    a.onfinish=a.oncancel=son; saat=setTimeout(son,ayar.duration+400);      // ekran uykudayken bitiş haberi gecikebilir
    return function () { if (!bitti) { bitti=true; clearTimeout(saat); bittiGecis(); } };
  }
  // Ağır iş (listeyi tazeleme, yeniden çizme) süren geçişin karelerini çalmasın: geçiş bitince çalışır, geçiş yoksa hemen
  var suren=0, bekleyenIs=[];
  function basladi() { suren++; }
  function bittiGecis() { suren=Math.max(0,suren-1); if (!suren) isleriYap(); }
  function isleriYap() { var l=bekleyenIs; bekleyenIs=[]; l.forEach(function (f) { try { f(); } catch (h) { try { console.error('ERKAM',h); } catch (e) { /* yok */ } } }); }
  E.gecisSonra = function (f) { if (!suren) { f(); return; } bekleyenIs.push(f); };
  function cikis(el,kok,yatay,alt) {
    durdur();
    var golge=yatay ? $('.sayfa-golge',el) : el.previousElementSibling;
    var hedef=yatay?innerWidth:el.offsetHeight;
    // Yarım kalan giriş ya da geri dönüşün ekrandaki konumundan sürdür.
    var r=el.getBoundingClientRect();
    var pos=yatay?r.left:Math.max(0,r.top-el.offsetTop);
    if (yatay) { el._cikiyor=true; if (alt) alt._ciz=el; }
    kes(golge); kes(alt);
    var hiz=el._hiz||0, birakYol=null, bittiMi=false;
    kok.inert=true;
    if (el.getAnimations) el.getAnimations().forEach(a=>a.cancel());
    el._gecis=null; if (el._yay) { cancelAnimationFrame(el._yay); el._yay=0; }
    function benim() { return alt && !alt._cikiyor && alt._ciz===el; }
    function ciz(v) {
      pos=v;
      el.style.transform='translate'+(yatay?'X':'Y')+'('+v+'px)';
      var oran=Math.min(1,v/hedef);
      if (golge) golge.style.opacity=1-oran;
      if (benim()) alt.style.transform=oran<1 ? altta(oran) : '';
    }
    function bitir() {
      if (bittiMi) return; bittiMi=true;
      if (benim()) { alt.style.transform=''; kes(alt); alt._ciz=null; }
      kok.remove();
      if (kapanan===kontrol) durdur();
      if (E.videoSec) E.videoSec();
    }
    // Yay ekranın biraz dışını hedefler; kenarı geçince biter, son birkaç pikselde oyalanmaz
    function sur() {
      if (!el.animate) { E.yay(el,pos,hedef*1.3,hiz,function (v) { ciz(Math.min(v,hedef)); },bitir,hedef); return; }
      birakYol=kaydirYol(el,golge,benim()?alt:null,yol(pos,hedef,hiz,hedef,true),hedef,yatay,bitir);
    }
    function yakalaKonum() {
      if (birakYol) { birakYol(); birakYol=null; }
      cancelAnimationFrame(el._yay); el._yay=0;
      var q=el.getBoundingClientRect(); pos=Math.max(0,Math.min(hedef,yatay?q.left:q.top-el.offsetTop));
      kes(el); kes(golge); if (benim()) kes(alt);
      ciz(pos);
    }
    var kontrol={bas:function (o) {
      var p=o.touches[0], ilk=yatay?p.clientX:p.clientY, q=el.getBoundingClientRect(), su=yatay?q.left:q.top;
      if (ilk<su || !kok.isConnected) return;
      kontrol.birak=birak;
      yakalaKonum();
      var fark=ilk-pos, zaman=performance.now(), kare, yeni=pos;
      function tasi(e) {
        if (e.touches.length!==1) return birak();
        var t=e.touches[0], v=(yatay?t.clientX:t.clientY)-fark, an=performance.now();
        hiz=(v-yeni)/Math.max(1,an-zaman); zaman=an;
        yeni=Math.max(0,Math.min(hedef,v));
        if (!kare) kare=requestAnimationFrame(function () { kare=0; ciz(yeni); });
        if (e.cancelable) e.preventDefault();
      }
      function birak() {
        cancelAnimationFrame(kare); if (kare) ciz(yeni);
        kontrol.birak=null;
        document.removeEventListener('touchmove',tasi,true);
        document.removeEventListener('touchend',birak,true);
        document.removeEventListener('touchcancel',birak,true);
        sur();
      }
      document.addEventListener('touchmove',tasi,{capture:true,passive:false});
      document.addEventListener('touchend',birak,true);
      document.addEventListener('touchcancel',birak,true);
      if (o.cancelable) o.preventDefault();
      o.stopImmediatePropagation();
    }};
    kapanan=kontrol;
    document.addEventListener('touchstart',yakala,{passive:false,capture:true});
    ciz(pos); sur();
  }
  E.suruklemeIptal = function (kapanan) {
    if (iz && iz.sistem) {
      if (iz.el!==kapanan) { window.E_geri.vazgec(); return; }
      cancelAnimationFrame(iz.kare); iz.el._cek=0; iz=null; return;      // kapanış sayfanın durduğu yerden sürer
    }
    if (iz) birak({type:'touchcancel'});
  };
  E.sayfaHareket = function (el, kapat) {
    var alt = alttaki(), x = el._cek || 0;
    E.suruklemeIptal(kapat && el);
    if (!kapat) durdur();
    if (!kapat && $('.ic', el)) E.kaydir($('.ic', el));
    if (kapat && el._olcu) el._olcu.disconnect();
    if (!az.matches) {
      if (!kapat) el.insertAdjacentHTML('afterbegin', '<div class="sayfa-golge"></div>');
      if (kapat) { cikis(el,el,true,alt); return; }
      if (el.animate) {
        var altBas=Math.min(0,konumX(alt)); kes(alt); if (alt) { alt._ciz=null; alt.style.transform=''; }
        // Alttaki sayfa örtülünce eski yerine döner; görünmediği için sıçrama fark edilmez
        kaydirYol(el,$('.sayfa-golge',el),alt,yol(innerWidth,0,0,innerWidth),innerWidth,true,function () { kes(el); kes($('.sayfa-golge',el)); if (alt!==el) kes(alt); },altBas);
        return;
      }
    }
    if (kapat) setTimeout(isleriYap,0);
    gecis(el, [{transform:'translateX(100%)'}, {transform:'translateX(' + x*100 + '%)'}], orta, kapat, kapat && kaldir(el));
  };
  // Yana kayan bir şeyin (kitap rafı, çipler, fotoğraf dizisi) üstünde başlayan dokunuş baştan sona onundur:
  // sol menü ve sayfa geri çekme araya girmez, raf başa dayanmış olsa bile
  E.yanaKayar = function (h) {
    if (h && h.closest && h.closest('.kt-raf>div')) return true;
    for (; h && h.nodeType === 1 && h.id !== 'uyg'; h = h.parentElement)
      if (h.scrollWidth > h.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(h).overflowX)) return true;
    return false;
  };
  // Soru pencereleri büyüyerek gelir, küçülerek gider; fotoğraf dokunulan yerden açılıp aynı yere döner (kapat._foto)
  function pencereHareket(sar, el, kapat) {
    var perde = sar.firstElementChild, foto = sar._foto, video = $('.tv', el), izle = el.matches('.izle'), t = el.matches('.pencere') ? 'translateY(-50%) ' : '';
    if (!kapat) {
      if (izle) perde.classList.add('kara');
      gecis(perde, [{opacity:0},{opacity:1}], izle ? 220 : 180);
      if (izle) { if (video) gecis(video, [{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}], 240); return; }
      gecis(el, [{opacity:0,transform:t+(t?'scale(.92)':'translateY(24px)')},{opacity:1,transform:t+(t?'scale(1)':'translateY(0)')}], 220);
      return;
    }
    sar.inert = true; basladi();
    var bitir = kaldir(sar), o = +getComputedStyle(perde).opacity, bitti = false;
    function son() { if (bitti) return; bitti = true; bitir(); bittiGecis(); if (E.videoSec) E.videoSec(); }
    gecis(perde, [{opacity:o},{opacity:0}], izle ? 240 : 150, false, function () { /* kapalı kalsın */ });
    if (foto && !az.matches) { foto(son); return; }
    gecis(video || el, izle ? [{opacity:video && +getComputedStyle(video).opacity || 1,transform:video && video.style.transform || 'none'},{opacity:0,transform:(video && video.style.transform || '')+' scale(.92)'}]
      : [{opacity:1,transform:t+(t?'scale(1)':'translateY(0)')},{opacity:0,transform:t+(t?'scale(.96)':'translateY(24px)')}], izle ? 200 : 150, false, son);
  }
  E.katmanHareket = function (sar, kapat) {
    E.suruklemeIptal();
    if (!kapat) durdur();
    var el = sar.lastElementChild, yaz = el.matches('.nesir');
    if (el.matches('.mm,.acm')) {                     // mesaj menüsü: kendi içinde açılır, burada yalnız perde ve kapanış
      if (!kapat) { gecis(sar.firstElementChild,[{opacity:0},{opacity:1}],120); return; }
      gecis(el,[{opacity:1},{opacity:0}],90); gecis(sar.firstElementChild,[{opacity:1},{opacity:0}],90,false,kaldir(sar)); return;
    }
    if (!yaz && !el.matches('.yaprak')) { pencereHareket(sar, el, kapat); return; }
    if (!kapat && !yaz) el.insertAdjacentHTML('afterbegin','<div class="tut"></div>');
    if (yaz) { nesirHareket(sar, el, kapat); return; }
    if (kapat && !az.matches) { cikis(el,sar,false); return; }
    var perde = sar.firstElementChild;
    if (!kapat && !az.matches && el.animate) {
      gecis(perde, [{opacity:0},{opacity:1}], orta);
      var boy = el.offsetHeight;
      kaydirYol(el, null, null, yol(boy,0,0,boy), boy, false, function () { kes(el); });
      return;
    }
    gecis(perde, [{opacity:0},{opacity:perde.style.opacity || 1}], orta, kapat);
    gecis(el, [{transform:'translateY(101%)'}, {transform:el.style.transform || 'none'}], orta, kapat, kapat && kaldir(sar), 0, cik);
  };
  // Neşret tüyün içinden büyür, kapanınca tüye geri toplanır. Yalnız konum, boy ve saydamlık oynar;
  // klavye hareket bitince açılır (E.gecisSonra), kapanırken pencere büyüse de sayfa kendi boyunda kalır.
  function nesirHareket(sar, el, kapat) {
    var perde = sar.firstElementChild, tuy = $('#alt .orta i'), kabuk = $('#kabuk'), sakin = az.matches || !el.animate, t = sar._tuy;
    if (!t) {
      var r = tuy && tuy.getBoundingClientRect(), var_ = r && r.width && !E.yigin.length;
      t = sar._tuy = {x:var_ ? r.left+r.width/2 : innerWidth/2, y:var_ ? r.top+r.height/2 : E.boy()*.94, var_:var_, en:var_ ? r.width : 56};
    }
    if (!kapat) {
      sar._acilisBitis=performance.now()+NES;
      // Perde alttaki sayfayı da korur. Erken başlayan uzun dokunuşu yut.
      perde.onpointerdown=function (o) { sar._erken=o.timeStamp<sar._acilisBitis; };
    }
    if (sakin) { gecis(perde,[{opacity:0},{opacity:1}],orta,kapat); gecis(el,[{opacity:0},{opacity:1}],orta,kapat,kapat && kaldir(sar)); return; }
    // Yarıda yakalanırsa ekranda durduğu yerden döner
    var m=getComputedStyle(el), simdi=kapat ? (m.transform==='none' ? 1 : new DOMMatrix(m.transform).a) : KUCUK, sol=kapat ? +m.opacity : 0, golge=kapat ? +getComputedStyle(perde).opacity : 0;
    if (kapat) { el.style.height=el.offsetHeight+'px'; el.style.bottom='auto'; sar.inert=true; if (el.contains(document.activeElement)) document.activeElement.blur(); }
    [el,perde,sar._disk,tuy,kabuk].forEach(kes);
    var q=el.getBoundingClientRect(), k=q.width/el.offsetWidth||1;
    if (!kapat) el.style.transformOrigin=(t.x-q.left/k)+'px '+(t.y-q.top/k)+'px';
    var d=sar._disk; if (!d) { d=sar._disk=document.createElement('div'); d.className='nesir-disk'; if (t.var_) d.innerHTML=tuy.innerHTML; d.style.cssText='left:'+(t.x-t.en/2)+'px;top:'+(t.y-t.en/2)+'px;width:'+t.en+'px;height:'+t.en+'px'; sar.insertBefore(d,el); }
    el.classList.add('acilan');
    var l=yol(kapat ? 1000 : 0, kapat ? 0 : 1000, 0, 1000, kapat), ayar={duration:(l.length-1)*1000/60*(kapat ? .8 : 1),easing:'linear',fill:'both'}, bas=kapat ? (simdi-KUCUK)/(1-KUCUK) : 0;
    function o(v) { v/=1000; return kapat ? v*bas : v; }                                       // 0: tüy, 1: tam ekran
    function kareler(f) { return l.map(function (v) { return f(Math.max(0,Math.min(1,o(v)))); }); }
    function ara(v,a,b) { return Math.max(0,Math.min(1,(v-a)/(b-a))); }
    var a=el._gecis=el.animate(kareler(v=>({transform:'scale('+(KUCUK+(1-KUCUK)*v).toFixed(4)+')',opacity:(kapat ? Math.min(sol,ara(v,.16,.36)) : ara(v,.02,.2)).toFixed(3)})),ayar);
    perde._gecis=perde.animate(kareler(v=>({opacity:(kapat ? Math.min(golge,v) : v).toFixed(3)})),ayar);
    d._gecis=d.animate(kareler(v=>({transform:'scale('+(1+v*4).toFixed(3)+')',opacity:(1-ara(v,.1,.32)).toFixed(3)})),ayar);
    if (t.var_ && kabuk) kabuk._gecis=kabuk.animate(kareler(v=>({transform:'scale('+(1-.035*v).toFixed(4)+')'})),ayar);
    if (t.var_ && tuy) tuy._gecis=tuy.animate(kareler(v=>({opacity:v<.02 ? 1 : 0})),ayar);
    var bitti=false, saat, kaldirma=kapat && kaldir(sar); basladi();
    function son() {
      if (bitti) return; bitti=true; clearTimeout(saat);
      if (el._gecis===a) {
        [el,perde,d,kabuk,tuy].forEach(kes); el.classList.remove('acilan');
        if (kapat) { if (t.var_) gecis(tuy,[{transform:'none'},{transform:'scale(1.06)',offset:.45},{transform:'none'}],200); kaldirma(); } else d.style.opacity=0;
      }
      bittiGecis();
    }
    a.onfinish=a.oncancel=son; saat=setTimeout(son,ayar.duration+400);
  }

  // Yatay geri ve tutamaç aynı anda tek bir hareketi sahiplenir.
  var iz;
  document.addEventListener('touchstart', function (o) {
    if (iz && iz.sistem) return;
    if (iz) birak({type:'touchcancel'});
    if (o.touches.length !== 1 || $('.muhurlu') || $('#cekmece-kok').firstChild) return;
    var p = o.touches[0], el = o.target.closest('.yaprak'), tur;
    if (E.katmanlar.length) {
      if (!o.target.closest('.tut') || el.parentNode !== E.katmanlar[E.katmanlar.length-1]) return;
      tur = 'tut';
    } else if (E.yigin.length) {
      if (p.clientX > 24 || o.target.closest('input,textarea,video,.cipler') || E.yanaKayar(o.target) || jest()) return;
      el = alttaki(); tur = 'geri';
    } else return;
    iz = {golge:tur==='geri' && $('.sayfa-golge',el),tur:tur, el:el, x:p.clientX, y:p.clientY, en:innerWidth, boy:el.clientHeight};
    document.addEventListener('touchmove',tasi,{passive:false});
  }, {passive:true});
  function tasi(o) {
    if (!iz) return;
    if (o.touches.length !== 1) { birak(o); return; }
    var p = o.touches[0], dx = p.clientX-iz.x, dy = p.clientY-iz.y, geri = iz.tur === 'geri';
    var d = geri ? dx : dy, el = iz.el;
    if (!iz.basla) {
      if (Math.abs(dx)+Math.abs(dy)<6) return;
      if (geri && E.katmanlar.length) { birak(o); return; }          // basılı tutma menüsü açıldı: parmak artık menünün
      if (d <= Math.abs(geri ? dy : dx) || !o.cancelable) { birak(o); return; }
      iz.basla = true; E.kaydiriyor = true;                          // bu sırada basılı tutma menüsü açılmaz
      // Hareket sürerken yakalandıysa bulunduğu yerden devam eder
      var tm=getComputedStyle(el).transform, dm=tm && tm!=='none' ? new DOMMatrix(tm) : null; iz.on=dm ? Math.max(0,geri ? dm.e : dm.f) : 0;
      cancelAnimationFrame(el._yay); el._ciz=null; kes(el);
      if (geri) kes(iz.golge);
      if (iz.tur==='tut') kes(el.previousElementSibling);
    }
    if (o.cancelable) o.preventDefault();
    var an=performance.now();
    iz.hiz=iz.an ? (d-iz.ham)/Math.max(1,an-iz.an) : 0;
    iz.an=an; iz.ham=d; iz.d=Math.max(0,d+(iz.on||0));
    if (!iz.kare) iz.kare=requestAnimationFrame(cizIz);
  }
  function cizIz() {
    iz.kare=0;
    var el=iz.el;
    if (iz.tur==='geri') {
      el._cek = Math.min(1, iz.d/iz.en);
      el.style.transform = 'translateX('+el._cek*100+'%)';
      if (!az.matches) {
        if (!iz.alt) { iz.alt = E.yigin.length > 1 ? E.yigin[E.yigin.length - 2].el : $('#kabuk'); kes(iz.alt); }
        iz.alt.style.transform = 'translateX(' + (-PAR * (1-el._cek)) + '%)';
        var golge = iz.golge;
        if (golge) golge.style.opacity = 1-el._cek;
      }
    } else {
      el._dy=iz.d;
      el.style.transform = 'translateY('+iz.d+'px)';
      el.previousElementSibling.style.opacity = Math.max(0,1-iz.d/iz.boy);
    }
  }
  function birak(o) {
    if (!iz || iz.sistem) return;
    document.removeEventListener('touchmove',tasi);
    if (iz.kare) { cancelAnimationFrame(iz.kare); if (o.type==='touchend') cizIz(); }
    var a = iz; iz = null; E.kaydiriyor = false;
    if (!a.basla) return;
    if (!a.el.isConnected || a.el.inert) { if (a.alt) a.alt.style.transform = ''; return; }
    var el = a.el, tamam = o.type === 'touchend' && !o.touches.length && el.isConnected;
    var hiz=performance.now()-a.an>90?0:a.hiz||0;
    var mesafe=a.d+hiz*(a.tur==='geri'?200:90);
    el._hiz=hiz;
    if (a.tur === 'geri' && tamam && el === alttaki() && mesafe>a.en*.3 && !E.katmanlar.length) { E.sayfaKapat(); return; }
    if (a.tur === 'tut') {
      if (tamam && mesafe > Math.min(100,a.boy*.25) && el.parentNode === E.katmanlar[E.katmanlar.length-1]) { E.katmanKapat(); return; }
    }
    var golge = a.tur === 'geri' ? a.golge : el.previousElementSibling, yatay = a.tur === 'geri', boy = yatay ? a.en : a.boy;
    el._cek = 0; el._dy=0; el._hiz=0;
    el.style.transform=''; if (golge) golge.style.opacity=''; if (a.alt) a.alt.style.transform='';
    if (az.matches || !el.animate || !a.d) return;
    kaydirYol(el,golge,a.alt,yol(a.d,0,hiz,boy),boy,yatay,function () { kes(el); kes(golge); kes(a.alt); });
  }
  document.addEventListener('touchend', birak);
  document.addEventListener('touchcancel', birak);
  // Hareketle gezinen telefonda kenardan geri çekme sistemindir; sayfa onun parmağını izler (Android 14+)
  function jest() { try { return !!(window.Android && Android.jest && Android.jest()); } catch (h) { return false; } }
  window.E_geri = {
    bas: function () {
      if (iz || az.matches || !E.yigin.length || E.katmanlar.length || $('#cekmece-kok').firstChild || $('.muhurlu,.emn') || E.geriBaska()) return;
      var el=alttaki(); if (!el || el.inert) return;
      var on=Math.max(0,konumX(el));
      cancelAnimationFrame(el._yay); el._ciz=null; kes(el); kes($('.sayfa-golge',el));
      iz={sistem:true,basla:true,tur:'geri',el:el,golge:$('.sayfa-golge',el),en:innerWidth,on:on,d:on}; if (on) cizIz();
    },
    git: function (x) {
      if (!iz || !iz.sistem) return;
      iz.d=Math.max(0,Math.min(iz.en*.92,(+x||0)*(1-iz.on/iz.en)+iz.on));
      if (!iz.kare) iz.kare=requestAnimationFrame(function () { if (iz) cizIz(); });
    },
    vazgec: function () {
      if (!iz || !iz.sistem) return;
      iz.sistem=false; iz.an=0; birak({type:'touchcancel'});
    }
  };

  // Listenin başında aşağı çekmek yalnız veriyi tazeler; ekranda hiçbir şey oynamaz.
  var cek = null;
  document.addEventListener('touchstart', function (o) {
    var g = o.target.closest('#govde'), p = o.touches[0];
    cek = o.touches.length === 1 && g && g.scrollTop <= 0 && !E.yigin.length && !E.katmanlar.length && !$('.muhurlu') ? {x:p.clientX, y:p.clientY, ekran:E.ekran} : null;
  }, {passive:true});
  document.addEventListener('touchend', function (o) {
    var c = cek, p = o.changedTouches[0]; cek = null;
    if (c && c.ekran === E.ekran && !o.touches.length && p.clientY-c.y > 90 && p.clientY-c.y > 2*Math.abs(p.clientX-c.x)) E.hemenTazele();
  }, {passive:true});

  // Ölçüleri yalnız seçim anında al, yeniden çizilen sekmede aynı izi sürdür.
  document.addEventListener('click', function (o) {
    var b = o.target.closest('.cip,.bl-cip,[data-psekme]');
    if (!b) return;
    var kap = b.parentNode.parentNode, sel = '.cip.aktif,.bl-cip.on,[data-psekme].aktif';
    var eski = $(sel, kap);
    if (!eski || eski === b) return;
    var r = eski.getBoundingClientRect(), s=b.getBoundingClientRect();
    cancelAnimationFrame(kap._cip);
    kap._cip = requestAnimationFrame(function () {
      var yeni = $(sel,kap);
      if (!yeni) return;
      clearTimeout(yeni._kay);
      yeni.style.setProperty('--kay', (r.left+r.width/2-s.left-s.width/2)+'px');
      yeni.classList.add('kay');
      yeni._kay=setTimeout(function () { yeni.classList.remove('kay'); },uzun);
    });
  },true);

  E.oyHareket = function (kap) {
    cancelAnimationFrame(kap._oy);
    var secenek=hepsi('.ist-s b',kap), bas=performance.now();
    secenek.forEach(function (b) {
      if (b._hedef==null) b._hedef=+b.textContent.slice(1);
    });
    function say(t) {
      var p=az.matches?1:Math.min(1,Math.max(0,(t-bas)/uzun));
      secenek.forEach(function (b) {
        var metin='%'+Math.round(b._hedef*p);
        if (b.textContent!==metin) b.textContent=metin;
      });
      if (p<1 && kap.isConnected) kap._oy=requestAnimationFrame(say);
    }
    kap._oy=requestAnimationFrame(say);
  };
  var goruldu = new Set();
  E.hareketSifirla = function () {
    durdur(); birak({type:'touchcancel'}); goruldu.clear();
    cek=null;
  };
  E.ilkListe = function (kap, ad) {
    if (!kap || goruldu.has(ad)) return;
    var liste = hepsi('.kelam,.ders,.sohbet-satir,.bl-k,.rv-satir,.kisi-satir,.okuma>h3,.okuma>p',kap);
    if (!liste.length) return;
    if (goruldu.size>=256) goruldu.delete(goruldu.values().next().value);
    goruldu.add(ad);
    liste.slice(0,6).forEach(E.belir);
  };
})(window.E);

(function (E) {
  'use strict';
  var $=E.$, az=matchMedia('(prefers-reduced-motion: reduce)');
  // Hız px/ms, konum px. Tek yay hem sürüklemeyi hem genişlemeyi taşır.
  E.yay = function (el,x,hedef,hiz,stil,son,kenar) {
    if (el._yay) cancelAnimationFrame(el._yay);
    var v=(hiz||0)*1000, t=performance.now(), bas=t;
    function adim(simdi) {
      var dt=Math.max(0,Math.min(.032,(simdi-t)/1000)); t=simdi;
      v+=((hedef-x)*320-v*31)*dt; x+=v*dt;
      if (az.matches || simdi-bas>600 || kenar && x>=kenar || Math.abs(x-hedef)<.35 && Math.abs(v)<10) {
        el._yay=0; stil(hedef); if (son) son(); return;
      }
      stil(x); el._yay=requestAnimationFrame(adim);
    }
    el._yay=requestAnimationFrame(adim);
  };
  var kuyruk=[], yeni=[], aktif, hap, saat, sonImza, ertelenen, dokun;
  function ilk(k) { return (k.isim||'Yoldaş').split(' ')[0]; }
  // Logodan kopan kandil damlası düşer, konunca yaylanarak açılır; yazı, avatar ve simge arkasından gelir.
  // Kapanırken toplanır ve logoya geri döner. Metin ölçeklenmez.
  function damla(el, geri, once) {
    if (once) el.style.minWidth='';
    var r=el.getBoundingClientRect(), ay=$('.marka svg'), m=ay && ay.getBoundingClientRect();
    var daral=once && once>r.width && !az.matches, en=daral ? once : r.width, simdi=getComputedStyle(el);
    var dx=m ? m.left+m.width/2-r.left-r.width/2 : 0, dy=(m ? m.top+m.height/2 : r.top-14)-el.offsetTop-r.height/2;
    function sinir(g,b) { return 'inset('+(r.height-b)/2+'px '+(en-g)/2+'px round 999px)'; }
    function oyna(x,k,sure,gec) {
      if (!x || !x.animate) return;
      if (x._belir) x._belir.cancel();
      x._belir=x.animate(k,{duration:sure,delay:gec||0,easing:'cubic-bezier(.2,.8,.3,1)',fill:geri?'both':'backwards'});
    }
    var tam=sinir(r.width,r.height), yer='translate('+dx+'px,'+dy+'px)', zemin=simdi.backgroundColor, kandil=simdi.getPropertyValue('--kandil').trim(), yol, sure;
    if (az.matches) { yol=[{opacity:geri?1:0},{opacity:geri?0:1}]; sure=100; }
    else if (geri) {
      sure=400; yol=[{transform:simdi.transform,clipPath:simdi.clipPath==='none'?tam:simdi.clipPath,backgroundColor:zemin,easing:'cubic-bezier(.4,0,.7,1)'},
        {offset:.5,transform:'translate(0,2px)',clipPath:sinir(15,15),backgroundColor:kandil,easing:'cubic-bezier(.3,0,.2,1)'},
        {transform:yer+' scale(.5)',clipPath:sinir(12,12),backgroundColor:kandil}];
    } else if (once) { sure=260; yol=[{clipPath:sinir(once,r.height)},{clipPath:tam}]; }
    else {
      sure=720; yol=[
        {offset:0,transform:yer+' scale(.3)',clipPath:sinir(14,14),backgroundColor:kandil,easing:'cubic-bezier(.3,0,.4,1)'},
        {offset:.13,transform:yer+' scale(1.1)',clipPath:sinir(14,14),backgroundColor:kandil,easing:'cubic-bezier(.55,.05,.9,.6)'},
        {offset:.31,transform:'translate('+dx*.06+'px,2px) scale(.84,1.24)',clipPath:sinir(13,16),backgroundColor:kandil,easing:'ease-out'},
        {offset:.38,transform:'translate(0,3px)',clipPath:sinir(38,9),backgroundColor:kandil,easing:'cubic-bezier(.2,.75,.3,1)'},
        {offset:.66,transform:'scale(1.018,.98)',clipPath:tam,backgroundColor:zemin,easing:'ease-in-out'},
        {offset:.83,transform:'scale(.996,1.008)',clipPath:tam,backgroundColor:zemin,easing:'ease-in-out'},
        {offset:1,transform:'none',clipPath:tam,backgroundColor:zemin}];
    }
    if (el._damla) el._damla.cancel();
    if (!el.animate) { if (geri) el.remove(); return; }
    if (daral) el.style.minWidth=once+'px';
    el._damla=el.animate(yol,{duration:sure,easing:once?'cubic-bezier(.2,.9,.25,1.12)':'linear',fill:geri||daral?'both':'backwards'});
    if (geri) el._damla.onfinish=()=>el.remove();
    else if (daral) el._damla.onfinish=o=>{ if (el._damla===o.target) { el.style.minWidth=''; o.target.cancel(); } };
    if (az.matches) return;
    if (geri) { Array.from(el.children).forEach(x=>oyna(x,[{opacity:1},{opacity:0}],110)); return; }
    var gec=once?40:360;
    E.$$('.yk-av>.avatar',el).forEach((x,i)=>oyna(x,[{transform:'scale(0) rotate(-40deg)'},{offset:.6,transform:'scale(1.16) rotate(4deg)'},{transform:'none'}],420,gec+i*70));
    oyna($('b',el),[{opacity:0,transform:'translateX(-14px)'},{opacity:1,transform:'none'}],300,gec+60);
    oyna($('small',el),[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],280,gec+170);
    oyna($('.yk-tur',el),[{transform:'scale(0) rotate(-45deg)'},{offset:.6,transform:'scale(1.15) rotate(4deg)'},{transform:'none'}],320,gec+260);
  }
  function bitir(kapat) {
    if (aktif && aktif.tur==='sura' && kapat) {
      E.veri.kapatilan=yeni.map(k=>k.id).join(); yeni=[];
    }
    if(hap && hap._cevap){ hap.remove(); hap=null; }
    aktif=null; sonImza=null; clearTimeout(saat); ciz();
  }
  function ciz() {
    if (E.tercih('bildirim')==='0') {
      kuyruk=[];
      if (aktif && aktif.tur!=='sura') aktif=null;
    }
    var engel=document.hidden || E.katmanlar.length || $('.muhurlu,.emn,.cekmece') ||
      !$('#kabuk') || $('#kabuk').hidden || !!document.activeElement && document.activeElement.matches('input,textarea');
    var sura=E.ekran==='sura' && !E.yigin.length;
    var sekme=$('#alt button');
    if (sekme) sekme.classList.toggle('haber',!!yeni.length && !sura);
    if (hap && hap._cevap && !E.katmanlar.length) return;     // yarım cevap, uygulama arkaya alınsa da durur
    if (engel) {
      if (hap) hap.remove();
      dokun=null;
      hap=null; clearTimeout(saat); sonImza=null; return;
    }
    if (!aktif || aktif.tur==='sura') aktif=kuyruk.shift() || (sura && yeni.length ? {tur:'sura'} : null);
    if (!aktif) {
      if (!hap) return;
      var eski=hap; if (eski._yay) cancelAnimationFrame(eski._yay); hap=null; sonImza=null;
      eski.inert=true;
      dokun=null; damla(eski,true);
      setTimeout(function () {
        if (hap) { eski.remove(); return; }
        eski.remove();
        var ay=$('.marka svg');
        if (ay) { ay.classList.add('yanik'); setTimeout(()=>ay.classList.remove('yanik'),620); }
      },az.matches?100:400);
      return;
    }
    var haber=aktif, akis=haber.tur==='sura';
    var kisiler=akis?yeni.map(k=>k.nakleden||k.yazar||{}):haber.kisiler;
    var n=kisiler.length, ad=ilk(kisiler[0]);
    var yazi=akis?(n>2?n+' yeni kelam':ad+(n===2?' ve '+ilk(kisiler[1]):'')+' yeni kelam yazdı'):
      ad+(n>1?' ve '+(n-1)+' yoldaş':'')+(haber.yazi?' '+haber.yazi:'');
    var imza=JSON.stringify([yazi,haber.ozet,kisiler.slice(0,3)]);
    if (imza===sonImza && hap) return;
    sonImza=imza;
    var once=hap && hap.offsetWidth;
    if (!hap) {
      E.$$(".yk-hap[inert]").forEach(x=>x.remove());
      hap=document.createElement('button'); hap.className='yk-hap'; hap.setAttribute('aria-live','polite');
      $('#uyg').appendChild(hap);
      var marka=$('.marka svg');
      if(marka){ marka.classList.add('yanik');setTimeout(()=>marka.classList.remove('yanik'),620); }
      hap.onclick=function () {
        if(this._cevap) return;
        var kaynak=this.getBoundingClientRect();
        var h=aktif; if (!h) return;
        if (h.tur==='sura') {
          var l=yeni; yeni=[]; E._suraListe.kabul(l);
          $('#govde').scrollTo({top:0,behavior:az.matches?'auto':'smooth'});
        } else if (h.tur==='mesaj') {
          E.sohbetSayfa(h.kisiler[0]);
          var sayfa=E.yigin[E.yigin.length-1].el;
          if(sayfa.animate && !az.matches){
            if(sayfa._gecis) sayfa._gecis.cancel();
            sayfa._gecis=sayfa.animate([{clipPath:'inset('+kaynak.top+'px '+kaynak.left+'px '+(E.boy()-kaynak.bottom)+'px '+kaynak.left+'px round 32px)'},{clipPath:'inset(0px round 0px)'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});
          }
        }
        else if (h.id) E.kelamSayfa(h.id);
        else if (h.kisiler[0].kunye) E.yoldasSayfa(h.kisiler[0].kunye);
        else E.is.bildirimler();
        bitir(false);
      };
      hap.ontouchcancel=()=>{ dokun=null; if (hap) hap.style.transform=''; };
      hap.ontouchstart=o=>{ if (!hap || hap._cevap) return; if (o.touches.length!==1) return hap.ontouchcancel(); clearTimeout(saat); dokun={y:o.touches[0].clientY,t:performance.now(),d:0}; };   // parmak üstündeyken süre dolmasın
      hap.ontouchmove=o=>{
        if (!dokun || !hap) return;
        dokun.d=Math.min(aktif.tur==='mesaj'?70:0,o.touches[0].clientY-dokun.y);
        hap.style.transform='translateY('+dokun.d+'px)';
      };
      hap.ontouchend=function () {
        if (!dokun || !hap) return;
        var v=dokun.d/Math.max(1,performance.now()-dokun.t);
        if (dokun.d>38 && aktif.tur==='mesaj') {
          this.style.transform=''; cevapAc(this,aktif); dokun=null; return;
        }
        if (dokun.d+v*80 < -28) bitir(true);
        else {
          if (dokun.d) E.yay(this,dokun.d,0,v,x=>this.style.transform='translateY('+x+'px)');
          if (aktif && aktif.tur!=='sura') { clearTimeout(saat); saat=setTimeout(()=>bitir(false),2500); }
        }
        dokun=null;
      };
    }
    var im=akis?null:haber.tur==='mesaj'?'message-text':(E.bilSimge[haber.tur]||[])[0];
    hap.className='yk-hap'+(akis?'':' t-'+haber.tur);
    hap.innerHTML='<span class="yk-av">'+kisiler.slice(0,3).map(k=>k.avatar_yol?E.avatar(k):'<span class="avatar">'+E.esc(ilk(k).slice(0,1))+'</span>').join('')+(im?'<i class="yk-tur">'+E.ikon(im)+'</i>':'')+'</span><b>'+E.esc(yazi)+(haber.ozet?'<small>'+E.esc(haber.ozet)+'</small>':'')+'</b>';
    damla(hap,false,once);
    hap.insertAdjacentHTML('beforeend','<i class="iz-isik'+(once?' cabuk':'')+'"></i>');
    clearTimeout(saat);
    if (!akis) saat=setTimeout(()=>bitir(false),4500);
  }
  function cevapAc(el,h){
    clearTimeout(saat); el._cevap=true;
    var hesap=E.veri;
    el.insertAdjacentHTML('beforeend','<form><input aria-label="Cevapla" placeholder="Cevapla" maxlength="2000"><button aria-label="Gönder">'+E.ikon('send')+'</button></form>');
    var f=el.lastChild, alan=f.firstChild;
    alan.focus({preventScroll:true});
    f.onsubmit=function(o){
      o.preventDefault();
      var m=alan.value.trim();
      if(!m || f.hidden) return;
      f.hidden=true; $('b',el).textContent=m;
      if (el._yazi!==m) { el._yazi=m; el._an=E.anahtar(); }     // yanıt kaybolursa aynı söz iki kez gitmesin
      E.rpc('mesaj_gonder',{p_alici:h.kisiler[0].id,p_icerik:m,p_anahtar:el._an}).then(function(){
        if(hesap!==E.veri || hap!==el) return;
        $('b',el).textContent='Gönderildi'; saat=setTimeout(()=>bitir(false),900);
      }).catch(function(){
        if(hap!==el) return;
        f.hidden=false; $('b',el).textContent='Gönderilemedi, tekrar dene'; alan.focus();
      });
    };
  }
  E.fener={
    kapat:function () {
      if (!hap || !aktif) return false;
      bitir(true); return true;
    },
    guncelle:function () { if (!hap && !aktif && !yeni.length && !kuyruk.length) return; cancelAnimationFrame(ertelenen); ertelenen=requestAnimationFrame(ciz); },
    temizle:function () { clearTimeout(saat); kuyruk=[]; yeni=[]; aktif=hap=sonImza=null; E.$$('.yk-hap').forEach(x=>x.remove()); },
    kelam:function (l) {
      yeni=l.map(k=>k.id).join()===E.veri.kapatilan?[]:l;
      ciz();
    },
    haber:async function (tur,k,yazi,ozet,id) {
      var hesap=E.veri;
      if (!k || !k.id || E.tercih('bildirim')==='0' || E.misafir) return;
      try {
        var d=await E.rpcTek('engel_durumu',{p_kisi:k.id});
        if (hesap!==E.veri || d && (['sessiz','engel'].includes(d.ben)||d.o==='engel')) return;
      } catch (_) { return; }
      var ust=E.yigin[E.yigin.length-1];
      if (tur==='mesaj' && ust && ust.kisiId===k.id) return;
      var ayni=h=>h && h.tur===tur && (tur!=='mesaj'||h.kisiler[0].id===k.id);
      var h=ayni(aktif)?aktif:kuyruk.find(ayni);
      if (!h) { h={tur:tur,kisiler:[k],yazi:yazi,id:id}; kuyruk.push(h); }
      else if (!h.kisiler.some(x=>x.id===k.id)) h.kisiler.push(k);
      h.ozet=ozet; sonImza=null; ciz();
    }
  };
  ['focusin','focusout','visibilitychange'].forEach(ad=>document.addEventListener(ad,E.fener.guncelle));
  // Karşıdaki yazarken açık sohbette üç nokta belirir (balonu js/sohbet.js çizer)
  E.yaziyor=function (id,acik) {
    E.yigin.forEach(function (t) { if (t.kisiId===id && t.yaziyor) t.yaziyor(!!acik); });
  };
  // Yalnız iki tarafın girebildiği özel kanal; yazının kendisi gitmez, yalnız "yazıyor" haberi gider.
  E.yaziyorKanal=function (id) {
    if (!E.ben || E.misafir) return;
    var ben=E.ben.id, hesap=E.veri, kanal=null, hazir=false, girdi=false, bitti=false, acikti=false, son=0, timer;
    function gonder(acik) { if (hazir && kanal) try { Promise.resolve(kanal.send({type:'broadcast',event:'yaziyor',payload:{id:ben,acik:acik}})).catch(function () {}); } catch (_) {} }
    function kaldir() { var k=kanal; kanal=null; hazir=false; if (k) try { E.sb.removeChannel(k); } catch (_) {} }
    function kur() {
      if (bitti || hesap!==E.veri) return;
      try {
        kanal=E.sb.channel('yaziyor:'+[ben,id].sort().join(':'),{config:{private:true}}).on('broadcast',{event:'yaziyor'},function (o) {
          if (bitti || !o.payload || o.payload.id!==id) return;
          clearTimeout(timer);
          if (o.payload.acik) E.yaziyor(id,true);
          // Gönderince önce "durdu" haberi gelir; balon mesajın yerini almasını biraz bekler.
          timer=setTimeout(function () { E.yaziyor(id,false); },o.payload.acik?5000:1200);
        }).subscribe(function (d) {
          hazir=d==='SUBSCRIBED'; if (hazir) { girdi=true; if (acikti) { son=Date.now(); gonder(true); } }
          else if (d==='CHANNEL_ERROR' && !girdi) setTimeout(kaldir,0);   // sunucu izin vermiyor: ısrar etme
        });
      } catch (_) { kanal=null; }
    }
    var izin=E.sb.realtime && E.sb.realtime.setAuth ? E.sb.realtime.setAuth() : null;
    if (izin && izin.then) izin.then(kur,kur); else kur();
    return function (acik,kapat) {
      if (acik ? Date.now()-son>2500 : acikti) { son=acik&&hazir?Date.now():0; acikti=acik; gonder(acik); }
      if (kapat) { bitti=true; clearTimeout(timer); kaldir(); }
    };
  };
})(window.E);

(function (E) {
  'use strict';
  var bas, engel, sure;
  function iptal() { clearTimeout(sure); bas=null; }
  document.addEventListener('touchstart',function (o) {
    iptal();
    if (o.touches.length!==1 || E.misafir || o.target.closest('input,textarea,button,video,.km,.etiket')) return;
    var el=o.target.closest('.kelam');
    if (!el) return;
    bas=o.touches[0];
    sure=setTimeout(function () {
      if (!bas || !el.isConnected || !window.getSelection().isCollapsed) return;
      var menu=E.$('[data-is="kelam-menu"]',el) || E.$('[data-is="kelam-menu-ust"]',el.closest('.sayfa'));
      if (!menu) return;
      menu.click();
      E.dokun('orta'); engel=el; setTimeout(()=>{engel=null;},700);
    },420);
  },{passive:true});
  document.addEventListener('touchmove',function (o) {
    if (bas && Math.hypot(o.touches[0].clientX-bas.clientX,o.touches[0].clientY-bas.clientY)>8) iptal();
  },{passive:true});
  ['touchcancel','touchend'].forEach(ad=>document.addEventListener(ad,iptal,{passive:true}));
  document.addEventListener('click',function (o) {
    if (engel && engel.contains(o.target)) { o.stopImmediatePropagation(); o.preventDefault(); engel=null; }
  },true);

  E.fotograf=function (p,kaynak,git) {
    var img=E.$('img',p), az=matchMedia('(prefers-reduced-motion: reduce)').matches, sar=p.parentNode, perde=sar.firstElementChild;
    var z=1,x=0,y=0,a,b,olcek,mesafe,son=0,tik,iki,degisti=false;
    function goster() { img.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'; }
    function ara(eski) {
      if (img.animate && !az) img.animate([{transform:eski},{transform:img.style.transform||'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
    // Küçük resmin ekrandaki yeri, büyük resmin ölçüsüyle: kırpılmış köşeler de aynen eşleşir
    function kucuk() {
      var h=kaynak.isConnected && !degisti && (kaynak.matches('img')?kaynak:E.$('img',kaynak)||kaynak), r=h && h.getBoundingClientRect(), g=img.offsetWidth, u=img.offsetHeight;
      if (!r || r.width<8 || !g || !u || r.bottom<40 || r.top>E.boy()-40) return null;
      var k=Math.max(r.width/g,r.height/u), kx=Math.max(0,(g-r.width/k)/2), ky=Math.max(0,(u-r.height/k)/2), kose=parseFloat(getComputedStyle(kaynak).borderTopLeftRadius)||12;
      return {transform:'translate('+(r.x+r.width/2-innerWidth/2)+'px,'+(r.y+r.height/2-E.boy()/2)+'px) scale('+k+')', clipPath:'inset('+ky+'px '+kx+'px round '+kose/k+'px)'};
    }
    var TAM='inset(0px 0px round 0px)', EGRI='cubic-bezier(.2,.8,.2,1)';
    function ac() { var k=!az && img.animate && kucuk(); if (k) img.animate([k,{transform:'none',clipPath:TAM}],{duration:280,easing:EGRI}); }
    if (img.complete && img.naturalWidth) ac(); else img.addEventListener('load',ac,{once:true});
    sar._foto=function (bitir) {
      clearTimeout(tik); a=null; if (!img.animate) { bitir(); return; }
      var k=z===1 && kucuk(), t=getComputedStyle(img).transform;
      var an=img.animate([{transform:t,clipPath:TAM,opacity:1}, k ? Object.assign({opacity:1},k) : {transform:(t==='none'?'':t)+' translateY(40px) scale(.86)',clipPath:TAM,opacity:0}],{duration:k?260:190,easing:EGRI,fill:'both'});
      an.onfinish=an.oncancel=bitir;
    };
    // Yana kaydırınca: giden resim çıkarken yenisi yanından girer
    function degistir(yon) {
      if (sar.inert) return false;
      var eski=img.style.transform||'none', kopya=img.cloneNode();
      if (!git(yon)) return false;
      degisti=true; z=1; x=y=0; img.style.transform='';
      if (az || !img.animate) return true;
      kopya.className='izle-giden'; img.after(kopya);
      kopya.animate([{transform:eski},{transform:'translateX('+(-yon*104)+'vw)'}],{duration:280,easing:EGRI,fill:'both'}).onfinish=function () { kopya.remove(); };
      img.animate([{transform:'translateX('+yon*104+'vw)'},{transform:'none'}],{duration:280,easing:EGRI});
      return true;
    }
    function kes2(e) { if (e._gecis) { e._gecis.cancel(); e._gecis=null; } }
    function uzak(l) { return Math.hypot(l[0].clientX-l[1].clientX,l[0].clientY-l[1].clientY); }
    p.addEventListener('touchstart',function (o) {
      if (o.target.closest('button')) return;
      var l=o.touches;
      iki=l.length===2; a=l[0].clientX-x; b=l[0].clientY-y;
      if (iki) { clearTimeout(tik); mesafe=uzak(l); olcek=z; }
    },{passive:true});
    p.addEventListener('touchmove',function (o) {
      if (a==null) return;
      var l=o.touches;
      if (iki && l.length===2) z=Math.max(1,Math.min(5,olcek*uzak(l)/Math.max(1,mesafe)));
      else if (!iki) { x=l[0].clientX-a; y=l[0].clientY-b; if (z===1 && Math.abs(x)+Math.abs(y)>8) clearTimeout(tik); }
      if (z===1 && !iki) { kes2(perde); perde.style.opacity=Math.abs(y)>Math.abs(x) ? Math.max(.25,1-Math.abs(y)/520) : 1; }
      goster();
    },{passive:true});
    p.addEventListener('touchend',function (o) {
      if (a==null || o.touches.length) return;
      a=null;
      if (iki || z>1) { perde.style.opacity=''; if (z<=1.02 && (x || y || z!==1)) { var e0=img.style.transform; z=1; x=y=0; goster(); ara(e0); } return; }
      var eski=img.style.transform;
      if (Math.abs(y)>90 && Math.abs(y)>Math.abs(x) && sar===E.katmanlar[E.katmanlar.length-1]) { E.katmanKapat(); return; }
      perde.style.opacity='';
      if (Math.abs(x)>55 && Math.abs(x)>Math.abs(y) && degistir(x<0?1:-1)) return;
      x=y=0; goster(); ara(eski);
    });
    p.addEventListener('touchcancel',function () { if (a==null) return; a=null; perde.style.opacity=''; if (z===1 && !sar.inert) { var e=img.style.transform; x=y=0; goster(); ara(e); } });
    img.onclick=function (o) {
      clearTimeout(tik); if (sar.inert) return;
      if (Date.now()-son<300) {
        var eski=img.style.transform; z=z===1?2.5:1; x=y=0; goster(); ara(eski); son=0;
      } else { son=Date.now(); if (z===1) tik=setTimeout(()=>degistir(o.clientX>innerWidth/2?1:-1),310); }
    };
  };
})(window.E);

(function(E){
  var kok=document.documentElement, son=0, kopru=false, vv=window.visualViewport, acik=0, enEn=innerWidth, enBoy=innerHeight, boylar={};
  // Klavye telefonda pencereyi kısaltır: yazı alanı seçiliyken pencere kısaldıysa klavye açıktır (alt çubuk gizlenir)
  function yazilan(){ var a=document.activeElement; return a&&a.matches&&a.matches('input,textarea')?a:null; }
  function klavyeBak(){
    if(innerWidth!==enEn){ boylar[enEn]=enBoy; enEn=innerWidth; enBoy=boylar[enEn]||0; }     // tablet dönünce eski boy klavye sanılmasın
    enBoy=Math.max(enBoy,innerHeight);
    var v=acik>0||(innerHeight<enBoy-120&&!!yazilan());
    kok.classList.toggle('klavyeli',v); return v;
  }
  window.E_klavye=function(y,sure,asama){
    kopru=true; uygula(y,sure,asama);
  };
  function uygula(y,sure,asama){
    y=Math.max(0,Number(y)||0);
    acik=y; klavyeBak();
    kok.style.setProperty('--klavye',y+'px');
    E.$$('.sayfa>.yaz,.sayfa>.yaz-kap').forEach(function(b){
      if(asama==='basla'){
        b.style.transition='transform '+(+sure||0)+'ms cubic-bezier(.2,.8,.2,1)';
        b.style.transform='translateY(calc('+son+'px - var(--klavye)))';
      } else {
        b.style.transition='none'; b.style.transform='';
        b.style.marginBottom=y+'px';
      }
    });
    if(asama==='bitti') son=y;
  }
  if(vv) vv.addEventListener('resize',function(){
    if(!kopru) uygula(Math.max(0,innerHeight-vv.height-vv.offsetTop),0,'bitti');
  });
  // Klavye açıkken yazılan alan görünür kalsın; sığıyorsa altındaki ana düğme de görünsün.
  // Yalnız alanın kaydığı kutu oynatılır, sayfanın kendisi yerinden oynamaz.
  function odakGoster(){
    var a=yazilan(), k=a&&a.parentElement;
    if(!klavyeBak()||!k) return;
    while(k&&k!==document.body&&!(k.scrollHeight>k.clientHeight+1&&/auto|scroll/.test(getComputedStyle(k).overflowY))) k=k.parentElement;
    if(!k||k===document.body) return;
    var r=a.getBoundingClientRect(), q=k.getBoundingClientRect(), ust=Math.max(0,q.top)+10, alt=Math.min(innerHeight,q.bottom)-12;
    var git=r.bottom>alt?Math.min(r.bottom-alt,r.top-ust):r.top<ust?r.top-ust:0;
    var d=[].filter.call(k.querySelectorAll('.dolu,.dugme,.genis'),function(b){ return b.offsetParent&&a.compareDocumentPosition(b)&4; })[0];
    var f=d?d.getBoundingClientRect().bottom-alt:0;
    if(f>git&&f<=r.top-ust) git=f;
    if(git) k.scrollTop+=git;
  }
  addEventListener('resize',odakGoster);
  document.addEventListener('focusin',function(){ if(innerHeight<enBoy-120) setTimeout(odakGoster,60); });
  document.addEventListener('focusout',function(){ if(innerHeight<enBoy-120) setTimeout(klavyeBak,60); });
  document.addEventListener('input',function(o){
    var t=o.target;
    if(t.matches('.yaz textarea')) t.parentNode.dataset.yazi=t.value;
  });
})(window.E);

// Çekmece: menü soldan süzülür, ana ekran yerinde kalır. Tek değer (yer, px) hepsini sürer;
// parmak, yay ve geri tuşu aynı değeri paylaştığı için hareket her an yarıda yakalanabilir.
(function (E) {
  'use strict';
  var $ = E.$;
  var yer = 0, en = 0, kapaniyor = false, iz = null, suren = null, kabuk, menu, perde;
  function kok() { return $('#cekmece-kok'); }
  function yaz(x) {
    yer = x = Math.max(0, Math.min(en, x));      // kenardan hiç taşmaz
    menu.style.transform = 'translateX(' + (x - en) + 'px)';
    perde.style.opacity = en ? x / en : 0;
  }
  function hazirla() {
    if (kok().firstChild) return;
    E.cekmeceCiz();
    kabuk = $('#kabuk'); menu = $('.cekmece', kok()); perde = $('.perde', kok());
    en = menu.offsetWidth;
    yaz(0);
    E.fener.guncelle();
  }
  function topla() {
    sil();
    kok().replaceChildren();
    if (kabuk) kabuk.inert = false;
    yer = 0; kapaniyor = false; iz = null;
    E.fener.guncelle();
  }
  function git(acik, hiz) {
    kapaniyor = !acik;
    kabuk.inert = acik; if (E.katIste) E.katIste();
    sil();
    if (!menu.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { yaz(acik ? en : 0); if (!acik) topla(); return; }
    var l = E.yayYolu(yer, acik ? en : 0, hiz || 0, en), ayar = { duration: (l.length - 1) * 1000 / 60, easing: 'linear', fill: 'both' };
    var m = menu.animate(l.map(function (x) { return { transform: 'translateX(' + (x - en).toFixed(2) + 'px)' }; }), ayar);
    var k = perde.animate(l.map(function (x) { return { opacity: (x / en).toFixed(4) }; }), ayar);
    var bu = suren = { m: m, k: k, saat: setTimeout(son, ayar.duration + 400) };
    function son() { if (suren !== bu) return; sil(); yaz(acik ? en : 0); if (!acik) topla(); }
    m.onfinish = son;
  }
  // Süren hareketi olduğu yerde bırakır
  function sil() { var a = suren; suren = null; if (a) { clearTimeout(a.saat); a.m.cancel(); a.k.cancel(); } }
  function yakala() { if (!suren) return; var x = menu.getBoundingClientRect().left + en; sil(); yaz(x); }
  E.cekmeceKapaniyor = function () { return kapaniyor; };
  E.cekmeceAc = function () {
    if (iz) return;
    hazirla(); yakala();
    git(true, 0);
  };
  E.cekmeceKapat = function (aninda) {
    if (!kok() || !kok().firstChild) return;
    if (aninda === true) { topla(); return; }
    if (!kapaniyor) { yakala(); git(false, 0); }
  };

  function kay(o) {
    if (!iz) return;
    if (o.touches.length !== 1) { birak(o); return; }
    var p = o.touches[0], dx = p.clientX - iz.x, dy = p.clientY - iz.y;
    if (!iz.basla) {
      if (E.secimAcik && E.secimAcik()) { birak(o); return; }
      if (Math.abs(dx) + Math.abs(dy) < 12) return;
      if (Math.abs(dx) < Math.abs(dy) * 2 || (!iz.acik && dx < 0)) { birak(o); return; }
      iz.basla = true; var pay = dx > 0 ? 12 : -12; iz.x += pay; dx -= pay;      // yalnız eşik düşülür: yavaş telefonda menü parmağın gerisinde kalmaz
      hazirla();
      yakala();
      iz.bas = iz.son = yer; iz.hiz = 0; iz.t = performance.now(); kapaniyor = false;
    }
    if (o.cancelable) o.preventDefault();      // yatay hareketi zaten touch-action uygulamaya bırakır
    var simdi = performance.now(), x = iz.bas + dx;
    x = Math.max(0, Math.min(en, x));
    if (simdi - iz.t > 0) iz.hiz = iz.hiz * .6 + (x - iz.son) / (simdi - iz.t) * .4;
    iz.t = simdi; iz.son = x;
    if (!iz.kare) iz.kare = requestAnimationFrame(function () { if (iz) { iz.kare = 0; yaz(iz.son); } });
  }
  function birak(o) {
    document.removeEventListener('touchmove', kay);
    var a = iz; iz = null;
    if (!a || !a.basla || !kok().firstChild) return;
    if (a.kare) cancelAnimationFrame(a.kare);
    yaz(a.son);
    var hiz = performance.now() - a.t > 80 ? 0 : a.hiz;
    var acik = o.type !== 'touchcancel' && a.son + hiz * 160 > en * .5;
    git(acik, hiz);
  }
  document.addEventListener('touchstart', function (o) {
    if (iz || o.touches.length !== 1 || !E.ben || E.misafir || E.katmanlar.length || E.yigin.length || $('.muhurlu,.emn') || E.secimAcik && E.secimAcik()) return;
    var acik = !!kok().firstChild, k = $('#kabuk');
    if (k.hidden || (!acik && (!k.contains(o.target) || (o.target.closest('input,textarea,video,.cipler,.sekmeler,.km,.alt') || E.yanaKayar(o.target))))) return;
    var p = o.touches[0];
    iz = { x: p.clientX, y: p.clientY, acik: acik, bas: yer, son: yer, t: performance.now(), hiz: 0 };
    document.addEventListener('touchmove', kay, { passive: false });
  }, { passive: true });
  document.addEventListener('touchend', birak);
  document.addEventListener('touchcancel', birak);
  addEventListener('resize', function () {
    if (!kok() || !kok().firstChild || iz) return;
    en = menu.offsetWidth; if (!kapaniyor && !suren) yaz(en);
  });
})(window.E);

// Telefonun üst ve alt çubuğu, ekranın o kenarındaki renge bürünür: koyu tanıtımda, kitap kapağında ya da perdede beyaz şerit kalmaz.
(function(E){
  if (!(window.Android && Android.cubuk)) return;
  var t=document.createElement('canvas').getContext('2d',{willReadFrequently:true}), bellek=new Map(), sonHal='', zaman=[];
  t.canvas.width=t.canvas.height=1;
  function coz(r) {
    if (!bellek.has(r)) { t.clearRect(0,0,1,1); t.fillStyle='rgba(0,0,0,0)'; t.fillStyle=r; t.fillRect(0,0,1,1); var d=t.getImageData(0,0,1,1).data; bellek.set(r,[d[0],d[1],d[2],d[3]/255]); }
    return bellek.get(r);
  }
  // İnce çizgi olarak çizilen zeminler (backgroundSize 100% 1px) renk sayılmaz
  // ustsuz: perde ve yan menü sayılmaz (onları kat() her karede ayrıca çizer)
  var tabanlar=['',''];
  function oku(y,altta,ustsuz) {
    var s=[0,0,0], kalan=1, ilk=null;
    function kat(r,op) { var k=coz(r), a=k[3]*op*kalan; if (a<.004) return; for (var i=0;i<3;i++) s[i]+=k[i]*a; kalan-=a; }
    function sonRenk(g) { var m=g.slice(g.lastIndexOf('gradient(')).match(/(rgba?|color|oklab)\([^()]*\)/g); return m && m[altta?m.length-1:0]; }
    document.elementsFromPoint(innerWidth/2,y).some(function (e) {
      if (ustsuz && e.closest('#cekmece-kok,#katman .perde')) return false;
      if (!ilk) ilk=e;
      var c=getComputedStyle(e), g=c.backgroundImage, o=+c.opacity;
      if (/gradient/.test(g) && /^(auto|cover|100% 100%)$/.test(c.backgroundSize) && !/^repeating/.test(g)) { var y1=sonRenk(g); if (y1) kat(y1,o); }
      kat(c.backgroundColor,o);
      return kalan<.02;
    });
    // Menü ya da pencere açıkken alttaki ekran dokunuşa kapalıdır ve burada görünmez: açılmadan önceki renk geçerli kalır
    var taban=tabanlar[+!!altta];
    if (ustsuz && taban && (E.katmanlar.length || E.$('#cekmece-kok').firstChild) && (!ilk || ilk.matches('#uyg,body,html'))) return taban;
    var r='#'+s.map(function (v) { return ('0'+Math.round(Math.min(255,v+(kalan>.02?kalan*255:0))).toString(16)).slice(-2); }).join(''); if (ustsuz) tabanlar[+!!altta]=r; return r;
  }
  // Hareketle gezinen telefonda (cubuk>0) ana ekran çizginin altından akar; sayfa ve pencerelerde o şerit kendi renklerine boyanır
  var cubuk=0, serit=document.createElement('div'), D=document.documentElement;
  serit.id='alt-serit'; document.body.appendChild(serit);
  window.E_cubuk=function (n) { n=Math.max(0,Math.round((+n||0)*100)/100); if (n===cubuk) return; cubuk=n; D.style.setProperty('--cubuk',n+'px'); E.cubukBak(); };
  function bak() { if (document.hidden) return; var y=innerHeight-cubuk-2, h=(kat?oku(1,false,true):oku(1))+','+oku(y,true,altKat())+(kat?','+oku1(8):'');
    if (cubuk) { var e=document.elementFromPoint(innerWidth/2,y), ana=!!(e && e.closest('#kabuk,#cekmece-kok,#sayfalar,#katman')); var once=serit.classList.contains('acik'); serit.style.transition=once?'':'opacity 140ms'; if (!ana) serit.style.backgroundColor=h.split(',')[1]; serit.classList.toggle('acik',!ana); }   // gizliyken eski rengi görünmesin
    if (h===sonHal) return; sonHal=h; h=h.split(','); try { if (kat) Android.cubuk(h[0],h[1],h[2]); else Android.cubuk(h[0],h[1]); } catch (x) { /* köprü yok */ } }
  // Yan menü ve karartma: hareket sürdüğü sürece her karede çubuğa da çizilir, bitince döngü durur
  var kat=!!Android.cubukKat, katSon='', katDon=0, ayni=0;
  function oku1(x) { var e=document.elementFromPoint(x,1), c=e&&e.closest('.cekmece'); if (c) return menuRenk(c); var k=karartma(), u=coz(oku(1,false,true)); return onalti([0,1,2].map(function (i) { return u[i]*(1-k[3])+k[i]*k[3]; })); }
  function onalti(l) { return '#'+l.slice(0,3).map(function (v) { return ('0'+Math.round(Math.max(0,Math.min(255,v))).toString(16)).slice(-2); }).join(''); }
  // Düğmeyle gezinen telefonda alttaki şerit de menüyle birlikte kararır; alttan çıkan pencerede şerit pencerenin rengini alır
  function altKat() { return kat && !cubuk && !E.$('#katman :is(.yaprak,.nesir,.izle)'); }
  var mr=null, mrAnahtar='';
  function menuRenk(c) {      // menünün en üst kenarındaki renk; tema değişene kadar bir kez okunur
    var a=D.dataset.tema+D.dataset.renk; if (mr && mrAnahtar===a) return mr;
    var b=c.firstElementChild, g=b?getComputedStyle(b):null, m=g&&g.backgroundImage.match(/(rgba?|color|oklab)\([^()]*\)/), r=coz(m?m[0]:g&&coz(g.backgroundColor)[3]>.9?g.backgroundColor:getComputedStyle(c).backgroundColor);
    mrAnahtar=a; return mr=onalti(r);
  }
  function karartma() {
    var r=[0,0,0], a=0;
    E.$$('#katman .perde,#cekmece-kok .perde').forEach(function (p) {
      var el=p.nextElementSibling; if (el && (el.matches('.nesir,.izle') || el.classList.contains('nesir-disk'))) return;      // tam ekran pencere çubuğa kendi rengini verir
      var c=getComputedStyle(p), k=coz(c.backgroundColor), o=k[3]*c.opacity, y=o+a*(1-o); if (y<.002) return;
      for (var i=0;i<3;i++) r[i]=(k[i]*o+r[i]*a*(1-o))/y; a=y;
    });
    return [r[0],r[1],r[2],a];
  }
  function katCiz() {
    katDon=0; var k=karartma(), c=E.$('#cekmece-kok .cekmece'), en=c?Math.max(0,c.getBoundingClientRect().right):0;
    var h=['#'+('0'+Math.round(k[3]*255).toString(16)).slice(-2)+onalti(k).slice(1,7),Math.round(en*10)/10,c?menuRenk(c):'#000000',c?onalti(coz(getComputedStyle(c).backgroundColor)):'#000000',altKat()], s=h.join();
    if (s!==katSon) { katSon=s; ayni=0; try { Android.cubukKat(h[0],h[1],h[2],h[3],h[4]); } catch (x) { /* köprü yok */ } } else ayni++;
    if (ayni<24 && !document.hidden) katDon=requestAnimationFrame(katCiz);
  }
  function katIste() { if (!kat) return; ayni=0; if (!katDon) katDon=requestAnimationFrame(katCiz); }
  if (kat) {
    E.katIste=katIste; var kh=E.katmanHareket; E.katmanHareket=function () { var r=kh.apply(this,arguments); katIste(); return r; };
    var kg=new MutationObserver(katIste); ['#katman','#cekmece-kok'].forEach(function (k) { var e=E.$(k); if (e) kg.observe(e,{childList:true}); });
    ['touchmove','touchend','touchcancel'].forEach(function (a) { document.addEventListener(a,function () { if (E.katmanlar.length || E.$('#cekmece-kok').firstChild) katIste(); },{passive:true}); });
    document.addEventListener('visibilitychange',katIste);
  }
  E.cubukBak=function () { zaman.forEach(clearTimeout); zaman=[30,190,430,1000,2200].map(function (n) { return setTimeout(bak,n); }); };
  var g=new MutationObserver(E.cubukBak);
  ['#uyg','#sayfalar','#katman','#cekmece-kok'].forEach(function (k) { var e=E.$(k); if (e) g.observe(e,{childList:true}); });
  ['#giris','#acilis','#kabuk'].forEach(function (k) { var e=E.$(k); if (e) g.observe(e,{childList:true,attributes:true,attributeFilter:['hidden','class']}); });
  g.observe(document.documentElement,{attributes:true,attributeFilter:['data-tema','data-renk','class']});
  g.observe(document.body,{attributes:true,attributeFilter:['class']});
  var bek; document.addEventListener('scroll',function () { clearTimeout(bek); bek=setTimeout(bak,90); },{capture:true,passive:true});
  addEventListener('resize',E.cubukBak); document.addEventListener('visibilitychange',E.cubukBak);
  if (Android.cubukBoy) try { E_cubuk(Android.cubukBoy()); } catch (x) { /* köprü yok */ }
  E.cubukBak();
})(window.E);
