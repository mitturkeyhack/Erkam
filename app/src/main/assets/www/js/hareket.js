(function (E) {
  'use strict';
  var $ = E.$, hepsi = E.$$, az = matchMedia('(prefers-reduced-motion: reduce)');
  var yay = 'cubic-bezier(.2,.9,.25,1.12)', cik = 'cubic-bezier(.2,.8,.2,1)';
  var hizli = 140, orta = 260, uzun = 420;
  E.dokun = function (tur) {
    try {
      if (window.Android && Android.titret) Android.titret({ hafif: 8, orta: 16, basari: 26 }[tur]);
    } catch (e) { /* köprü isteğe bağlı */ }
  };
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
    E.dokun('orta');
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
  E.yeniBalon = function (ic, liste) {
    var eski = ic._mesajlar;
    ic._mesajlar = new Set(liste.map(function (m) { return m.id; }));
    return function () {
      if (!eski) return;
      var balon = hepsi('.balon', ic);
      liste.filter(m=>m.tur!=='sistem').forEach(function (m,i) {
        if (!eski.has(m.id) && balon[i]) E.balonHareket(balon[i],m.benden);
      });
    };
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
  E.ustGuncelle = function (g) {
    var c=g._ust, y=g.scrollTop;
    if (!c || c.ilk!==g.firstElementChild || !c.ust.isConnected || c.ekran!==g.dataset.ekran) {
      var baslik=$('.ust',g.parentNode);
      if (!baslik) return;
      var profil=g.parentNode.dataset.sayfa==='yoldas';
      c=g._ust={ilk:g.firstElementChild,ekran:g.dataset.ekran,ust:baslik,
        marka:$(profil?'.ad':'.marka',baslik), ortu:$('.ortu',g),
        ad:$('.profil-bas h3',g), baslik:$('.baslik h2',g)};
    }
    var ust=c.ust, marka=c.marka;
    if (ust._dar !== (y>24)) { ust._dar=y>24; ust.classList.toggle('daral',ust._dar); }
    var mesafe=Math.min(60,y*.36);
    if (c.ortu && !az.matches && c.son!==mesafe) {
      c.son=mesafe; c.ortu.style.transform='translateY('+mesafe+'px)';
    }
    if (marka) {
      var ad = c.ortu && y > 234 && c.ad;
      if (g.id==='govde' && y>64 && ['suffe','nizam','mesajlar','heybe'].includes(E.ekran)) ad=c.baslik;
      if (ad && !marka.classList.contains('isim')) {
        marka._logo = marka.innerHTML;
        marka.textContent = ad.textContent;
        marka.classList.add('isim'); E.belir(marka);
      } else if (ad && marka.textContent!==ad.textContent) marka.textContent=ad.textContent;
      else if (!ad && marka.classList.contains('isim')) {
        marka.innerHTML = marka._logo; marka.classList.remove('isim');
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
  function cikis(el,kok,yatay) {
    durdur();
    if (!yatay) kes(el.previousElementSibling);
    var hedef=yatay?innerWidth:el.offsetHeight;
    // Yarım kalan giriş ya da geri dönüşün ekrandaki konumundan sürdür.
    var r=el.getBoundingClientRect();
    var pos=Math.max(0,yatay?r.left:r.top-(innerHeight-hedef));
    var hiz=el._hiz||0;
    kok.inert=true;
    if (el.getAnimations) el.getAnimations().forEach(a=>a.cancel());
    function ciz(v) {
      pos=v;
      el.style.transform='translate'+(yatay?'X':'Y')+'('+v+'px)';
      if (!yatay && el.previousElementSibling) el.previousElementSibling.style.opacity=Math.max(0,1-v/hedef);
    }
    ciz(pos);
    function bitir() {
      kok.remove();
      if (kapanan===kontrol) durdur();
      if (E.videoSec) E.videoSec();
    }
    function sur() { E.yay(el,pos,hedef,hiz,ciz,bitir); }
    var kontrol={bas:function (o) {
      var p=o.touches[0], ilk=yatay?p.clientX:p.clientY;
      if (ilk<(yatay?pos:innerHeight-hedef+pos) || !kok.isConnected) return;
      kontrol.birak=birak;
      cancelAnimationFrame(el._yay);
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
        cancelAnimationFrame(kare);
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
    sur();
  }
  E.suruklemeIptal = function () {
    if (iz) birak({type:'touchcancel'});
  };
  E.sayfaHareket = function (el, kapat) {
    var alt = alttaki(), x = el._cek || 0;
    E.suruklemeIptal();
    if (!kapat) durdur();
    if (!kapat && $('.ic', el)) E.kaydir($('.ic', el));
    if (kapat && el._olcu) el._olcu.disconnect();
    if (!az.matches) {
      if (!kapat) el.insertAdjacentHTML('beforeend', '<div class="sayfa-golge"></div>');
      gecis($('.sayfa-golge', el), [{opacity:0}, {opacity:1-x}], orta, kapat);
      gecis(alt, [{transform:'none'},{transform:'translateX(-' + 12 * (1-x) + '%)'}], orta, kapat);
    }
    if (kapat && !az.matches) { cikis(el,el,true); return; }
    gecis(el, [{transform:'translateX(100%)'}, {transform:'translateX(' + x*100 + '%)'}], orta, kapat, kapat && kaldir(el));
  };
  E.katmanHareket = function (sar, kapat) {
    E.suruklemeIptal();
    if (!kapat) durdur();
    var el = sar.lastElementChild, yaz = el.matches('.nesir');
    if (!yaz && !el.matches('.yaprak')) { if (kapat) sar.remove(); return; }
    if (!kapat && !yaz) el.insertAdjacentHTML('afterbegin','<div class="tut"></div>');
    var r = yaz && $('#alt .orta i') && $('#alt .orta i').getBoundingClientRect();
    var konum = r ? (r.left + r.width/2) + 'px ' + (r.top + r.height/2) + 'px' : '50% 94%';
    var x = r ? r.left+r.width/2 : innerWidth/2, y = r ? r.top+r.height/2 : innerHeight*.94;
    var uzak = Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)));
    var kareler = yaz ? [{clipPath:'circle(25px at '+konum+')'}, {clipPath:'circle('+uzak+'px at '+konum+')'}] :
      [{transform:'translateY(101%)'}, {transform:el.style.transform || 'none'}];
    if (yaz && sade) kareler=[{opacity:0},{opacity:1}];
    if (yaz && !kapat) {
      sar._acilisBitis=performance.now()+uzun;
      // Perde alttaki sayfayı da korur. Erken başlayan uzun dokunuşu yut.
      sar.firstElementChild.onpointerdown=function (o) {
        sar._erken=o.timeStamp<sar._acilisBitis;
      };
      var boya = document.createElement('div');
      boya.className = 'nesir-boya';
      el.appendChild(boya);
      gecis(boya,[{opacity:1},{opacity:0}],orta,false,function () { boya.remove(); },100);
      hepsi('.nb,.nesir-ic,.araclar',el).forEach(function (parca) {
        gecis(parca,[{transform:'translateY(22px)',opacity:0},{transform:'none',opacity:1}],uzun,false,null,60);
      });
    }
    if (yaz && r && r.width) {
      gecis($('#alt .orta i'), [{transform:'none'}, {transform:'scale(1.45)',opacity:0}], orta, kapat);
    }
    if (kapat && !yaz && !az.matches) { cikis(el,sar,false); return; }
    gecis(sar.firstElementChild, [{opacity:0},{opacity:sar.firstElementChild.style.opacity || 1}], orta, kapat);
    gecis(el, kareler, kapat ? orta : uzun, kapat, kapat && kaldir(sar), 0, yaz ? 'cubic-bezier(.42,0,.58,1)' : kapat ? cik : yay);
  };

  // Yatay geri, tutamaç ve yenileme aynı anda tek bir hareketi sahiplenir.
  var iz, yenileniyor;
  document.addEventListener('touchstart', function (o) {
    if (iz) birak({type:'touchcancel'});
    if (o.touches.length !== 1 || $('.muhurlu') || $('#cekmece-kok').firstChild) return;
    var p = o.touches[0], el = o.target.closest('.yaprak'), tur;
    if (E.katmanlar.length) {
      if (!o.target.closest('.tut') || el.parentNode !== E.katmanlar[E.katmanlar.length-1]) return;
      tur = 'tut';
    } else if (E.yigin.length) {
      if (p.clientX > 24 || o.target.closest('input,textarea,video,.cipler')) return;
      el = alttaki(); tur = 'geri';
    } else {
      el = o.target.closest('#govde');
      if (!el || el.scrollTop > 0 || yenileniyor || !['sura','suffe','mesajlar'].includes(E.ekran)) return;
      tur = 'cek';
    }
    iz = {golge:tur==='geri' && $('.sayfa-golge',el),tur:tur, el:el, x:p.clientX, y:p.clientY, en:innerWidth, boy:el.clientHeight, ekran:E.ekran};
    document.addEventListener('touchmove',tasi,{passive:false});
  }, {passive:true});
  function tasi(o) {
    if (!iz) return;
    if (o.touches.length !== 1) { birak(o); return; }
    var p = o.touches[0], dx = p.clientX-iz.x, dy = p.clientY-iz.y, geri = iz.tur === 'geri';
    var d = geri ? dx : dy, el = iz.el;
    if (!iz.basla) {
      if (Math.abs(dx)+Math.abs(dy)<6) return;
      if (d <= Math.abs(geri ? dy : dx) || !o.cancelable || (iz.tur === 'cek' && el.scrollTop > 0)) { birak(o); return; }
      iz.basla = true;
      cancelAnimationFrame(el._yay); kes(el);
      if (geri) kes(iz.golge);
      if (iz.tur==='tut') kes(el.previousElementSibling);
    }
    if (o.cancelable) o.preventDefault();
    var an=performance.now();
    iz.hiz=iz.an ? (d-iz.ham)/Math.max(1,an-iz.an) : 0;
    iz.an=an; iz.ham=d; iz.d=Math.max(0,d);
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
        iz.alt.style.transform = 'translateX(' + (-12 * (1-el._cek)) + '%)';
        var golge = iz.golge;
        if (golge) golge.style.opacity = 1-el._cek;
      }
    } else if (iz.tur === 'tut') {
      el._dy=iz.d;
      el.style.transform = 'translateY('+iz.d+'px)';
      el.previousElementSibling.style.opacity = Math.max(0,1-iz.d/iz.boy);
    } else {
      if (!iz.simge) {
        iz.simge = document.createElement('div'); iz.simge.className = 'cek-isik';
        iz.simge.innerHTML = simge(); $('#kabuk').appendChild(iz.simge);
      }
      iz.simge.style.clipPath = 'inset('+Math.max(0,100-iz.d)+'% 0 0)';
      el.style.transform = 'translateY('+(iz.cek=iz.d*.55/(1+iz.d*.55/92))+'px)';
    }
  }
  function birak(o) {
    if (!iz) return;
    document.removeEventListener('touchmove',tasi);
    if (iz.kare) { cancelAnimationFrame(iz.kare); if (o.type==='touchend') cizIz(); }
    var a = iz; iz = null;
    if (!a.basla) return;
    if (a.alt) a.alt.style.transform = '';
    if (!a.el.isConnected || a.el.inert) { if (a.simge) a.simge.remove(); return; }
    var el = a.el, tamam = o.type === 'touchend' && !o.touches.length && el.isConnected;
    var hiz=performance.now()-a.an>90?0:a.hiz||0;
    var mesafe=a.d+hiz*90;
    el._hiz=hiz;
    if (a.tur === 'geri' && tamam && el === alttaki() && mesafe>a.en*.3 && !E.katmanlar.length) { E.sayfaKapat(); return; }
    if (a.tur === 'tut') {
      if (tamam && mesafe > Math.min(100,a.boy*.25) && el.parentNode === E.katmanlar[E.katmanlar.length-1]) { E.katmanKapat(); return; }
      el.previousElementSibling.style.opacity = '';
    }
    if (a.alt && !el.inert) {
      var golge = a.golge;
      if (golge) golge.style.opacity = '';
    }
    el._cek = 0; el._dy=0; el._hiz=0;
    var eksen=a.tur==='geri'?'X':'Y';
    if (az.matches || !el.style.transform) el.style.transform='';
    else E.yay(el,a.cek||a.d,0,hiz,function (v) { el.style.transform=v?'translate'+eksen+'('+v+'px)':''; });
    if (!a.simge) return;
    if (!tamam || mesafe < 100 || a.ekran !== E.ekran) { a.simge.remove(); return; }
    a.simge.classList.add('yan'); E.dokun('hafif'); yenileniyor = a;
    var is = Promise.resolve().then(function () {
      if (yenileniyor!==a || a.ekran!==E.ekran) return;
      if (a.ekran==='sura') return E._suraListe && E._suraListe.yenile && E._suraListe.yenile();
      var yukle=a.ekran==='suffe'?E.suffeYukle:E.sohbetleriYukle;
      if (yukle) return yukle();
    }).catch(function () { /* Son geçerli liste kalır. */ });
    Promise.all([is,new Promise(coz=>setTimeout(coz,uzun))]).finally(function () {
      a.simge.remove();
      if (yenileniyor===a) yenileniyor=null;
    });
  }
  document.addEventListener('touchend', birak);
  document.addEventListener('touchcancel', birak);

  function simge() {
    var kutu = document.createElement('div');
    kutu.innerHTML = E.ikon('star-crescent');
    var yol = $('path', kutu);
    var d = yol && yol.getAttribute('d');
    var parca = d && d.match(/^([Mm][^Mm]+[Zz])\s*(M[^Mm]+)$/);
    if (parca) {
      var yildiz = yol.cloneNode(false);
      yol.setAttribute('d',parca[1]);
      yildiz.setAttribute('d',parca[2]);
      yildiz.classList.add('yildiz');
      yol.after(yildiz);
    }
    return kutu.innerHTML;
  }
  E.acilisIsigi = function () {
    var a = $('#acilis'), logo = document.createElement('div');
    E.sogukSes();
    logo.className = 'ucus'; logo.innerHTML = simge();
    var isik = document.createElement('div');
    isik.className = 'acilis-isik';
    isik.innerHTML = E.nakis('erkam')+'<i class="dalga"></i><strong>ERKAM</strong>';
    logo.insertAdjacentHTML('beforeend','<i class="kivilcim"></i>');
    $('#uyg').appendChild(isik);
    a.classList.add('bekliyor'); $('#uyg').appendChild(logo);
    var bas = performance.now();
    var zaman=setTimeout(function () {
      izle.disconnect(); a.classList.remove('bekliyor'); logo.remove(); isik.remove();
    },12000);
    var izle = new MutationObserver(function () {
      if (!a.hidden && !a.querySelector('button')) return;
      clearTimeout(zaman); izle.disconnect(); a.classList.remove('bekliyor');
      var hedef = $('.marka svg') || $('.giris .logo svg');
      if (!hedef || !hedef.clientWidth || !a.hidden) { logo.remove(); isik.remove(); return; }
      var r = hedef.getBoundingClientRect(), dx = r.left+r.width/2-innerWidth/2, dy = r.top+r.height/2-innerHeight/2;
      var bekle = Math.max(0, (E.veri.hizli?805:1250) - (performance.now()-bas));
      oynat(logo,az.matches ? [{opacity:1},{opacity:0}] : [{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+r.width/84+')'}],uzun,false,function () { logo.remove(); },bekle);
      if (!az.matches) {
        oynat(hedef,[{opacity:0},{opacity:1}],hizli,false,null,bekle + orta);
        oynat(logo,[{opacity:1},{opacity:0}],hizli,false,function () { logo.remove(); },bekle + orta);
      }
      oynat(isik,[{opacity:1},{opacity:0}],uzun,false,function () { isik.remove(); },bekle);
    });
    izle.observe(a,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  };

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
    if (yenileniyor) yenileniyor.simge.remove();
    yenileniyor=null;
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
  E.yay = function (el,x,hedef,hiz,stil,son) {
    if (el._yay) cancelAnimationFrame(el._yay);
    var v=(hiz||0)*1000, t=performance.now(), bas=t;
    function adim(simdi) {
      var dt=Math.max(0,Math.min(.032,(simdi-t)/1000)); t=simdi;
      v+=((hedef-x)*320-v*31)*dt; x+=v*dt;
      if (az.matches || simdi-bas>600 || Math.abs(x-hedef)<.35 && Math.abs(v)<10) {
        el._yay=0; stil(hedef); if (son) son(); return;
      }
      stil(x); el._yay=requestAnimationFrame(adim);
    }
    el._yay=requestAnimationFrame(adim);
  };
  var kuyruk=[], yeni=[], aktif, hap, saat, sonImza, ertelenen, dokun;
  function ilk(k) { return (k.isim||'Yoldaş').split(' ')[0]; }
  // Yalnız hapın yuvarlak sınırı açılır. Metin ölçeklenmez.
  function damla(el, geri, once) {
    if (once) el.style.minWidth='';
    var r=el.getBoundingClientRect(), ay=$('.marka svg'), m=ay && ay.getBoundingClientRect();
    var daral=once && once>r.width && !az.matches;
    var en=daral ? once : r.width;
    var dx=m ? m.left+m.width/2-r.left-r.width/2 : 0;
    var dy=(m ? m.bottom+5 : r.top-14)-el.offsetTop-r.height/2;
    function sinir(genislik,boy) {
      return 'inset('+(r.height-boy)/2+'px '+(en-genislik)/2+'px round 999px)';
    }
    var tam=sinir(r.width,r.height), nokta=sinir(10,10);
    var yol=[
      {offset:0,transform:'translate('+dx+'px,'+dy+'px)',clipPath:nokta},
      {offset:.18,transform:'translate('+dx+'px,'+(dy+14)+'px) scaleY(1.25)',clipPath:nokta},
      {offset:.38,transform:'none',clipPath:nokta},
      {offset:1,transform:'none',clipPath:tam}
    ];
    var solma=[{opacity:0},{opacity:1}];
    if (once) yol=[{clipPath:sinir(once,r.height)},{clipPath:tam}];
    var sure=az.matches?100:once?260:420;
    if (geri) {
      var eski=getComputedStyle(el);
      yol[yol.length-1]={transform:eski.transform,clipPath:eski.clipPath==='none'?tam:eski.clipPath};
    }
    if (el._damla) el._damla.cancel();
    if (!el.animate) { if (geri) el.remove(); return; }
    if (daral) el.style.minWidth=once+'px';
    var yon=geri?'reverse':'normal';
    el._damla=el.animate(az.matches?solma:yol,{duration:sure, direction:yon,
      easing:once?'cubic-bezier(.2,.9,.25,1.12)':'cubic-bezier(.35,0,.25,1)',fill:geri||daral?'both':'backwards'});
    if (geri) el._damla.onfinish=()=>el.remove();
    else if (daral) el._damla.onfinish=o=>{ if (el._damla===o.target) { el.style.minWidth=''; o.target.cancel(); } };
    Array.from(el.children).forEach(function (parca) {
      if (parca._belir) parca._belir.cancel();
      if (!az.matches) parca._belir=parca.animate(solma,{duration:geri?100:160,
        delay:geri?0:once?60:210,direction:yon,fill:geri?'both':'backwards'});
    });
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
      !$('#kabuk') || $('#kabuk').hidden || document.activeElement.matches('input,textarea');
    var sura=E.ekran==='sura' && !E.yigin.length;
    var sekme=$('#alt button');
    if (sekme) sekme.classList.toggle('haber',!!yeni.length && !sura);
    if (hap && hap._cevap && !document.hidden && !E.katmanlar.length) return;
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
        if (ay) { ay.classList.add('yanik'); setTimeout(()=>ay.classList.remove('yanik'),260); }
      },az.matches?100:420);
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
      if(marka){ marka.classList.add('yanik');setTimeout(()=>marka.classList.remove('yanik'),260); }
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
            sayfa._gecis=sayfa.animate([{clipPath:'inset('+kaynak.top+'px '+kaynak.left+'px '+(innerHeight-kaynak.bottom)+'px '+kaynak.left+'px round 32px)'},{clipPath:'inset(0px round 0px)'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});
          }
        }
        else if (h.id) E.kelamSayfa(h.id);
        else if (h.kisiler[0].kunye) E.yoldasSayfa(h.kisiler[0].kunye);
        else E.is.bildirimler();
        bitir(false);
      };
      hap.ontouchcancel=()=>{ dokun=null; if (hap) hap.style.transform=''; };
      hap.ontouchstart=o=>{ if (!hap || hap._cevap) return; if (o.touches.length!==1) return hap.ontouchcancel(); dokun={y:o.touches[0].clientY,t:performance.now(),d:0}; };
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
        else if (dokun.d) E.yay(this,dokun.d,0,v,x=>this.style.transform='translateY('+x+'px)');
        dokun=null;
      };
    }
    hap.innerHTML='<span>'+kisiler.slice(0,3).map(k=>k.avatar_yol?E.avatar(k):'<span class="avatar">'+E.esc(ilk(k).slice(0,1))+'</span>').join('')+'</span><b>'+E.esc(yazi)+(haber.ozet?'<small>'+E.esc(haber.ozet)+'</small>':'')+'</b>';
    damla(hap,false,once);
    hap.insertAdjacentHTML('beforeend','<i class="iz-isik"></i>');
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
      E.rpc('mesaj_gonder',{p_alici:h.kisiler[0].id,p_icerik:m}).then(function(){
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
  E.yaziyor=function (id,acik) {
    if (!id) return;
    var t=E.yigin[E.yigin.length-1], satir=E.$$('.sohbet-satir').find(x=>x.dataset.id===String(id));
    [satir && $('.orta span',satir),t && t.kisiId===id && $('.ad small',t.el)].forEach(el=>{
      if (!el) return;
      if (acik && !el._eski) { el._eski=el.innerHTML; el.innerHTML='yazıyor <i class="evre"><i></i><i></i><i></i></i>'; }
      if (!acik && el._eski!=null) { el.innerHTML=el._eski; delete el._eski; }
    });
  };
  E.yaziyorKanal=function (id) {
    if (E.ayar.yaziyor!==true || !E.ben) return;
    var ben=E.ben.id,timer,son=0;
    var kanal=E.sb.channel('yaziyor-'+[ben,id].sort().join('-')).on('broadcast',{event:'yaziyor'},o=>{
      if (o.payload && o.payload.id===id) {
        E.yaziyor(id,!!o.payload.acik); clearTimeout(timer); timer=setTimeout(()=>E.yaziyor(id,false),3000);
      }
    });
    kanal.subscribe();
    return function (acik,kapat) {
      if (!acik || Date.now()-son>900) {
        son=Date.now(); kanal.send({type:'broadcast',event:'yaziyor',payload:{id:ben,acik:acik}});
      }
      if (kapat) { clearTimeout(timer); E.yaziyor(id,false); E.sb.removeChannel(kanal); }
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
    var el=o.target.closest('.kelam,.balon');
    if (!el) return;
    bas=o.touches[0];
    sure=setTimeout(function () {
      if (!bas || !el.isConnected || !window.getSelection().isCollapsed) return;
      if (el.matches('.balon')) {
        var metin=Array.from(el.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join('');
        if (!metin) return;
        var yaprak=E.katmanAc('<button class="secenek">Kopyala</button>','yaprak kisa');
        E.$('button',yaprak).onclick=async function () {
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(metin);
            else {
              var alan=document.createElement('textarea'); alan.value=metin; yaprak.appendChild(alan);
              alan.select(); var tamam=document.execCommand('copy'); alan.remove();
              if (!tamam) throw Error();
            }
            if (yaprak.parentNode===E.katmanlar[E.katmanlar.length-1]) E.katmanKapat();
            E.tost('Kopyalandı.');
          } catch (_) { E.tost('Kopyalanamadı.','kotu'); }
        };
      } else {
        var menu=E.$('[data-is="kelam-menu"]',el) || E.$('[data-is="kelam-menu-ust"]',el.closest('.sayfa'));
        if (!menu) return;
        menu.click();
      }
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
    var img=E.$('img',p), r=kaynak.getBoundingClientRect(), az=matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ilk='translate('+(r.x+r.width/2-innerWidth/2)+'px,'+(r.y+r.height/2-innerHeight/2)+'px) scale('+r.width/innerWidth+')';
    var z=1,x=0,y=0,a,b,olcek,mesafe,son=0,tik,iki;
    function goster() { img.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'; }
    function ara(eski) {
      if (img.animate && !az) img.animate([{transform:eski},{transform:img.style.transform||'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
    if (img.complete) ara(ilk); else img.addEventListener('load',()=>ara(ilk),{once:true});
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
      else if (!iki) { x=l[0].clientX-a; y=l[0].clientY-b; }
      goster();
    },{passive:true});
    p.addEventListener('touchend',function (o) {
      if (a==null || o.touches.length) return;
      a=null;
      if (iki || z>1) return;
      var eski=img.style.transform;
      if (y>90 && y>Math.abs(x)) {
        var sar=p.parentNode; sar.inert=true;
        img.style.transform=ilk; ara(eski);
        setTimeout(()=>{ if (sar===E.katmanlar[E.katmanlar.length-1]) E.katmanKapat(); else sar.inert=false; },az?0:260);
        return;
      }
      if (Math.abs(x)>55) git(x<0?1:-1);
      x=y=0; goster(); ara(eski);
    });
    img.onclick=function (o) {
      clearTimeout(tik);
      if (Date.now()-son<300) {
        var eski=img.style.transform; z=z===1?2.5:1; x=y=0; goster(); ara(eski); son=0;
      } else { son=Date.now(); if (z===1) tik=setTimeout(()=>git(o.clientX>innerWidth/2?1:-1),310); }
    };
  };
})(window.E);

(function(E){
  'use strict';
  var sesler={kandil:'ses/acilis-kandil.mp3',ney:'ses/acilis-ney.mp3',muhur:'ses/acilis-muhur.mp3'};
  var ses=new Audio(), basladi=false;
  ses.preload='auto'; ses.volume=.55;
  function cal(ad){
    ses.pause();
    if (!sesler[ad]) return;
    try {
      if (window.Android && Android.sesAcik && !Android.sesAcik()) return;
      ses.src=sesler[ad]; ses.play().catch(()=>{});
    } catch (_) {}
  }
  E.sogukSes=function(){
    if (basladi) return;
    basladi=true; cal(E.tercih('acilis-ses')||'kandil');
  };
  E.is['ayar-acilis-ses']=function(b){
    E.tercih('acilis-ses',b.dataset.ses);
    Array.from(b.parentNode.children).forEach(x=>x.setAttribute('aria-pressed',x===b));
    cal(b.dataset.ses);
  };
  var gok=Array.from({length:46},(_,i)=>'<circle cx="'+(i*137%400)+'" cy="'+(i*i*19%186)+'" r="'+(i%12? .65:1.55)+'" opacity=".6"/>').join('');
  var ev='<path fill="var(--tepe)" d="M-90 217L48 153L142 194L315 132L500 205V350H-90Z"/><path fill="var(--gol)" d="M-90 202Q69 162 210 205T500 175V360H-90Z"/>'+
    '<path fill="var(--tas)" d="M113 220V163H145V130H222V151H273V220Z"/><path fill="var(--duvar)" d="M145 220V134H222V155H254V220Z"/>'+
    '<path stroke="var(--kenar)" stroke-width="6" d="M140 130H226M109 161H145M216 152H278"/><path fill="var(--gol)" d="M158 150h10v13h-10zM181 150h10v13h-10zM226 176h12v14h-12z"/>'+
    '<g class="kapi"><path fill="var(--kandil)" opacity=".25" d="M188 219H212L308 339H92Z"/><path fill="var(--kandil)" d="M188 220V180H212V220Z"/><path fill="var(--tas)" d="M188 180L196 184V219L188 220Z"/></g>';
  var svg='<svg class="ev" viewBox="0 0 400 300" aria-hidden="true" fill="currentColor">';
  E.ev=()=>svg+gok+ev+'</svg>';
  E.dunya=function(){
    var pencere='',satir='',motif='';
    for(let i=0;i<4;i++){
      pencere+='<g class="aydin" style="--i:'+i+'" transform="translate('+(80+i*64)+' 96)"><rect width="49" height="106" rx="4" fill="var(--tas)"/><path fill="var(--kandil)" d="M7 10H42V94H7Z"/><path stroke="var(--tas)" stroke-width="4" d="M24 0V100M0 42H48"/></g>';
      satir+='<path class="aydin" style="--i:'+i+'" stroke="var(--kandil)" stroke-linecap="round" stroke-width="5" d="M104 '+(111+i*20)+'h66m60 0h66"/>';
    }
    // Selçuklu yıldızı: iç içe iki kare, sekiz ucunda sırayla yanan ışık
    var kare='M-1 -1H1V1H-1Z';
    function yildiz(r,dolgu,cizgi,kalin) {
      return [0,45].map(function (a) { return '<path transform="rotate('+a+') scale('+r+')" d="'+kare+'" fill="'+dolgu+'"/>'; }).join('')+
        [0,45].map(function (a) { return '<path transform="rotate('+a+') scale('+r+')" d="'+kare+'" fill="none" stroke="'+cizgi+'" stroke-width="'+(kalin/r)+'"/>'; }).join('');
    }
    motif='<g transform="translate(200 150)"><circle r="122" fill="none" stroke="var(--tas)" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round"/>'+
      yildiz(74,'var(--tas)','var(--kenar)',3)+yildiz(50,'var(--duvar)','var(--gol)',3);
    var uclar='';
    for(let i=0;i<8;i++) uclar+='<path class="aydin" style="--i:'+(i*.7)+'" transform="rotate('+45*i+') translate(0 -88)" d="M0 -7L6 0L0 7L-6 0Z" fill="var(--kandil)"/>';
    var odalar=[ev,
      '<path fill="var(--gol)" stroke="var(--tas)" stroke-width="7" d="M118 237V117a82 82 0 0 1 164 0V237Z"/><path fill="var(--duvar)" d="M132 216V145Q132 121 156 121H244Q268 121 268 145V216Z"/><path stroke="var(--gol)" stroke-width="7" d="M132 157H268M158 121V216M242 121V216"/><rect x="186" y="142" width="28" height="34" rx="6" fill="var(--kenar)"/>',
      '<path fill="var(--duvar)" stroke="var(--kenar)" stroke-width="3" d="M76 80Q136 62 200 89Q264 62 324 80V223Q260 208 200 233Q140 208 76 223Z"/><path stroke="var(--gol)" stroke-width="5" d="M200 89V233M104 193H160M230 193H295"/>'+satir,
      '<path fill="var(--gol)" d="M52 70H348V232H52Z"/><path fill="none" stroke="var(--tas)" stroke-width="6" stroke-linecap="round" d="M44 70H356M44 232H356"/>'+pencere,
      motif+yildiz(24,'var(--gol)','var(--kenar)',2.5)+uclar+'</g>',
      motif+uclar+'<circle r="46" fill="var(--gol)" stroke="var(--kandil)" stroke-width="4"/><path stroke="var(--kandil)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none" d="M-20 1L-6 15L21 -14"/></g>'];
    return svg+gok+odalar.map((x,i)=>'<g class="oda o'+i+'">'+x+'</g>').join('')+'<g class="gezgin"><circle r="60" opacity=".09"/><circle r="24" opacity=".2"/><circle r="6"/></g></svg>';
  };
  E.titrek=function(){
    var k=E.$('.g-bas .kapi');
    if(k && k.animate) k.animate([{opacity:1},{opacity:.1},{opacity:.85},{opacity:.3},{opacity:1}],340);
  };
  E.kapiAc=function(){
    var k=E.$('.g-bas .kapi');
    if(!k || !k.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var r=k.getBoundingClientRect(),a=document.createElement('i');
    a.className='kapi-ac'; a.style.left=r.left+r.width/2+'px';a.style.top=r.top+'px';
    document.body.appendChild(a);
    a.animate([{transform:'scale(1)'},{transform:'scale(180)',offset:.65,opacity:1},{transform:'scale(180)',opacity:0}],640).onfinish=()=>a.remove();
  };
})(window.E);

(function(E){
  var kok=document.documentElement, son=0, kopru=false, vv=window.visualViewport;
  window.E_klavye=function(y,sure,asama){
    kopru=true; uygula(y,sure,asama);
  };
  function uygula(y,sure,asama){
    y=Math.max(0,Number(y)||0);
    kok.classList.toggle('klavyeli',y>0);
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
  document.addEventListener('input',function(o){
    var t=o.target;
    if(t.matches('.yaz textarea')) t.parentNode.dataset.yazi=t.value;
  });
})(window.E);

// Çekmece: ana ekran bir kart gibi sağa kayar, menü altından çıkar. Tek değer (yer, px) hepsini sürer;
// parmak, yay ve geri tuşu aynı değeri paylaştığı için hareket her an yarıda yakalanabilir.
(function (E) {
  'use strict';
  var $ = E.$, az = matchMedia('(prefers-reduced-motion: reduce)');
  var yer = 0, en = 0, kapaniyor = false, iz = null, kabuk, menu, perde, simge;
  function kok() { return $('#cekmece-kok'); }
  function yaz(x) {
    yer = x;
    var p = en ? Math.max(0, x / en) : 0;
    menu.style.transform = 'translateX(' + (-26 * (1 - Math.min(1, p))) + '%)';
    kabuk.style.transform = perde.style.transform = 'translateX(' + x + 'px)';
    perde.style.opacity = Math.min(1, p);
    if (simge) simge.style.transform = 'rotate(' + Math.min(1, p) * 90 + 'deg)';
  }
  function hazirla() {
    if (kok().firstChild) return;
    E.cekmeceCiz();
    kabuk = $('#kabuk'); menu = $('.cekmece', kok()); perde = $('.perde', kok()); simge = $('[data-is="cekmece"] svg', kabuk);
    en = menu.offsetWidth;
    $('#uyg').classList.add('cekmeceli');
    yaz(0);
    E.fener.guncelle();
  }
  function topla() {
    if (kabuk && kabuk._yay) { cancelAnimationFrame(kabuk._yay); kabuk._yay = 0; }
    kok().replaceChildren();
    $('#uyg').classList.remove('cekmeceli');
    if (kabuk) { kabuk.style.transform = ''; kabuk.inert = false; }
    if (simge) simge.style.transform = '';
    yer = 0; kapaniyor = false; iz = null;
    E.fener.guncelle();
  }
  function git(acik, hiz) {
    kapaniyor = !acik;
    kabuk.inert = acik;
    E.yay(kabuk, yer, acik ? en : 0, hiz || 0, yaz, acik ? null : topla);
  }
  E.cekmeceKapaniyor = function () { return kapaniyor; };
  E.cekmeceAc = function () {
    if (iz) return;
    var yeni = !kok().firstChild;
    hazirla();
    E.dokun('hafif');
    git(true, 0);
    if (yeni && !az.matches) E.$$('.cm-bas .cm-av,.cm-bas b,.cm-kn,.cm-it,.cm-gb', menu).forEach(function (x, i) {
      x.animate([{ opacity: 0, transform: 'translateX(-18px)' }, { opacity: 1, transform: 'none' }],
        { duration: 320, delay: 40 + i * 22, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    });
  };
  E.cekmeceKapat = function (aninda) {
    if (!kok() || !kok().firstChild) return;
    if (aninda === true) { topla(); return; }
    if (!kapaniyor) git(false, 0);
  };

  function kay(o) {
    if (!iz) return;
    if (o.touches.length !== 1) { birak(o); return; }
    var p = o.touches[0], dx = p.clientX - iz.x, dy = p.clientY - iz.y;
    if (!iz.basla) {
      if (Math.abs(dx) + Math.abs(dy) < 8) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.4 || (!iz.acik && dx < 0) || !o.cancelable) { birak(o); return; }
      iz.basla = true; iz.x = p.clientX; dx = 0;
      hazirla();
      if (kabuk._yay) { cancelAnimationFrame(kabuk._yay); kabuk._yay = 0; }
      iz.bas = yer; kapaniyor = false;
    }
    o.preventDefault();
    var simdi = performance.now(), x = iz.bas + dx;
    if (x > en) x = en + (x - en) * .18;      // sınırda lastik direnç
    x = Math.max(0, x);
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
    if (acik && !a.acik) E.dokun('hafif');
    git(acik, hiz);
  }
  document.addEventListener('touchstart', function (o) {
    if (iz || o.touches.length !== 1 || !E.ben || E.misafir || E.katmanlar.length || E.yigin.length || $('.muhurlu,.emn')) return;
    var acik = !!kok().firstChild, k = $('#kabuk');
    if (k.hidden || (!acik && (!k.contains(o.target) || o.target.closest('input,textarea,video,.cipler,.sekmeler,.km,.alt')))) return;
    var p = o.touches[0];
    iz = { x: p.clientX, y: p.clientY, acik: acik, bas: yer, son: yer, t: performance.now(), hiz: 0 };
    document.addEventListener('touchmove', kay, { passive: false });
  }, { passive: true });
  document.addEventListener('touchend', birak);
  document.addEventListener('touchcancel', birak);
  addEventListener('resize', function () {
    if (!kok() || !kok().firstChild || iz) return;
    en = menu.offsetWidth; if (!kapaniyor && !kabuk._yay) yaz(en);
  });
})(window.E);
