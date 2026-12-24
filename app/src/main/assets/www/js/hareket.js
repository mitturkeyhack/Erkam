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
    var y = g.scrollTop, ortu = $('.ortu', g), marka = $('.marka', ust);
    if (g.parentNode.dataset.sayfa === 'yoldas') marka = $('.ad', ust);
    ust.classList.toggle('daral', y > 24);
    if (ortu && !az.matches) ortu.style.transform = 'translateY(' + Math.min(60, y * .36) + 'px)';
    if (marka) {
      var ad = ortu && y > 234 && $('.profil-bas h3', g);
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
        if (g.isConnected) E.ustGuncelle(g);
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
  E.sayfaHareket = function (el, kapat) {
    var alt = alttaki(), x = el._cek || 0;
    if (!kapat && $('.ic', el)) E.kaydir($('.ic', el));
    if (kapat && el._olcu) el._olcu.disconnect();
    if (!az.matches) {
      if (!kapat) el.insertAdjacentHTML('beforeend', '<div class="sayfa-golge"></div>');
      oynat($('.sayfa-golge', el), [{opacity:0}, {opacity:1-x}], orta, kapat);
      oynat(alt, [{transform:'none'},{transform:'translateX(-' + 12 * (1-x) + '%)'}], orta, kapat);
    }
    oynat(el, [{transform:'translateX(100%)'}, {transform:'translateX(' + x*100 + '%)'}], orta, kapat, kapat && kaldir(el));
  };
  E.katmanHareket = function (sar, kapat) {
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
    iz.d = Math.max(0,d);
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
      el.style.transform = 'translateY('+iz.d+'px)';
      el.previousElementSibling.style.opacity = Math.max(0,1-iz.d/iz.boy);
    } else {
      if (!iz.simge) {
        iz.simge = document.createElement('div'); iz.simge.className = 'cek-isik';
        iz.simge.innerHTML = simge(); $('#kabuk').appendChild(iz.simge);
      }
      iz.simge.style.clipPath = 'inset('+Math.max(0,100-iz.d)+'% 0 0)';
      el.style.transform = 'translateY('+Math.min(58,iz.d/2)+'px)';
    }
  }, {passive:false});
  function birak(o) {
    var a = iz; iz = null;
    if (!a || !a.basla) return;
    if (a.alt) a.alt.style.transform = '';
    if (!a.el.isConnected || a.el.inert) { if (a.simge) a.simge.remove(); return; }
    var el = a.el, tamam = o.type === 'touchend' && el.isConnected;
    if (a.tur === 'geri' && tamam && el === alttaki() && el._cek > .3 && !E.katmanlar.length) { E.sayfaKapat(); return; }
    if (a.tur === 'tut') {
      if (tamam && a.d > Math.min(100,a.boy*.25) && el.parentNode === E.katmanlar[E.katmanlar.length-1]) { E.katmanKapat(); return; }
      el.previousElementSibling.style.opacity = '';
    }
    if (a.alt && !el.inert) {
      var golge = $('.sayfa-golge', el);
      if (golge) golge.style.opacity = '';
    }
    el._cek = 0;
    oynat(el,[{transform:el.style.transform},{transform:'none'}],orta);
    el.style.transform = '';
    if (!a.simge) return;
    if (!tamam || a.d < 100 || a.ekran !== E.ekran) { a.simge.remove(); return; }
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
      var bekle = Math.max(0, 610 - (performance.now()-bas));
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
