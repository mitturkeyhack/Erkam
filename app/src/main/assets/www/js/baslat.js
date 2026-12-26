// ERKAM — açılış: oturum, giriş/kayıt, canlı bağlantı, biyometrik mühür
(function () {
  'use strict';
  var E = window.E, esc = E.esc, ikon = E.ikon;
  var kanal = null, nabiz = null, girisModu = 'karsilama', girenKimlik = null;

  // ---------- Giriş / Kayıt / Kod / Şifre sıfırlama ----------
  var KOD_BOY = 6, kodBilgi = null, sifreYenile = false, sayacZ = null, formNo = 0;

  function sifreAlani(id, ph, oto) {
    return '<label class="sifre-kap"><input class="alan" id="' + id + '" type="password" placeholder="' + ph + '" autocomplete="' + oto + '">' +
      '<button type="button" class="goz" data-goz="' + id + '" aria-label="Şifreyi göster">' + ikon('eye-outline') + '</button></label>';
  }
  function gozBagla(g) {
    [].forEach.call(g.querySelectorAll('[data-goz]'), function (b) {
      b.onclick = function () {
        var i = E.$('#' + b.getAttribute('data-goz')), ac = i.type === 'password';
        i.type = ac ? 'text' : 'password';
        b.innerHTML = ikon(ac ? 'eye-off-outline' : 'eye-outline');
      };
    });
  }
  function ust(mesaj, tur) {
    return (mesaj ? '<div class="' + (tur || 'hata') + '">' + esc(mesaj) + '</div>' : '');
  }

  var posta = '', kayitAdim = 0;
  // Form noktalı simgenin altında kayar; simge ekran değişse de aynı tuvalde kalır.
  function yeniForm(sinif) {
    formNo++;
    var g = E.$('#giris'), e = E.$('#g-eposta');
    if (e && !g.hidden) posta = e.value;
    var form = document.createElement('div');
    form.className = 'g-form' + (sinif ? ' ' + sinif : '');
    // Düğmeye basınca yazı alanı odağını, klavye de yerini korur
    form.addEventListener('mousedown', function (o) { if (o.target.closest('.dugme,.goz,.g-geri')) o.preventDefault(); });
    var eski = E.$('.g-form', g);
    if (eski) eski.replaceWith(form); else g.appendChild(form);
    return form;
  }
  function sahneYerles() {
    var g = E.$('#giris');
    if (g.hidden || !E.sahne.burada(g)) return;
    var w = g.clientWidth, h = E.sahne.boy(), k = girisModu === 'karsilama';
    if (k && h < 620) E.sahne.yer(w / 2, h * .27, Math.min(150, w * .4));     // kısa ekranda düğmelere yer kalsın
    else if (k) E.sahne.yer(w / 2, h * .36, Math.min(200, w * .5));
    else E.sahne.yer(w / 2, 66, 66);
    E.sahne.oran(girisModu === 'kod' ? kodPay() : girisModu === 'kayit' && kayitAdim === 3 ? .1 + gucPuan((E.$('#g-sifre') || { value: '' }).value) * .225 : 1).bicim(simgeSec());
  }
  // Zarf, her hanede biraz daha yanar; kod tamamlanınca bütün noktalar ışır.
  function kodPay() { var k = E.$('#k-kod'); return .16 + .84 * (k ? k.value.length : 0) / KOD_BOY; }
  // Üstteki noktalar yazdığın şeye bürünür: adın harf harf belirir, künye boştaysa tik olur, kilit şifre güçlendikçe dolar.
  function simgeSec() {
    if (girisModu === 'kod') return 'email-check-outline';
    if (girisModu === 'unuttum') return 'lock-question';
    if (girisModu === 'yeniSifre') return 'shield-key-outline';
    if (girisModu !== 'kayit' || !E.$('#g-isim')) return 'star-crescent';
    if (kayitAdim === 0) {
      var ad = E.$('#g-isim').value.trim().split(/\s+/)[0];
      return ad && ad.length <= 11 ? { yazi: ad.toLocaleUpperCase('tr'), en: E.$('#giris').clientWidth - 140, boy: 46 } : 'star-crescent';
    }
    if (kayitAdim === 1) return E.$('#g-kunye-not').classList.contains('iyi') ? 'check-decagram' : 'at';
    if (kayitAdim === 2) return /^\S+@\S+\.\S+$/.test(E.$('#g-eposta').value.trim()) ? 'email-check-outline' : 'email-outline';
    return 'lock';
  }
  function girisGoster(form, sessiz) {
    var g = form.parentNode, e = E.$('#g-eposta');
    if (e) e.value = posta;
    g.hidden = false; form.scrollTop = 0; E.sahne.kay(0);
    form.onscroll = function () { E.sahne.kay(form.scrollTop); };
    E.sahneIste(function () {
      if (g.hidden) return;
      if (!E.sahne.burada(g)) E.sahne.tasi(g);
      sahneYerles();
    });
    if (E.$('.hata', form)) { E.sahne.sars(); E.dokun('hata'); }
    else if (!sessiz) E.belir(form);
  }
  addEventListener('resize', function () { sahneYerles(); });
  function geriTusu() { return '<button class="g-geri" id="g-geri" aria-label="Geri">' + ikon('arrow-left') + '</button>'; }
  // Android geri tuşu ve ekrandaki ok aynı yolu izler
  E.girisGeri = function () {
    if (girisModu === 'karsilama' || girisModu === 'yeniSifre') return false;
    if (girisModu === 'kod') { E.$('#k-geri').click(); return true; }
    if (girisModu === 'kayit' && kayitAdim) { kayitGit(kayitAdim - 1); return true; }
    girisModu = girisModu === 'unuttum' ? 'giris' : 'karsilama'; girisCiz();
    return true;
  };
  function karsilamaCiz() {
    var f = yeniForm('karsila'), ilk = !E.$('#giris').dataset.goruldu;
    E.$('#giris').dataset.goruldu = '1';
    f.innerHTML = '<div class="k-ad"><h1>ERKAM</h1><p>İlim paylaşıldıkça çoğalır.</p></div>' +
      '<div class="k-alt"><button class="dugme" id="g-katil">Meclise katıl</button>' +
      '<button class="dugme cizgili" id="g-gir">Giriş yap</button>' +
      '<button class="gecis" id="g-misafir">Kayıt olmadan gez</button></div>';
    girisGoster(f, ilk);
    E.$('#g-katil').onclick = function () { girisModu = 'kayit'; kayitAdim = 0; girisCiz(); E.$('#g-isim').focus({ preventScroll: true }); };
    E.$('#g-gir').onclick = function () { girisModu = 'giris'; girisCiz(); E.$('#g-eposta').focus({ preventScroll: true }); };
    E.$('#g-misafir').onclick = function () { if (E.misafirAc) E.misafirAc(); };
  }
  var KAYIT = [
    ['Adın ne?', 'Yoldaşların seni bu isimle görecek.'],
    ['Künyeni seç', 'Kullanıcı adın. İstediğin zaman değiştirebilirsin.'],
    ['E-posta adresin', 'Tasdik kodunu buraya göndereceğiz.'],
    ['Bir şifre belirle', '']
  ];
  function kayitCiz(mesaj, tur) {
    var g = yeniForm('kayit');
    function adim(i, ic) { return '<section class="k-adim" data-a="' + i + '"><h2>' + KAYIT[i][0] + '</h2>' + (KAYIT[i][1] ? '<p>' + KAYIT[i][1] + '</p>' : '') + ic + '</section>'; }
    g.innerHTML = geriTusu() + '<div class="k-cizgi" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
      adim(0, '<input class="alan" id="g-isim" placeholder="İsim Soyisim" maxlength="40" autocomplete="name" enterkeyhint="next">') +
      adim(1, '<label class="et-kap"><span>@</span><input class="alan" id="g-kunye" aria-label="Künye" maxlength="20" autocapitalize="none" autocomplete="off" spellcheck="false" enterkeyhint="next"></label>' +
        '<div class="not" id="g-kunye-not">Küçük harf, rakam ve alt çizgi; 3-20 karakter.</div>') +
      adim(2, '<input class="alan" id="g-eposta" type="email" placeholder="ornek@eposta.com" autocapitalize="none" autocomplete="email" spellcheck="false" enterkeyhint="next">') +
      adim(3, sifreAlani('g-sifre', 'Şifre', 'new-password') + '<div class="guc"><i></i><span>En az 8 karakter; harf ve rakam karıştır.</span></div>' +
        '<div class="g-hukuk">Katılarak verilerinin <a data-hk="aydinlatma">KVKK Aydınlatma Metni</a> uyarınca işleneceğini öğrenmiş olursun. <a data-hk="sartlar">Kullanım Şartları</a>\'nı ilk girişte onaylayacaksın.</div>') +
      ust(mesaj, tur) + '<button class="dugme" id="g-dugme">Devam</button>';
    girisGoster(g);
    gozBagla(g);
    E.$('#g-geri').onclick = E.girisGeri;
    E.$('#g-dugme').onclick = kayitIleri;
    [].forEach.call(g.querySelectorAll('[data-hk]'), function (a) { a.onclick = function () { E.hukukMetni(a.getAttribute('data-hk'), true); }; });
    [].forEach.call(g.querySelectorAll('.alan'), function (a) {
      a.onkeydown = function (o) { if (o.key === 'Enter') { o.preventDefault(); E.$('#g-dugme').click(); } };
      a.addEventListener('input', function () { hataSil(); sahneYerles(); });
    });
    E.$('#g-sifre').oninput = function () { gucCiz(E.$('#g-sifre').value, E.$('.guc', g)); };
    var bekle = null, sayac = 0;
    E.$('#g-kunye').oninput = function () {
      var el = E.$('#g-kunye'), not = E.$('#g-kunye-not');
      var v = el.value.toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_]/g, '');
      if (v !== el.value) el.value = v;
      clearTimeout(bekle); var s = ++sayac;
      not.className = 'not';
      if (v.length < 3) { not.textContent = 'Küçük harf, rakam ve alt çizgi; 3-20 karakter.'; return; }
      not.textContent = 'Künye sorgulanıyor...';
      bekle = setTimeout(function () {
        E.rpc('kunye_musait', { p_kunye: v }).then(function (bos) {
          if (s !== sayac || !E.$('#g-kunye-not')) return;
          not.className = 'not ' + (bos ? 'iyi' : 'kotu');
          not.textContent = bos ? '@' + v + ' müsait.' : 'Bu künye başka bir yoldaşa ait.';
          sahneYerles(); if (kayitAdim === 1) { if (bos) { E.sahne.vur(); E.dokun('hafif'); } else E.sahne.sars(); }
        }).catch(function () { if (s === sayac && E.$('#g-kunye-not')) not.textContent = 'Künye şu an sorgulanamadı.'; });
      }, 350);
    };
    kayitGit(kayitAdim, true);
  }
  function hataSil() { var h = E.$('.g-form>.hata'); if (h) h.remove(); }
  function hataYaz(m) {
    hataSil();
    E.$('#g-dugme').insertAdjacentHTML('beforebegin', ust(m));
    E.sahne.sars();
  }
  function kayitGit(n, ilk) {
    var g = E.$('.g-form'), geri = n < kayitAdim;
    kayitAdim = n; if (!ilk) hataSil();
    [].forEach.call(g.querySelectorAll('.k-adim'), function (a, i) { a.hidden = i !== n; });
    [].forEach.call(g.querySelectorAll('.k-cizgi i'), function (c, i) { c.className = i <= n ? 'dolu' : ''; });
    var a = g.querySelectorAll('.k-adim')[n], alan = E.$('.alan', a);
    var d = E.$('#g-dugme'); d.textContent = n === 3 ? 'Meclise katıl' : 'Devam'; d._ilk = d.textContent;
    if (!ilk) {
      alan.focus({ preventScroll: true }); E.dokun('hafif');
      if (a.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        a.animate([{ opacity: 0, transform: 'translateX(' + (geri ? -44 : 44) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    sahneYerles();
  }
  // Bir alandaki yanlışı o alanın ekranında söyler
  function kayitDenetle(n) {
    if (n === 0 && E.$('#g-isim').value.trim().length < 2) return 'İsim soyisim en az 2 karakter olmalı.';
    if (n === 1 && !/^[a-z0-9_]{3,20}$/.test(E.$('#g-kunye').value.trim())) return 'Künye 3-20 karakter olmalı; yalnızca küçük harf, rakam ve alt çizgi.';
    if (n === 1 && E.$('#g-kunye-not').classList.contains('kotu')) return 'Bu künye alınmış, başka bir künye dene.';
    if (n === 2 && !/^\S+@\S+\.\S+$/.test(E.$('#g-eposta').value.trim())) return 'Geçerli bir e-posta adresi yaz.';
    if (n === 3 && E.$('#g-sifre').value.length < 8) return 'Şifre en az 8 karakter olmalı.';
  }
  function kayitIleri() {
    var h = kayitDenetle(kayitAdim);
    if (h) return hataYaz(h);
    if (kayitAdim < 3) kayitGit(kayitAdim + 1); else kayitOl();
  }
  function girisCiz(mesaj, tur) {
    if (girisModu === 'kod') {
      if (kodBilgi) return kodCiz(mesaj, tur);
      girisModu = 'giris';
    }
    if (girisModu === 'unuttum') return unuttumCiz(mesaj, tur);
    if (girisModu === 'yeniSifre') return yeniSifreCiz(mesaj, tur);
    if (girisModu === 'kayit') return kayitCiz(mesaj, tur);
    if (girisModu === 'karsilama') return karsilamaCiz();
    var g = yeniForm();
    g.innerHTML = geriTusu() + '<h2>Tekrar hoş geldin</h2>' +
      '<input class="alan" id="g-eposta" type="email" placeholder="E-posta" autocapitalize="none" autocomplete="email" spellcheck="false" enterkeyhint="next">' +
      sifreAlani('g-sifre', 'Şifre', 'current-password') +
      '<button class="unuttum" id="g-unuttum">Şifreni mi unuttun?</button>' + ust(mesaj, tur) +
      '<button class="dugme" id="g-dugme">Meclise gir</button>' +
      '<button class="gecis" id="g-gecis">Henüz yoldaş değil misin? <b>Meclise katıl</b></button>';
    girisGoster(g);
    gozBagla(g);
    E.$('#g-geri').onclick = E.girisGeri;
    E.$('#g-gecis').onclick = function () { girisModu = 'kayit'; kayitAdim = 0; girisCiz(); E.$('#g-isim').focus({ preventScroll: true }); };
    E.$('#g-dugme').onclick = girisYap;
    E.$('#g-eposta').onkeydown = function (o) { if (o.key === 'Enter') { o.preventDefault(); E.$('#g-sifre').focus(); } };
    E.$('#g-sifre').onkeydown = function (o) { if (o.key === 'Enter') E.$('#g-dugme').click(); };
    E.$('#g-unuttum').onclick = function () {
      var e = E.$('#g-eposta').value.trim();
      girisModu = 'unuttum'; girisCiz(); if (e) E.$('#g-eposta').value = e;
    };
  }

  // şifre gücü çubuğu
  function gucPuan(s) {
    var p = 0;
    if (s.length >= 8) p++;
    if (s.length >= 12) p++;
    if (/[a-zçğıöşü]/.test(s) && /[A-ZÇĞİÖŞÜ]/.test(s)) p++;
    if (/\d/.test(s)) p++;
    if (/[^A-Za-z0-9çğıöşüÇĞİÖŞÜ]/.test(s)) p++;
    return s.length < 8 ? 0 : Math.max(1, Math.min(4, p));
  }
  function gucCiz(s, el) {
    if (!el) return;
    var p = gucPuan(s), ad = ['', 'Zayıf', 'İdare eder', 'Güçlü', 'Çok güçlü'];
    el.className = 'guc g' + p;
    E.$('span', el).textContent = s ? (p ? 'Şifre gücü: ' + ad[p] : 'En az 8 karakter olmalı.') : 'En az 8 karakter; harf ve rakam karıştır.';
  }

  function mesgul(evet, metin) {
    var d = E.$('#g-dugme');
    if (!d) return;
    if (!d._ilk) d._ilk = d.textContent;
    d.disabled = evet;
    d.textContent = evet ? metin : d._ilk;
  }
  function girisYap() {
    var eposta = E.$('#g-eposta').value.trim(), sifre = E.$('#g-sifre').value;
    if (!eposta || !sifre) { hataYaz('E-posta ve şifreni yaz.'); return; }
    var no = formNo;
    mesgul(true, 'Meclise giriliyor...');
    E.sb.auth.signInWithPassword({ email: eposta, password: sifre }).then(function (r) {
      if (no !== formNo || E.$('#giris').hidden) return;
      if (r.error) throw r.error;
      // devamı oturum dinleyicisinde
    }).catch(function (h) {
      if (no !== formNo || E.$('#giris').hidden) return;
      if (/Email not confirmed/i.test(String(h && h.message))) {
        // tasdik edilmemiş: yeni kod gönder ve kod ekranına geç
        return E.sb.auth.resend({ type: 'signup', email: eposta }).then(function (r) {
          if (no !== formNo || E.$('#giris').hidden) return;
          kodBilgi = { eposta: eposta, tur: 'signup' };
          girisModu = 'kod';
          girisCiz(r && r.error ? E.hataMetni(r.error) : 'E-postan henüz tasdik edilmemiş. Yeni bir kod gönderdik.', r && r.error ? 'hata' : 'bilgi');
          if (!r || !r.error) sayacBaslat();
        }).catch(function (h2) {
          if (no !== formNo || E.$('#giris').hidden) return;
          girisCiz(E.hataMetni(h2));
          var g = E.$('#g-eposta'); if (g) g.value = eposta;
        });
      }
      girisCiz(E.hataMetni(h));
      var g = E.$('#g-eposta'); if (g) g.value = eposta;
    });
  }
  function kayitOl() {
    var isim = E.$('#g-isim').value.trim(), kunye = E.$('#g-kunye').value.trim().toLowerCase();
    var eposta = E.$('#g-eposta').value.trim(), sifre = E.$('#g-sifre').value;
    var no = formNo;
    function geri(m, n) {
      if (no !== formNo || girisModu !== 'kayit' || E.$('#giris').hidden) return;
      mesgul(false); kayitGit(n); hataYaz(m);
    }
    for (var i = 0; i < 4; i++) { var h = kayitDenetle(i); if (h) return geri(h, i); }
    mesgul(true, 'Künyen nakşediliyor...');
    E.rpc('kunye_musait', { p_kunye: kunye }).then(function (bos) {
      if (no !== formNo || E.$('#giris').hidden) return;
      if (!bos) throw new Error('kunye_dolu');
      return E.sb.auth.signUp({ email: eposta, password: sifre, options: { data: { isim: isim, kunye: kunye } } });
    }).then(function (r) {
      if (!r || no !== formNo || E.$('#giris').hidden) return;
      if (r.error) throw r.error;
      var u = r.data && r.data.user;
      if (u && u.identities && u.identities.length === 0) throw new Error('already registered');
      if (!(r.data && r.data.session)) {
        kodBilgi = { eposta: eposta, tur: 'signup' };
        girisModu = 'kod';
        girisCiz();
        sayacBaslat();
      }
      // oturum geldiyse devamı dinleyicide
    }).catch(function (h) { var m = String(h && h.message); geri(E.hataMetni(h), /kunye_dolu/.test(m) ? 1 : /already registered|email/i.test(m) ? 2 : 3); });
  }

  // ---- kod ekranı ----
  function sayacBaslat() {
    if (kodBilgi) kodBilgi.bitis = Date.now() + 60000;
    clearInterval(sayacZ);
    sayacZ = setInterval(sayacCiz, 1000);
    sayacCiz();
  }
  function sayacCiz() {
    var b = E.$('#k-tekrar');
    if (!b || !kodBilgi) { clearInterval(sayacZ); return; }
    var kalan = Math.max(0, Math.ceil(((kodBilgi.bitis || 0) - Date.now()) / 1000));
    b.disabled = kalan > 0;
    b.innerHTML = kalan > 0 ? 'Yeni kodu <b>' + kalan + ' sn</b> sonra isteyebilirsin' : 'Kod gelmedi mi? <b>Yeniden gönder</b>';
    if (!kalan) clearInterval(sayacZ);
  }
  function kodCiz(mesaj, tur) {
    if (!kodBilgi) { girisModu = 'giris'; return girisCiz(mesaj, tur); }
    var g = yeniForm(), no = formNo, kayit = kodBilgi.tur === 'signup';
    var kutular = '';
    for (var i = 0; i < KOD_BOY; i++) kutular += '<span></span>';
    g.innerHTML = '<h2>' + (kayit ? 'E-postanı tasdik et' : 'Şifreni sıfırla') + '</h2>' +
      '<p class="kod-acik"><b>' + esc(kodBilgi.eposta) + '</b> adresine ' + KOD_BOY + ' haneli bir kod gönderdik. Gelen kutunu ve gereksiz klasörünü kontrol et.</p>' +
      ust(mesaj, tur) +
      '<label class="kod-kap"><input id="k-kod" inputmode="numeric" autocomplete="one-time-code" maxlength="' + KOD_BOY + '" aria-label="Kod">' +
      '<div class="kod-kutu">' + kutular + '</div></label>' +
      '<button class="dugme" id="g-dugme" disabled>' + (kayit ? 'Tasdik et ve gir' : 'Devam') + '</button>' +
      '<button class="gecis" id="k-tekrar"></button>' +
      '<button class="gecis ince" id="k-geri">' + ikon('arrow-left') + (kayit ? 'Farklı bir e-posta kullan' : 'Girişe dön') + '</button>';
    girisGoster(g);
    var inp = E.$('#k-kod'), kutu = E.$('.kod-kutu', g), dgm = E.$('#g-dugme'), onceki = 0;
    function ciz() {
      var v = inp.value;
      [].forEach.call(kutu.children, function (k, i) {
        k.textContent = v[i] || '';
        k.className = (i === v.length && document.activeElement === inp ? 'imlec' : '') + (v[i] ? ' dolu' : '');
      });
      if (v.length !== onceki) { E.sahne.oran(kodPay()); if (v.length > onceki) { if (v.length === KOD_BOY) E.sahne.vur(); } onceki = v.length; }
      dgm.disabled = v.length !== KOD_BOY;
    }
    inp.oninput = function () {
      var v = inp.value.replace(/\D/g, '').slice(0, KOD_BOY);
      if (v !== inp.value) inp.value = v;
      ciz();
      if (v.length === KOD_BOY) dogrula();
    };
    inp.onfocus = inp.onblur = ciz;
    dgm.onclick = dogrula;
    E.$('#k-tekrar').onclick = tekrarGonder;
    E.$('#k-geri').onclick = function () {
      clearInterval(sayacZ);
      sifreYenile = false;
      var e = kodBilgi ? kodBilgi.eposta : '';
      girisModu = kayit ? 'kayit' : 'giris'; if (kayit) kayitAdim = 2; kodBilgi = null; girisCiz();
      var x = E.$('#g-eposta'); if (x) x.value = e;
    };
    sayacCiz(); ciz();
    setTimeout(function () { if (no === formNo && inp.isConnected) inp.focus(); }, 200);
  }
  function dogrula() {
    var inp = E.$('#k-kod'), kod = inp ? inp.value : '';
    if (!kodBilgi || kod.length !== KOD_BOY) return;
    var kayit = kodBilgi.tur === 'signup', no = formNo;
    mesgul(true, 'Kod tasdik ediliyor...');
    inp.disabled = true; E.$('.kod-kutu').classList.add('bakiliyor');
    if (!kayit) sifreYenile = true;
    E.sb.auth.verifyOtp({ email: kodBilgi.eposta, token: kod, type: kayit ? 'signup' : 'recovery' }).then(function (r) {
      if (no !== formNo || E.$('#giris').hidden) return;
      if (r.error) throw r.error;
      E.$('.kod-kutu').className = 'kod-kutu oldu'; E.dokun('basari'); E.sahne.oran(1).bicim('check-decagram'); E.sahne.vur();
      if (kayit) { clearInterval(sayacZ); kodBilgi = null; girisModu = 'giris'; }   // oturum geldi: dinleyici meclise alır
      else { girisModu = 'yeniSifre'; girisCiz(); }
    }).catch(function (h) {
      if (no !== formNo || E.$('#giris').hidden) return;
      sifreYenile = false;
      girisCiz(E.hataMetni(h));
      var k = E.$('.kod-kutu'); if (k) { k.classList.add('salla'); setTimeout(function () { k.classList.remove('salla'); }, 500); }
    });
  }
  function tekrarGonder() {
    if (!kodBilgi) return;
    var b = E.$('#k-tekrar'); if (b) b.disabled = true;
    var is = kodBilgi.tur === 'signup'
      ? E.sb.auth.resend({ type: 'signup', email: kodBilgi.eposta })
      : E.sb.auth.resetPasswordForEmail(kodBilgi.eposta);
    var istek=kodBilgi, no=formNo;
    is.then(function (r) {
      if (no!==formNo || istek!==kodBilgi || girisModu!=='kod' || E.$('#giris').hidden) return;
      if (r && r.error) throw r.error;
      girisCiz('Yeni kod gönderildi.', 'bilgi');
      sayacBaslat();
    }).catch(function (h) { if (no===formNo && istek===kodBilgi && girisModu==='kod' && !E.$('#giris').hidden) girisCiz(E.hataMetni(h)); });
  }

  // ---- şifremi unuttum ----
  function unuttumCiz(mesaj, tur) {
    var g = yeniForm(), no = formNo;
    g.innerHTML = '<h2>Şifreni mi unuttun?</h2>' +
      '<p class="kod-acik">Kayıtlı e-posta adresini yaz, sana şifreni sıfırlaman için bir kod gönderelim.</p>' + ust(mesaj, tur) +
      '<input class="alan" id="g-eposta" type="email" placeholder="E-posta" autocapitalize="none" autocomplete="email" spellcheck="false">' +
      '<button class="dugme" id="g-dugme">Kod gönder</button>' +
      '<button class="gecis ince" id="k-geri">' + ikon('arrow-left') + 'Girişe dön</button>';
    girisGoster(g);
    E.$('#k-geri').onclick = function () { var e = E.$('#g-eposta').value; girisModu = 'giris'; girisCiz(); E.$('#g-eposta').value = e; };
    E.$('#g-eposta').onkeydown = function (o) { if (o.key === 'Enter') E.$('#g-dugme').click(); };
    E.$('#g-dugme').onclick = function () {
      var eposta = E.$('#g-eposta').value.trim();
      if (!/^\S+@\S+\.\S+$/.test(eposta)) { unuttumCiz('Geçerli bir e-posta adresi yaz.'); E.$('#g-eposta').value = eposta; return; }
      var istekNo = formNo;
      mesgul(true, 'Kod gönderiliyor...');
      E.sb.auth.resetPasswordForEmail(eposta).then(function (r) {
        if (istekNo !== formNo || E.$('#giris').hidden) return;
        if (r.error) throw r.error;
        kodBilgi = { eposta: eposta, tur: 'recovery' };
        girisModu = 'kod'; girisCiz(); sayacBaslat();
      }).catch(function (h) {
        if (istekNo !== formNo || E.$('#giris').hidden) return;
        unuttumCiz(E.hataMetni(h)); E.$('#g-eposta').value = eposta;
      });
    };
    setTimeout(function () { var e = E.$('#g-eposta'); if (no === formNo && e && !e.value) e.focus(); }, 200);
  }

  // ---- yeni şifre ----
  function yeniSifreCiz(mesaj, tur) {
    var g = yeniForm();
    g.innerHTML = '<h2>Yeni şifreni belirle</h2>' +
      '<p class="kod-acik">Kimliğin tasdik edildi. Artık yeni bir şifre seçebilirsin.</p>' + ust(mesaj, tur) +
      sifreAlani('y-sifre', 'Yeni şifre', 'new-password') +
      '<div class="guc"><i></i><span>En az 8 karakter; harf ve rakam karıştır.</span></div>' +
      sifreAlani('y-sifre2', 'Yeni şifre (tekrar)', 'new-password') +
      '<button class="dugme" id="g-dugme">Şifreyi kaydet ve gir</button>';
    girisGoster(g);
    gozBagla(g);
    E.$('#y-sifre').oninput = function () { gucCiz(E.$('#y-sifre').value, E.$('.guc', g)); };
    E.$('#g-dugme').onclick = function () {
      var s1 = E.$('#y-sifre').value, s2 = E.$('#y-sifre2').value;
      if (s1.length < 8) return yeniSifreCiz('Şifre en az 8 karakter olmalı.');
      if (s1 !== s2) return yeniSifreCiz('İki şifre birbirini tutmuyor.');
      var no = formNo;
      mesgul(true, 'Şifre mühürleniyor...');
      E.sb.auth.updateUser({ password: s1 }).then(function (r) {
        if (no !== formNo || E.$('#giris').hidden) return;
        if (r.error) throw r.error;
        sifreYenile = false; kodBilgi = null; girisModu = 'giris';
        return E.sb.auth.getSession().then(function (x) {
          if (no !== formNo || E.$('#giris').hidden) return;
          var o = x && x.data && x.data.session;
          if (o) { iceriAl(o); }
          else girisCiz('Şifren yenilendi. Yeni şifrenle meclise gir.', 'bilgi');
        });
      }).catch(function (h) {
        if (no !== formNo || E.$('#giris').hidden) return;
        yeniSifreCiz(E.hataMetni(h));
      });
    };
  }

  // ---------- Oturum ----------
  // misafir modundan giriş/kayıt ekranına dönüş
  E.girisGoster = function (mod) {
    girisModu = mod === 'kayit' ? 'kayit' : 'giris'; kayitAdim = 0;
    E.$('#acilis').hidden = true;
    girisCiz();
  };
  function iceriAl(oturum) {
    if (E.misafir && E.misafirKapat) E.misafirKapat();
    if (girenKimlik && oturum.user && girenKimlik === oturum.user.id) { E.oturum = oturum; return; }
    if (girenKimlik) { canliDurdur(); E.filmSonu = null; if (E.gecisBitir) E.gecisBitir(); if (E._emanetKapat) E._emanetKapat(); E.bellekTemizle(); E.ben = null; }
    girenKimlik = oturum.user ? oturum.user.id : null;
    E.oturum = oturum;
    E.$('#acilis').hidden = false;
    if (!E.$('#giris').hidden) { (document.activeElement && document.activeElement.blur && document.activeElement.blur()); E.gecisPerdesi(false); }
    posta=''; formNo++; E.$('#giris').hidden = true; E.$('#giris').replaceChildren();
    if (E.acilisKaydet) setTimeout(E.acilisKaydet, 1500);
    E.yerelAc(girenKimlik);
    var kayit=E.yerel('ben');
    if (kayit && E.tercih('biyometrik') !== '1' && E.tercih('tanitim2_' + kayit.id)) {   // tanıtımı henüz görmediyse önce sunucuya sorulur
      E.ben=kayit;
      if (!E.emanetGerekli()) {
        E.veri.hizli=true; E.$('#acilis').hidden=true; meclisiAc();
      } else E.ben=null;
    }
    profiliBekle(0);
  }
  function profiliBekle(deneme) {
    var hesap = E.veri;
    // Sunucu susarsa açılışta bekletme: kayıtlı içerik varsa onunla açılır, yoksa "Tekrar dene" çıkar
    Promise.race([E.rpcTek('ben'), new Promise(function (_, red) { setTimeout(function () { red(new Error('Failed to fetch')); }, E.yerel('ben') ? 6000 : 15000); })]).then(function (b) {
      if (hesap !== E.veri) return;
      if (!b) {
        if (hesap.hizli) { E.bellekTemizle(); E.cikisYap(); return; }
        // profil tetikleyicisi birkaç yüz ms gecikebilir
        if (deneme < 4) return setTimeout(function () { if (hesap === E.veri) profiliBekle(deneme + 1); }, 700);
        throw new Error('Künyen bulunamadı.');
      }
      E.ben = b;
      if (b.uzak || b.uzlet || E.emanetGerekli()) {
        canliDurdur(); E.bellekTemizle(); E.ben=b; hesap = E.veri;
        if (!b.uzak) E.yerelAc(b.id);
      } else {
        E.yerel('ben',b);
        if (hesap.hizli) { E.rozetCiz(); return; }
      }
      if (b.uzak) { E.$('#acilis').hidden = true; uzakEkrani(); return; }
      var ilerle = function () {
        if (E.emanetGerekli && E.emanetGerekli()) { E.$('#acilis').hidden = true; E.emanetSihirbaz(meclisiAc); return; }
        E.tanitimBak().then(function (goster) {
          if (hesap !== E.veri || !E.ben || E.ben.id !== b.id) return;
          E.$('#acilis').hidden = true;
          if (goster) E.emanetSihirbaz(meclisiAc, { bir: true }); else meclisiAc();
        });
      };
      if (b.uzlet && E.uzletEkrani) { E.$('#acilis').hidden = true; E.uzletEkrani(ilerle); return; }
      ilerle();
    }).catch(function (h) {
      if (hesap !== E.veri) return;
      E.$('#acilis').hidden = true;
      if (/giris_gerekli|JWT|token|401/i.test(String(h && h.message))) { E.bellekTemizle(); E.cikisYap(); return; }
      if (hesap.hizli) return;
      var kayit = E.yerel('ben');              // internet yok ama kayıtlı içerik var: onunla aç
      if (kayit && kayit.id === girenKimlik && E.tercih('biyometrik') !== '1') { E.ben = kayit; if (!E.emanetGerekli()) { hesap.hizli = true; meclisiAc(); return; } E.ben = null; }
      var a = E.$('#acilis');
      a.hidden = false;
      a.innerHTML = ikon('wifi-off') + '<span>' + esc(E.hataMetni(h)) + '</span><button class="tekrar" id="a-tekrar">Tekrar dene</button><button class="tekrar" id="a-cik" style="margin-top:0">Çıkış yap</button>';
      E.$('#a-tekrar').onclick = function () { a.innerHTML = ikon('star-crescent') + '<span>Meclise bağlanılıyor...</span>'; profiliBekle(0); };
      E.$('#a-cik').onclick = function () { E.cikisYap(); };
    });
  }
  function meclisiAc() {
    (function () {
      E.ekran = 'sura';
      E.kabukCiz();
      E.git('sura');
      canliBaslat();
      E.kuyruk.ac();
      if (E.tercih('biyometrik') === '1') kilitle();
      // Giriş filmi oynuyorsa izin ve güncelleme pencereleri filmin bitmesini bekler
      var hesap = E.veri, bu = function (f) { return function () { if (hesap === E.veri && E.oturum && f) f(); }; };   // bu arada çıkıldıysa çalışmasın
      var sonra = bu(function () {
        E.bildirimKur();
        setTimeout(bu(window.E_bildirimAc), 300);
        setTimeout(bu(function () { if (E.guncellemeDenetle) E.guncellemeDenetle(false); }), 2500);
      });
      if (E.filmde) E.filmSonu = sonra; else sonra();
      setTimeout(bu(function () { if (E.oturumKaydet) E.oturumKaydet(); if (E.ben && E.tercih('tanitim2_' + E.ben.id) === '0') E.tanitimGoruldu(E.ben.id); }), 1500);
    })();
  }
  // meclisten uzaklaştırılan yoldaş
  function uzakEkrani() {
    E.bellekTemizle();
    canliDurdur();
    var a = E.$('#acilis');
    a.hidden = false;
    a.innerHTML = '<div class="uzak-ekran">' + ikon('shield-off-outline') + '<b>Meclisten uzaklaştırıldın</b>' +
      '<span>Hesabın, Adap ve Usul\'e aykırı davranışlar nedeniyle yönetim tarafından kapatıldı. Bir yanlışlık olduğunu düşünüyorsan erkamsocialmedya@gmail.com adresine yaz.</span>' +
      '<button class="tekrar" id="u-cik">Çıkış Yap</button></div>';
    E.$('#u-cik').onclick = function () { E.cikisYap(); };
  }
  E.uzakEkrani = uzakEkrani;
  function disariAl() {
    canliDurdur();
    E.oturum = null; E.ben = null; girenKimlik = null;
    E.filmSonu = null; if (E.gecisBitir) E.gecisBitir();
    if (E._emanetKapat) E._emanetKapat();
    E.bellekTemizle();
    var kl = E.$('.muhurlu'); if (kl) kl.parentNode.removeChild(kl);
    var a = E.$('#acilis'); a.hidden = true; a.innerHTML = ikon('star-crescent') + '<span>Meclise bağlanılıyor...</span>';
    sifreYenile = false; kodBilgi = null; clearInterval(sayacZ);
    girisModu = 'karsilama';
    girisCiz();
  }
  E.cikisYap = function () {
    E.yerelSil();
    // Yeni girişte tanıtım işareti yine sunucudan sorulur; sunucuya yazılamamış olan (0) bekler
    try { Object.keys(localStorage).filter(function (k) { return /^erkam_tanitim/.test(k) && localStorage.getItem(k) !== '0'; }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* depolama kapalı */ }
    var once = E._fcm ? E.rpc('cihaz_sil', { p_token: E._fcm }).catch(function () {}) : Promise.resolve();
    E._fcm = null;
    try { if (window.Android && Android.bildirimDurdur) Android.bildirimDurdur(); } catch (e) { /* yok */ }
    return once.then(function () { return E.sb.auth.signOut(); }).catch(function () { /* yine de yerelde kapat */ }).then(function () { if (E.oturum || !E.$('.g-form')) disariAl(); });
  };

  // ---------- Canlı bağlantı + nabız ----------
  var isik, kontrol, gecikme;
  E.isikGonder = function () {
    try { if (isik && isik.send) Promise.resolve(isik.send({type:'broadcast',event:'yeni',payload:{}})).catch(function () {}); } catch (_) {}
  };
  E.yeniKelamKontrol = function () {
    if (document.hidden || !E._suraListe || E.$('.muhurlu')) return;
    var kalan=5000-(Date.now()-(E.veri.kontrol||0));
    clearTimeout(gecikme); gecikme=null;
    if (kalan>0) { gecikme=setTimeout(E.yeniKelamKontrol,kalan); return; }
    E._suraListe.kontrol();
  };
  function isikBaslat() {
    kontrol=setInterval(E.yeniKelamKontrol,20000);
    try {
      isik=E.sb.channel('sura-isik');
      isik.on('broadcast',{event:'yeni'},function () {
        if (!gecikme) gecikme=setTimeout(E.yeniKelamKontrol,Math.random()*2000);
      }).subscribe();
    } catch (_) { isik=null; }
  }
  E.misafirIsik=isikBaslat;
  E.isikDurdur=function () {
    clearTimeout(gecikme); clearInterval(kontrol); gecikme=null;
    try { if (isik) E.sb.removeChannel(isik); } catch (_) {}
    isik=null;
  };
  function haber(o,mesaj) {
    if (E.tercih('bildirim')==='0') return;
    var h=E.veri, r=o && o.new || {};
    var ad=mesaj?'sohbet_listesi':'bildirim_listesi';
    E.rpcTek(ad,mesaj?undefined:{p_limit:60}).then(function (l) {
      if (h!==E.veri || !l || !l.length) return;
      if (mesaj) {
        var id=r.gonderen||r.gonderici||r.kimden;
        var s=id?l.find(x=>x.kisi && x.kisi.id===id):l.find(x=>x.okunmamis && !x.benden);
        var t=E.yigin[E.yigin.length-1];
        if (s && (!t || t.kisiId!==s.kisi.id)) E.fener.haber('mesaj',s.kisi,'',r.icerik||s.son);
      } else {
        var b=r.id?l.find(x=>String(x.id)===String(r.id)):l[0];
        if (b) E.bildirimFener(b);
      }
    }).catch(function () {});
  }
  var ozelKanal = null;
  function canliBaslat() {
    canliDurdur();
    isikBaslat();
    var hesap=E.veri, kimlik = E.ben.id;
    try {
      kanal = E.sb.channel('yoldas-' + kimlik)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mesajlar', filter: 'alici=eq.' + kimlik }, function (o) {
          if (hesap!==E.veri) return;
          var ust = E.yigin[E.yigin.length - 1];
          if (ust && ust.ad === 'sohbet' && ust.yenile) { if (ust.gel) ust.gel(o && o.new); ust.yenile(); }
          haber(o,true);
          E.beniYenile();
          if (E.ekran === 'mesajlar') E.sohbetleriYukle();
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bildirimler', filter: 'alici=eq.' + kimlik }, function (o) {
          if (hesap!==E.veri) return;
          haber(o,false); E.beniYenile();
        })
        .subscribe(function (durum) { if (hesap!==E.veri) return;
          E.canli=durum==='SUBSCRIBED';
          E.yigin.forEach(t=>{ if (t.yokla) t.yokla(); }); });
    } catch (e) { kanal = null; }
    // Yalnız bu hesaba açık kanal: karşı taraf gönderimi geri alınca haber gelir
    try {
      var kur = function () {
        if (hesap !== E.veri) return;
        ozelKanal = E.sb.channel('kisi:' + kimlik, { config: { private: true } }).on('broadcast', { event: 'sil' }, function (o) {
          if (hesap !== E.veri || !o || !o.payload) return;
          E.mesajGitti(o.payload.id); if (E.ekran === 'mesajlar') E.sohbetleriYukle();
        }).on('broadcast', { event: 'guncel' }, function (o) {       // ifade ya da düzenleme
          if (hesap === E.veri && o && o.payload) E.mesajGuncel(o.payload.id);
        }).subscribe();
      }, izin = E.sb.realtime && E.sb.realtime.setAuth ? E.sb.realtime.setAuth() : null;
      if (izin && izin.then) izin.then(kur, kur); else kur();
    } catch (e) { ozelKanal = null; }
    // canlı bağlantı kopsa bile sayaçlar güncel kalsın
    nabiz = setInterval(function () {
      if (document.hidden || !E.oturum) return;
      var onceki = E.ben ? E.ben.okunmamis_mesaj : 0;
      E.beniYenile().then(function () {
        if (E.ben && E.ben.okunmamis_mesaj > onceki && E.ekran === 'mesajlar' && !E.yigin.length) E.sohbetleriYukle();
      });
    }, 30000);
  }
  function canliDurdur() {
    if (ozelKanal) { try { E.sb.removeChannel(ozelKanal); } catch (e) { /* kapanmış */ } ozelKanal = null; }
    E.isikDurdur(); E.canli=false;
    clearInterval(nabiz); nabiz = null;
    if (kanal) { try { E.sb.removeChannel(kanal); } catch (e) { /* kapalı */ } kanal = null; }
  }
  // Uygulamaya dönünce ya da bağlantı gelince kaçırılanlar kendiliğinden gelir
  // Biyometrik mühür açıkken uygulama bir dakikadan uzun arka planda kaldıysa dönüşte yeniden sorulur
  var ayrilis = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { ayrilis = Date.now(); return; }
    var sure = ayrilis ? Date.now() - ayrilis : 0; ayrilis = 0;
    if (sure > 60000 && E.ben && E.oturum && !E.misafir && !E.filmde && E.tercih('biyometrik') === '1') kilitle();
  });
  function yetis() {
    if (document.hidden || E.$('.muhurlu')) return;     // mühürlüyken açık sohbet okundu sayılmasın
    E.yeniKelamKontrol();
    if (E.oturum && E.ben) {
      E.beniYenile();
      if (E.ekran === 'mesajlar') E.sohbetleriYukle();
      var ust = E.yigin[E.yigin.length - 1];
      if (ust && ust.ad === 'sohbet' && ust.yenile) ust.yenile();
    }
  }
  document.addEventListener('visibilitychange', yetis);
  addEventListener('online', yetis);

  // ---------- Biyometrik mühür ----------
  var biyoGeri = null;
  window.E_biyometrikSonuc = function (tamam) {
    var f = biyoGeri; biyoGeri = null;
    if (f) f(!!tamam);
  };
  E.biyometrikSor = function (geri) {
    biyoGeri = geri;
    try {
      if (window.Android && Android.biyometrikSor) { Android.biyometrikSor(); return; }
    } catch (e) { /* köprü yok */ }
    biyoGeri = null; geri(false);
  };
  function kilitle() {
    if (E.$('.muhurlu')) return;
    var durum = 'yok';
    try { if (window.Android && Android.biyometrikDurum) durum = Android.biyometrikDurum(); } catch (e) { /* köprü yok */ }
    if (durum !== 'var') return; // donanım yoksa kullanıcıyı dışarıda bırakma
    var el = document.createElement('div');
    el.className = 'muhurlu';
    el.innerHTML = ikon('fingerprint') + '<h3>ERKAM: Kimliğini Tasdik Et</h3><p>Meclise girmek için biyometrik mührünü bas.</p>' +
      '<button id="m-ac">Mührü Bas</button><button class="ince" id="m-cik">Şifre Kullan (çıkış yap)</button>';
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    E.$('#uyg').appendChild(el);
    function dene() {
      E.biyometrikSor(function (tamam) { if (tamam && el.parentNode) { el.parentNode.removeChild(el); E.fener.guncelle(); yetis(); } });
    }
    E.$('#m-ac', el).onclick = dene;
    E.$('#m-cik', el).onclick = function () { E.cikisYap(); };
    setTimeout(dene, 250);
  }

  // ---------- Başlat ----------
  function baslat() {
    E.temaUygula();
    E.$('#acilis').innerHTML = ikon('star-crescent') + '<span>Meclise bağlanılıyor...</span>';
    if (!window.supabase || !window.supabase.createClient) {
      E.$('#acilis').innerHTML = ikon('alert-circle-outline') + '<span>Uygulama dosyaları eksik yüklendi. Uygulamayı yeniden kur.</span>';
      return;
    }
    if (!window.ERKAM_AYAR || /^__/.test(window.ERKAM_AYAR.anahtar || '')) {
      E.$('#acilis').innerHTML = ikon('wifi-off') + '<span>Sunucu anahtarı henüz eklenmedi. Bu sürüm meclise bağlanamaz.</span>';
      return;
    }
    E.baglan();
    E.acilisIsigi();
    E.sb.auth.onAuthStateChange(function (olay, oturum) {
      // dinleyici içinde doğrudan sunucu çağrısı yapma: bir sonraki tura bırak
      setTimeout(function () {
        if (olay === 'INITIAL_SESSION') { if (oturum) iceriAl(oturum); return; }
        if (olay === 'SIGNED_OUT' || !oturum) { if (E.oturum || E.$('#acilis') && !E.$('#acilis').hidden && !E.$('.g-form')) disariAl(); return; }
        if (olay === 'TOKEN_REFRESHED' || olay === 'USER_UPDATED') { E.oturum = oturum; return; }
        if (sifreYenile || olay === 'PASSWORD_RECOVERY') { E.oturum = oturum; return; }   // önce yeni şifre seçilsin
        iceriAl(oturum);
      }, 0);
    });
    E.sb.auth.getSession().then(function (r) {
      var o = r && r.data && r.data.session;
      if (o) iceriAl(o);
      else {
        E.$('#acilis').hidden = true;
        if (!E.misafir && (E.$('#giris').hidden || !E.$('.g-form'))) girisCiz();
        if (E.acilisKaydet) E.acilisKaydet();
      }
    }).catch(function () {
      E.$('#acilis').hidden = true;
      if (!E.misafir && (E.$('#giris').hidden || !E.$('.g-form'))) girisCiz();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baslat);
  else baslat();
})();

// ---------- Anlık bildirim (Firebase) ----------
(function () {
  var E = window.E;
  E.bildirimAcik = function () { return E.tercih('bildirim') !== '0'; };
  var bekleyen, zamanlayici, etkinHesap;
  var araliklar = [5000, 30000, 120000, 600000];
  var anahtar = 'erkam.bekleyenJeton';
  function iptal() {
    clearTimeout(zamanlayici);
    bekleyen = null;
    try { localStorage.removeItem(anahtar); } catch (_) {}
  }
  function kaydet() {
    var b = bekleyen;
    if (!b || b.suruyor) return;
    if (!E.ben || E.ben.id !== b.id || E._fcm !== b.t || !E.bildirimAcik()) return iptal();
    if (navigator.onLine === false) return;
    clearTimeout(zamanlayici);
    var kalan = b.vakit - Date.now();
    if (kalan > 0) { zamanlayici = setTimeout(kaydet, kalan); return; }
    b.suruyor = true;
    E.rpc('cihaz_kaydet', { p_token: b.t }).then(function () {
      if (bekleyen === b) iptal();
    }, function () {
      if (bekleyen !== b) return;
      b.suruyor = false;
      var sure = araliklar[Math.min(b.adim++, araliklar.length - 1)];
      b.vakit = Date.now() + sure;
      zamanlayici = setTimeout(kaydet, sure);
    });
  }
  window.addEventListener('online', kaydet);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kaydet(); });

  // Çıkış sırasında Firebase'den geç gelen jetonu da yok say.
  var cikis = E.cikisYap;
  E.cikisYap = function () {
    etkinHesap = null;
    iptal();
    return cikis();
  };
  E.bildirimKur = function () {
    if (!window.Android || !Android.bildirimBaslat || !E.bildirimAcik() || !E.ben) return;
    etkinHesap = E.ben.id;
    try {
      var eski = JSON.parse(localStorage.getItem(anahtar));
      if (eski && eski.id === etkinHesap) window.E_bildirimToken(eski.t);
      else if (eski) iptal();
    } catch (_) {}
    E.rpc('firebase_ayar').then(function (a) {
      if (a && a.apiKey && E.ben && E.ben.id === etkinHesap && E.bildirimAcik()) Android.bildirimBaslat(JSON.stringify(a));
    }, function () { /* sunucu ayarı yok */ });
  };
  window.E_bildirimToken = function (t) {
    if (!t || !E.ben || E.ben.id !== etkinHesap || !E.bildirimAcik()) return;
    E._fcm = t;
    if (bekleyen && bekleyen.t === t && bekleyen.id === etkinHesap) return;
    iptal();
    bekleyen = { id: etkinHesap, t: t, adim: 0, vakit: 0 };
    try { localStorage.setItem(anahtar, JSON.stringify(bekleyen)); } catch (_) {}
    kaydet();
  };
  // bildirime dokununca ilgili yere git
  window.E_bildirimAc = function () {
    if (!window.Android || !Android.bekleyenHedef || !E.ben) return;
    var h = Android.bekleyenHedef();
    if (!h) return;
    var i = h.indexOf(':'), tur = h.slice(0, i), d = h.slice(i + 1);
    if (!d || d === 'null') return;
    if (tur === 'kelam') E.kelamSayfa(d);
    else if (tur === 'profil') E.yoldasSayfa(d);
    else if (tur === 'oda') E.odaSayfa(d);
    else if (tur === 'davet') E.is.bildirimler();
    else if (tur === 'sohbet') {
      E.rpc('profil_getir', { p_kunye: d }).then(function (p) {
        if (p) E.sohbetSayfa(p.profil || p);
      }).catch(function () { E.yoldasSayfa(d); });
    }
  };
})();
