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
    if (az.matches) kareler = [{opacity: 0}, {opacity: 1}];
    var a = el.animate(kareler, {duration: az.matches ? 100 : sure, delay: az.matches ? 0 : gecikme || 0,
      easing: egri || cik, direction: ters ? 'reverse' : 'normal', fill: 'backwards'});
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
      liste.filter(function (m) { return m.tur !== 'sistem'; }).forEach(function (m, i) {
        if (eski.has(m.id) || !balon[i]) return;
        var y = m.benden ? Math.max(36, ic.getBoundingClientRect().bottom - balon[i].getBoundingClientRect().bottom) : 0;
        oynat(balon[i], [{transform:'translate(' + (m.benden ? 0 : -28) + 'px,' + y + 'px) scale(.85)',opacity:0},
          {transform:'none',opacity:1}], orta, false, null, 0, yay);
      });
    };
  };
  E.temaGec = function (el, uygula) {
    if (!document.startViewTransition || az.matches || !el) {
      uygula();
      oynat($('#kabuk'), [{opacity:.45}, {opacity:1}], hizli);
      return;
    }
    var r = ($('.anahtar,i', el) || el).getBoundingClientRect();
    document.documentElement.style.setProperty('--merkez', (r.left + r.width / 2) + 'px ' + (r.top + r.height / 2) + 'px');
    document.startViewTransition(uygula).ready.catch(function () { /* geçiş atlandı */ });
  };
  E.ustGuncelle = function (g) {
    var ust = $('.ust', g.parentNode);
    if (!ust) return;
    var y = g.scrollTop, ortu = (g.dataset.ekran==='profil'||g.parentNode.dataset.sayfa==='yoldas') && $('.ortu', g), marka = $('.marka', ust);
    if (g.parentNode.dataset.sayfa === 'yoldas') marka = $('.ad', ust);
    if (ust._dar !== (y>24)) { ust._dar=y>24; ust.classList.toggle('daral',ust._dar); }
    if (ortu && !az.matches) ortu.style.transform = 'translateY(' + Math.min(60, y * .36) + 'px)';
    if (marka) {
      var ad = ortu && y > 234 && $('.profil-bas h3', g);
      if (g.id==='govde' && y>64 && ['suffe','nizam','mesajlar','heybe'].includes(E.ekran)) ad=$('.baslik h2',g);
      if (ad && !marka.classList.contains('isim')) {
        marka._logo = marka.innerHTML;
        marka.textContent = ad.textContent;
        marka.classList.add('isim'); E.belir(marka);
      } else if (!ad && marka.classList.contains('isim')) {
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
    setTimeout(function () { if (el.inert) el.remove(); }, uzun + 100);
    el.setAttribute('aria-hidden', 'true');
    return function () { el.remove(); };
  }
  // Mantıksal kapanıştan sonra yalnız görsel katman sürüklenebilir.
  var kapanan;
  function cikis(el,kok,yatay) {
    var hedef=yatay?innerWidth:el.offsetHeight;
    var pos=yatay?(el._cek||0)*hedef:el._dy||0;
    var hiz=el._hiz||0;
    kok.inert=true;
    if (el.getAnimations) el.getAnimations().forEach(a=>a.cancel());
    function ciz(v) {
      pos=v;
      el.style.transform='translate'+(yatay?'X':'Y')+'('+v+'px)';
      if (!yatay && el.previousElementSibling) el.previousElementSibling.style.opacity=Math.max(0,1-v/hedef);
    }
    function bitir() {
      kok.remove();
      if (kapanan===kontrol) kapanan=null;
      if (E.videoSec) E.videoSec();
    }
    function sur() { E.yay(el,pos,hedef,hiz,ciz,bitir); }
    var kontrol={bas:function (o) {
      var p=o.touches[0], ilk=yatay?p.clientX:p.clientY;
      if (ilk<(yatay?pos:innerHeight-hedef+pos) || !kok.isConnected) return;
      cancelAnimationFrame(el._yay);
      var fark=ilk-pos, zaman=performance.now();
      function tasi(e) {
        var t=e.touches[0], v=(yatay?t.clientX:t.clientY)-fark, an=performance.now();
        hiz=(v-pos)/Math.max(1,an-zaman); zaman=an;
        ciz(Math.max(0,Math.min(hedef,v)));
        if (e.cancelable) e.preventDefault();
      }
      function birak() {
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
    kapanan=kontrol; sur();
  }
  document.addEventListener('touchstart',function (o) {
    if (kapanan && o.touches.length===1) kapanan.bas(o);
  },{passive:false,capture:true});
  E.sayfaHareket = function (el, kapat) {
    var alt = alttaki(), x = el._cek || 0;
    if (!kapat) kapanan=null;
    if (!kapat && $('.ic', el)) E.kaydir($('.ic', el));
    if (kapat && el._olcu) el._olcu.disconnect();
    if (!az.matches) {
      if (!kapat) el.insertAdjacentHTML('beforeend', '<div class="sayfa-golge"></div>');
      oynat($('.sayfa-golge', el), [{opacity:0}, {opacity:1-x}], orta, kapat);
      oynat(alt, [{transform:'none'},{transform:'translateX(-' + 12 * (1-x) + '%)'}], orta, kapat);
    }
    if (kapat && !az.matches) { cikis(el,el,true); return; }
    oynat(el, [{transform:'translateX(100%)'}, {transform:'translateX(' + x*100 + '%)'}], orta, kapat, kapat && kaldir(el));
  };
  E.katmanHareket = function (sar, kapat) {
    if (!kapat) kapanan=null;
    var el = sar.lastElementChild, yaz = el.matches('.nesir');
    if (!yaz && !el.matches('.yaprak')) { if (kapat) sar.remove(); return; }
    if (!kapat && !yaz) el.insertAdjacentHTML('afterbegin','<div class="tut"></div>');
    var r = yaz && $('#alt .orta i') && $('#alt .orta i').getBoundingClientRect();
    var konum = r ? (r.left + r.width/2) + 'px ' + (r.top + r.height/2) + 'px' : '50% 94%';
    var x = r ? r.left+r.width/2 : innerWidth/2, y = r ? r.top+r.height/2 : innerHeight*.94;
    var uzak = Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)));
    var kareler = yaz ? [{clipPath:'circle(25px at '+konum+')'}, {clipPath:'circle('+uzak+'px at '+konum+')'}] :
      [{transform:'translateY(101%)'}, {transform:el.style.transform || 'none'}];
    if (yaz && !kapat) {
      var boya = document.createElement('div');
      boya.className = 'nesir-boya';
      el.appendChild(boya);
      oynat(boya,[{opacity:1},{opacity:0}],orta,false,function () { boya.remove(); },100);
      hepsi('.nb,.nesir-ic,.araclar',el).forEach(function (parca) {
        oynat(parca,[{transform:'translateY(22px)',opacity:0},{transform:'none',opacity:1}],uzun,false,null,60);
      });
    }
    if (yaz && r && r.width) {
      oynat($('#alt .orta i'), [{transform:'none'}, {transform:'scale(1.45)',opacity:0}], orta, kapat);
    }
    if (kapat && !yaz && !az.matches) { cikis(el,sar,false); return; }
    oynat(sar.firstElementChild, [{opacity:0},{opacity:sar.firstElementChild.style.opacity || 1}], orta, kapat);
    oynat(el, kareler, kapat ? orta : uzun, kapat, kapat && kaldir(sar), 0, yaz ? 'cubic-bezier(.42,0,.58,1)' : kapat ? cik : yay);
  };

  // Yatay geri, tutamaç ve yenileme aynı anda tek bir hareketi sahiplenir.
  var iz, yenileniyor;
  document.addEventListener('touchstart', function (o) {
    if (iz || o.touches.length !== 1 || $('.muhurlu') || $('#cekmece-kok').firstChild) return;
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
    iz = {tur:tur, el:el, x:p.clientX, y:p.clientY, en:innerWidth, boy:el.clientHeight, ekran:E.ekran};
  }, {passive:true});
  document.addEventListener('touchmove', function (o) {
    if (!iz) return;
    if (o.touches.length !== 1) { birak(o); return; }
    var p = o.touches[0], dx = p.clientX-iz.x, dy = p.clientY-iz.y, geri = iz.tur === 'geri';
    var d = geri ? dx : dy, el = iz.el;
    if (!iz.basla) {
      if (Math.abs(dx)+Math.abs(dy)<6) return;
      if (d <= Math.abs(geri ? dy : dx) || !o.cancelable || (iz.tur === 'cek' && el.scrollTop > 0)) { iz = null; return; }
      iz.basla = true;
    }
    if (o.cancelable) o.preventDefault();
    var an=performance.now();
    iz.hiz=iz.an ? (d-iz.ham)/Math.max(1,an-iz.an) : 0;
    iz.an=an; iz.ham=d; iz.d=Math.max(0,d);
    if (geri) {
      el._cek = Math.min(1, iz.d/iz.en);
      el.style.transform = 'translateX('+el._cek*100+'%)';
      if (!az.matches) {
        if (!iz.alt) iz.alt = E.yigin.length > 1 ? E.yigin[E.yigin.length - 2].el : $('#kabuk');
        iz.alt.style.transform = 'translateX(' + (-12 * (1-el._cek)) + '%)';
        var golge = $('.sayfa-golge', el);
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
  }, {passive:false});
  function birak(o) {
    var a = iz; iz = null;
    if (!a || !a.basla) return;
    if (a.alt) a.alt.style.transform = '';
    if (!a.el.isConnected || a.el.inert) { if (a.simge) a.simge.remove(); return; }
    var el = a.el, tamam = o.type === 'touchend' && el.isConnected;
    var hiz=performance.now()-a.an>90?0:a.hiz||0;
    var mesafe=a.d+hiz*90;
    el._hiz=hiz;
    if (a.tur === 'geri' && tamam && el === alttaki() && mesafe>a.en*.3 && !E.katmanlar.length) { E.sayfaKapat(); return; }
    if (a.tur === 'tut') {
      if (tamam && mesafe > Math.min(100,a.boy*.25) && el.parentNode === E.katmanlar[E.katmanlar.length-1]) { E.katmanKapat(); return; }
      el.previousElementSibling.style.opacity = '';
    }
    if (a.alt && !el.inert) {
      var golge = $('.sayfa-golge', el);
      if (golge) golge.style.opacity = '';
    }
    el._cek = 0; el._dy=0; el._hiz=0;
    var eksen=a.tur==='geri'?'X':'Y';
    E.yay(el,a.cek||a.d,0,hiz,function (v) { el.style.transform=v?'translate'+eksen+'('+v+'px)':''; });
    if (!a.simge) return;
    if (!tamam || mesafe < 100 || a.ekran !== E.ekran) { a.simge.remove(); return; }
    a.simge.classList.add('yan'); E.dokun('hafif'); yenileniyor = true;
    var is = a.ekran === 'sura' ? E._suraListe.yenile() : a.ekran === 'suffe' ? E.suffeYukle() : E.sohbetleriYukle();
    Promise.all([is,new Promise(function (coz) { setTimeout(coz,uzun); })]).finally(function () { a.simge.remove(); yenileniyor = false; });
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
    logo.className = 'ucus'; logo.innerHTML = simge();
    var isik = document.createElement('div');
    isik.className = 'acilis-isik';
    isik.innerHTML = E.nakis('erkam');
    $('#uyg').appendChild(isik);
    a.classList.add('bekliyor'); $('#uyg').appendChild(logo);
    var bas = performance.now();
    var izle = new MutationObserver(function () {
      if (!a.hidden && !a.querySelector('button')) return;
      izle.disconnect(); a.classList.remove('bekliyor');
      var hedef = $('.marka svg') || $('.giris .logo svg');
      if (!hedef || !hedef.clientWidth || !a.hidden) { logo.remove(); isik.remove(); return; }
      var r = hedef.getBoundingClientRect(), dx = r.left+r.width/2-innerWidth/2, dy = r.top+r.height/2-innerHeight/2;
      var bekle = Math.max(0, (E.veri.hizli?440:610) - (performance.now()-bas));
      oynat(logo,[{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+r.width/84+')'}],uzun,false,function () { logo.remove(); },bekle);
      if (!az.matches) {
        oynat(hedef,[{opacity:0},{opacity:1}],hizli,false,null,bekle + orta);
        oynat(logo,[{opacity:1},{opacity:0}],hizli,false,null,bekle + orta);
      }
      oynat(isik,[{opacity:1},{opacity:0}],uzun,false,function () { isik.remove(); },bekle);
    });
    izle.observe(a,{attributes:true,attributeFilter:['hidden']});
  };

  // Ölçüleri yalnız seçim anında al, yeniden çizilen sekmede aynı izi sürdür.
  document.addEventListener('click', function (o) {
    var b = o.target.closest('.cip,.bl-cip,[data-psekme]');
    if (!b) return;
    var kap = b.parentNode.parentNode, sel = '.cip.aktif,.bl-cip.on,[data-psekme].aktif';
    var eski = $(sel, kap);
    if (!eski || eski === b) return;
    var r = eski.getBoundingClientRect();
    requestAnimationFrame(function () {
      var yeni = $(sel,kap);
      if (!yeni) return;
      var s = yeni.getBoundingClientRect();
      yeni.style.setProperty('--kay', (r.left+r.width/2-s.left-s.width/2)+'px');
      yeni.classList.add('kay');
      setTimeout(function () { yeni.classList.remove('kay'); },uzun);
    });
  },true);

  E.oyHareket = function (kap) {
    if (az.matches) return;
    hepsi('.ist-s b',kap).forEach(function (b) {
      var n = +b.textContent.slice(1), bas = performance.now();
      function say(t) {
        var p = Math.min(1,Math.max(0,(t-bas)/uzun));
        b.textContent = '%' + Math.round(n*p);
        if (p<1 && b.isConnected) requestAnimationFrame(say);
      }
      requestAnimationFrame(say);
    });
  };
  var goruldu = new Set();
  E.hareketSifirla = function () { goruldu.clear(); iz = null; yenileniyor = false; };
  E.ilkListe = function (kap, ad) {
    if (!kap || goruldu.has(ad)) return;
    var liste = hepsi('.kelam,.ders,.sohbet-satir,.bl-k,.rv-satir,.kisi-satir,.okuma>h3,.okuma>p',kap);
    if (!liste.length) return;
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
  function hareket(el,kare,ms,delay) {
    if (el.animate) return el.animate(az.matches?[{opacity:0},{opacity:1}]:kare,{duration:az.matches?90:ms,delay:delay||0,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});
  }
  function bitir(kapat) {
    if (aktif && aktif.tur==='sura' && kapat) {
      E.veri.kapatilan=yeni.map(k=>k.id).join(); yeni=[];
    }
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
    if (engel) {
      if (hap) hap.remove();
      hap=null; clearTimeout(saat); sonImza=null; return;
    }
    if (!aktif || aktif.tur==='sura') aktif=kuyruk.shift() || (sura && yeni.length ? {tur:'sura'} : null);
    if (!aktif) {
      if (!hap) return;
      var eski=hap; if (eski._yay) cancelAnimationFrame(eski._yay); hap=null; sonImza=null;
      eski.inert=true;
      hareket(eski,[{transform:eski.style.transform||'none'},{transform:'translateY(-42px) scale(.1)',opacity:0}],240);
      setTimeout(function () {
        eski.remove();
        var ay=$('.marka svg');
        if (ay) { ay.classList.add('yanik'); setTimeout(()=>ay.classList.remove('yanik'),260); }
      },240);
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
      hap=document.createElement('button'); hap.className='yk-hap'; hap.setAttribute('aria-live','polite');
      $('#uyg').appendChild(hap);
      hap.onclick=function () {
        var h=aktif; if (!h) return;
        if (h.tur==='sura') {
          var l=yeni; yeni=[]; E._suraListe.kabul(l);
          $('#govde').scrollTo({top:0,behavior:az.matches?'auto':'smooth'});
        } else if (h.tur==='mesaj') E.sohbetSayfa(h.kisiler[0]);
        else if (h.id) E.kelamSayfa(h.id);
        else if (h.kisiler[0].kunye) E.yoldasSayfa(h.kisiler[0].kunye);
        else E.is.bildirimler();
        bitir(false);
      };
      hap.ontouchstart=o=>{ dokun={y:o.touches[0].clientY,t:performance.now(),d:0}; };
      hap.ontouchmove=o=>{
        if (!dokun) return;
        dokun.d=Math.min(0,o.touches[0].clientY-dokun.y);
        hap.style.transform='translateY('+dokun.d+'px)';
      };
      hap.ontouchend=function () {
        if (!dokun) return;
        var v=dokun.d/Math.max(1,performance.now()-dokun.t);
        if (dokun.d+v*80 < -28) bitir(true);
        else if (dokun.d) E.yay(this,dokun.d,0,v,x=>this.style.transform='translateY('+x+'px)');
        dokun=null;
      };
      hareket(hap,[{transform:'translate(-24px,-44px) scale(.12)',clipPath:'circle(10% at center)'},{transform:'none',clipPath:'circle(100% at center)'}],420);
    }
    hap.innerHTML='<span>'+kisiler.slice(0,3).map(k=>k.avatar_yol?E.avatar(k):'<span class="avatar">'+E.esc(ilk(k).slice(0,1))+'</span>').join('')+'</span><b>'+E.esc(yazi)+(haber.ozet?'<small>'+E.esc(haber.ozet)+'</small>':'')+'</b>';
    hareket(hap.lastChild,[{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],220,60);
    if (once) {
      var genis=hap.offsetWidth;
      E.yay(hap,once,genis,0,function (x) { if (hap) hap.style.transform='scaleX('+x/genis+')'; });
    }
    clearTimeout(saat);
    if (!akis) saat=setTimeout(()=>bitir(false),4500);
  }
  E.fener={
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
