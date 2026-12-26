// ERKAM — çekirdek: yardımcılar, sunucu bağlantısı, gezinme altyapısı
(function () {
  'use strict';

  var E = window.E = {
    ben: null,          // profilim (ben() sonucu)
    oturum: null,       // supabase oturumu
    ekran: 'sura',      // kabuktaki etkin ekran
    yigin: [],          // üst üste açılan tam ekran sayfalar
    katmanlar: [],      // alt sayfalar / pencereler
    ayar: {}
  };

  // ---------- küçük yardımcılar ----------
  E.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  E.ikon = function (ad, sinif) {
    var c = (window.IKON_CIZGI || {})[ad]; if (c) return '<svg class="ik cz' + (sinif ? ' ' + sinif : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + c + '</svg>';
    var d = (window.IKON || {})[ad] || (window.IKON || {})['alert-circle-outline'] || '';
    return '<svg class="ik' + (sinif ? ' ' + sinif : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  };
  E.$ = function (sec, kok) { return (kok || document).querySelector(sec); };
  E.$$ = function (sec, kok) { return Array.prototype.slice.call((kok || document).querySelectorAll(sec)); };

  E.gorselUrl = function (yol) {
    if (!yol) return '';
    return E.ayar.url + '/storage/v1/object/public/gorseller/' + yol.split('/').map(encodeURIComponent).join('/');
  };
  E.avatar = function (kisi, ek) {
    var ic = kisi && kisi.avatar_yol
      ? '<img decoding="async" src="' + E.esc(E.gorselUrl(kisi.avatar_yol)) + '" alt="" loading="lazy">'
      : E.ikon('account-circle');
    return '<span class="avatar' + (ek ? ' ' + ek : '') + '">' + ic + '</span>';
  };

  var AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  var GUNLER = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  function iki(n) { return (n < 10 ? '0' : '') + n; }
  E.saat = function (t) { var d = new Date(t); return isNaN(d) ? '' : iki(d.getHours()) + ':' + iki(d.getMinutes()); };
  // "10 dk önce", "1 saat önce", "1 gün önce"
  E.once = function (t) {
    var d = new Date(t), sn = (Date.now() - d.getTime()) / 1000;
    if (isNaN(sn)) return '';
    if (sn < 60) return 'Şimdi';
    if (sn < 3600) return Math.floor(sn / 60) + ' dk önce';
    if (sn < 86400) return Math.floor(sn / 3600) + ' saat önce';
    if (sn < 86400 * 7) return Math.floor(sn / 86400) + ' gün önce';
    return d.getDate() + ' ' + AYLAR[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
  };
  // kelam kartı için X tarzı kısa süre: şimdi, 5dk, 3s, 11 Kas, 11 Kas 2025
  E.kelamSure = function (t) {
    var d = new Date(t), sn = (Date.now() - d.getTime()) / 1000;
    if (isNaN(sn)) return '';
    if (sn < 60) return 'şimdi';
    if (sn < 3600) return Math.floor(sn / 60) + 'dk';
    if (sn < 86400) return Math.floor(sn / 3600) + 's';
    return d.getDate() + ' ' + AYLAR[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
  };
  // kelam detayı için tam zaman: "00:44 · 12 Kas 2026"
  E.tamZaman = function (t) {
    var d = new Date(t);
    if (isNaN(d)) return '';
    return '<b>' + E.saat(t) + '</b> · ' + d.getDate() + ' ' + AYLAR[d.getMonth()] + ' ' + d.getFullYear();
  };
  // sohbet listesi için: "10:45", "Dün", "Pzt", "3 Kas"
  E.kisaZaman = function (t) {
    var d = new Date(t), b = new Date();
    if (isNaN(d)) return '';
    var gun = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (gun <= 0) return E.saat(t);
    if (gun === 1) return 'Dün';
    if (gun < 7) return GUNLER[d.getDay()];
    return d.getDate() + ' ' + AYLAR[d.getMonth()];
  };
  E.gunAdi = function (t) {
    var d = new Date(t), b = new Date();
    if (isNaN(d)) return '';
    var gun = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (gun <= 0) return 'Bugün';
    if (gun === 1) return 'Dün';
    return d.getDate() + ' ' + AYLAR[d.getMonth()] + ' ' + d.getFullYear();
  };

  // ---------- tost ----------
  E.tost = function (metin, tur, dugme) {        // dugme: {ad, is} — ör. Geri al
    var kutu = E.$('#tost');
    if (!kutu) return;
    // aynı uyarı zaten ekrandaysa ikinci kez gösterme
    for (var i = 0; i < kutu.children.length; i++) if (kutu.children[i].textContent === metin) return;
    if (tur === 'kotu' && E.hataTitre) E.hataTitre();
    var el = document.createElement('div');
    if (tur) el.className = tur;
    el.textContent = metin;
    function kapat() { if (el._git) return; el._git = true; el.classList.add('gidiyor'); setTimeout(function () { el.remove(); }, 170); }
    if (tur === 'sil') el.insertAdjacentHTML('afterbegin', E.ikon('delete-outline'));
    if (dugme) { var d = document.createElement('button'); d.textContent = dugme.ad; d.onclick = function () { kapat(); dugme.is(); }; el.classList.add('tost-is'); el.appendChild(d); }
    kutu.appendChild(el);
    setTimeout(kapat, dugme ? 5000 : 3200);
  };

  // Sonucu ekranda görünen işte yazı çıkmaz, yalnız E.dokun('basari'). Ekranda izi kalmayan işte (şifre, şikâyet) basılan düğme
  // kısa bir an onay işaretine döner, sonra sonra() çalışır. E.tost: hata, geri alma ve başka yerden görülmeyen bilgi içindir.
  E.oldu = function (dugme, yazi, sonra) {
    dugme.disabled = true; dugme.classList.add('oldu'); dugme.innerHTML = E.ikon('check') + '<span>' + E.esc(yazi) + '</span>'; dugme.setAttribute('role', 'status'); E.dokun('basari');
    setTimeout(sonra, 750);
  };

  // ---------- hata çevirisi ----------
  var HATA = {
    giris_gerekli: 'Oturumun kapanmış. Meclise yeniden gir.',
    cok_hizli: 'Çok hızlısın yoldaş. Biraz soluklan, sonra tekrar dene.',
    kunye_dolu: 'Bu künye başka bir yoldaşa ait.',
    kunye_gecersiz: 'Künye 3-20 karakter olmalı; yalnızca küçük harf, rakam ve alt çizgi.',
    isim_gecersiz: 'İsim 2-40 karakter olmalı.',
    biyografi_uzun: 'Biyografi en fazla 160 karakter olabilir.',
    kelam_yok: 'Aradığın kelam mecliste bulunamadı.',
    yetki_yok: 'Buna yetkin yok.',
    yoldas_yok: 'Yoldaş bulunamadı.',
    kendin: 'Bunu kendine yapamazsın.',
    yol_gecersiz: 'Görsel yüklenemedi.',
    bos_kelam: 'Bir şey yaz ya da bir fotoğraf ekle.',
    medya_gecersiz: 'Bir kelamda en fazla 4 fotoğraf ya da 1 video olabilir.',
    susturuldun: 'Yönetim seni bir süreliğine susturdu; şu an kelam ve mesaj gönderemezsin.',
    uzaklastirildin: 'Meclisten uzaklaştırıldın.',
    duyuru_gecersiz: 'Duyuru 3-600 karakter olmalı.',
    baslik_gecersiz: 'Başlık en az 2 karakter olmalı.',
    islem_gecersiz: 'Bu işlem yapılamadı.',
    davet_yok: 'Bu davet geri çekilmiş.',
    oda_dolu: 'Oda dolu. Bir odada en fazla 50 yoldaş olabilir.',
    uzlette: 'Bu yoldaş şu an uzlette; mesaj alamıyor.',
    istisare_bitti: 'Bu istişare sonuçlandı.',
    engelli: 'Bu yoldaşla aranızda engel var.',
    istisare_secenek: 'En az iki farklı seçenek yazmalısın (en çok dört).',
    istisare_yok: 'Bu istişare artık yok.',
    oda_yok: 'Bu meclis odasına erişimin yok.',
    oda_susturuldun: 'Bu odada bir süreliğine susturuldun.',
    oda_yazma_kapali: 'Bu odada yalnız yöneticiler yazar.',
    uye_yok: 'Bu yoldaş artık odada değil.',
    sabit_cok: 'Bir odada en fazla 10 sabit mesaj olur. Önce birini kaldır.',
    sikayet_hedef: 'Şikâyet gönderilemedi.',
    PGRST202: 'Bu iş için sunucunun da güncellenmesi gerekiyor. Biraz sonra yeniden dene.',
    'schema cache': 'Bu iş için sunucunun da güncellenmesi gerekiyor. Biraz sonra yeniden dene.',
    oda_adi: 'Oda adı 2-40 karakter olmalı.',
    oda_cok: 'En fazla 20 oda kurabilirsin.',
    tadil_suresi: 'Tadil süresi (15 dakika) doldu.',
    gizli_hesap: 'Gizli hesabın kelamı naklolunamaz.',
    bos_mesaj: 'Boş mesaj gönderilemez.',
    kunye_ayrilmis: 'Bu künye ERKAM\'a ayrılmıştır; başka bir künye seç.',
    onay_eksik: 'Devam etmek için metinleri onaylaman gerekiyor.',
    yas_kucuk: '15 yaşından küçükler meclise katılamaz.',
    dogum_gecersiz: 'Geçerli bir doğum tarihi seç.',
    onay_gecersiz: 'Onay kaydedilemedi. Uygulamayı kapatıp yeniden dene.',
    basvuru_cok: 'Cevap bekleyen 3 başvurun var.',
    cevap_kisa: 'Cevap en az 5 karakter olmalı.',
    mesaj_yok: 'Bu mesaj artık yok.',
    duzenlenemez: 'Bu mesaj düzenlenemez.',
    ifade_gecersiz: 'Bu ifade kullanılamıyor.'
  };
  E.hataMetni = function (h) {
    var m = (h && (h.message || h.error_description || h.msg)) || String(h || '');
    for (var k in HATA) if (m.indexOf(k) !== -1) return HATA[k];
    if (/^Yükleme başarısız/.test(m)) return /413|too large|exceeded the max/i.test(m) ? 'Dosya çok büyük.' : /row-level/i.test(m) ? 'Şu an buraya dosya yükleyemezsin. Günlük payın dolmuş olabilir.' : 'Dosya yüklenemedi. Biraz sonra yeniden dene.';
    if (/[çğıöşüÇĞİÖŞÜ]/.test(m)) return m.slice(0, 140);      // uygulamanın kendi yazdığı açıklama
    if (/Failed to fetch|NetworkError|Load failed|network|baglanti/i.test(m)) return 'Bağlantı kurulamadı. İnternetini kontrol et.';
    if (/Invalid login credentials/i.test(m)) return 'E-posta veya şifre hatalı.';
    if (/Token has expired|otp_expired|invalid.*otp|otp.*invalid/i.test(m)) return 'Kod hatalı ya da süresi dolmuş. Kontrol et ya da yeni kod iste.';
    if (/Email not confirmed/i.test(m)) return 'E-postan henüz tasdik edilmemiş.';
    if (/you can only request this after (\d+)/i.test(m)) return 'Yeni kod için ' + m.match(/after (\d+)/i)[1] + ' saniye bekle.';
    if (/Error sending|sending (confirmation|recovery|magic)/i.test(m)) return 'E-posta gönderilemedi. Biraz sonra tekrar dene.';
    if (/User not found/i.test(m)) return 'Bu e-postayla kayıtlı bir yoldaş yok.';
    if (/already registered|already been registered/i.test(m)) return 'Bu e-posta ile zaten bir yoldaş kayıtlı.';
    if (/Password should be at least/i.test(m)) return 'Şifre en az 8 karakter olmalı.';
    if (/valid email|invalid format|is invalid/i.test(m)) return 'Geçerli bir e-posta adresi yaz.';
    if (/rate limit|too many|security purposes/i.test(m)) return 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.';
    if (/different from the old/i.test(m)) return 'Yeni şifre eskisinden farklı olmalı.';
    if (/check constraint|violates/i.test(m)) return 'Girdiğin bilgi kabul edilmedi.';
    if (/JWT|token/i.test(m)) return 'Oturumun kapanmış. Meclise yeniden gir.';
    try { console.error('ERKAM', h); } catch (e) { /* yok */ }
    return 'Bir aksilik oldu. Biraz sonra yeniden dene.';   // ham hata yazısı ekrana çıkmaz, kayda düşer
  };

  // ---------- sunucu ----------
  E.baglan = function () {
    E.ayar = window.ERKAM_AYAR || {};
    E.sb = window.supabase.createClient(E.ayar.url, E.ayar.anahtar, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'erkam-oturum' }
    });
    return E.sb;
  };
  E.rpc = function (ad, p) {
    var hesap=E.veri;
    return E.sb.rpc(ad, p || {}).then(function (r) {
      if (r.error) throw r.error;
      if (hesap===E.veri && ad==='engelle') E.erisimKes(p.p_kisi,p.p_tur==='engel');
      if (hesap===E.veri && ad==='engel_kaldir' && hesap.gizli) hesap.gizli.delete(p.p_kisi);
      return r.data;
    });
  };

  // ---------- yerel tercih ----------
  E.tercih = function (ad, deger) {
    try {
      if (arguments.length === 1) return localStorage.getItem('erkam_' + ad);
      if (deger == null) localStorage.removeItem('erkam_' + ad);
      else localStorage.setItem('erkam_' + ad, String(deger));
    } catch (e) { /* depolama kapalıysa sessiz geç */ }
    return deger;
  };
  E.temaUygula = function () {
    var acik = E.tercih('fecr') !== '0'; // varsayılan: Fecr Modu (açık tema)
    var renk = E.tercih('renk');
    document.documentElement.dataset.renk = ['cini','murdum'].includes(renk) ? renk : 'zumrut';
    document.documentElement.setAttribute('data-tema', acik ? 'acik' : 'koyu');
    try { if (window.Android && Android.tema) Android.tema(acik ? 'acik' : 'koyu'); } catch (e) { /* köprü yok */ }
  };

  // ---------- görsel hazırlama (küçült + JPEG) ----------
  E.gorselHazirla = function (dosya, enBuyuk) {
    return new Promise(function (coz, red) {
      if (!dosya || !/^image\//.test(dosya.type || '')) return red(new Error('Bu dosya bir görsel değil.'));
      var url = URL.createObjectURL(dosya);
      var img = new Image();
      img.onload = function () {
        var o = Math.min(1, enBuyuk / Math.max(img.width, img.height));
        var w = Math.max(1, Math.round(img.width * o)), h = Math.max(1, Math.round(img.height * o));
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? coz(b) : red(new Error('Görsel işlenemedi.')); }, 'image/jpeg', 0.84);
      };
      img.onerror = function () { URL.revokeObjectURL(url); red(new Error('Görsel açılamadı.')); };
      img.src = url;
    });
  };
  E.gorselYukle = function (dosya, ad, enBuyuk) {
    return E.gorselHazirla(dosya, enBuyuk).then(function (blob) {
      var yol = E.ben.id + '/' + ad + '-' + Date.now().toString(36) + '.jpg';
      return E.sb.storage.from('gorseller').upload(yol, blob, { contentType: 'image/jpeg', upsert: true })
        .then(function (r) { if (r.error) throw r.error; return yol; });
    });
  };
  // Eski Android'de vazgeçince haber gelmez: yarım kalan seçim, yenisi açılınca "seçilmedi" sayılır
  var sonSecim = null;
  E.dosyalarSec = function (tur, coklu) {
    if (sonSecim) sonSecim([]);
    return new Promise(function (coz) {
      var g = document.createElement('input'), bitti = false;
      g.type = 'file'; g.accept = tur || 'image/*'; g.multiple = !!coklu; g.style.display = 'none';
      function son(l) { if (bitti) return; bitti = true; if (sonSecim === son) sonSecim = null; coz(l); g.remove(); }
      sonSecim = son;
      g.onchange = function () { son(Array.prototype.slice.call(g.files || [])); };
      g.addEventListener('cancel', function () { son([]); });
      document.body.appendChild(g);
      g.click();
    });
  };
  E.dosyaSec = function () { return E.dosyalarSec('image/*', false).then(function (l) { return l[0] || null; }); };

  // ---------- katmanlar (alt sayfa / pencere) ----------
  E.katmanAc = function (html, sinif) {
    var kok = E.$('#katman');
    var sar = document.createElement('div');
    sar.innerHTML = '<div class="perde" data-is="katman-kapat"></div><div class="' + (sinif || 'yaprak') + '">' + html + '</div>';
    kok.appendChild(sar);
    E.katmanlar.push(sar); E.fener.guncelle(); if (E.videoSec) requestAnimationFrame(E.videoSec);
    E.katmanHareket(sar, false);
    return sar.lastChild;
  };
  E.katmanKapat = function (zorla) {
    var ust = E.katmanlar[E.katmanlar.length-1];
    if (ust && ust._gonderiyor && zorla !== true) return;
    var s = E.katmanlar.pop(); E.fener.guncelle(); if (E.videoSec) requestAnimationFrame(E.videoSec);
    if (s && s.parentNode) E.katmanHareket(s, true);
    if (s && s._kapaninca) s._kapaninca();
  };
  // Geç gelen yanıt yanlış ekranı kapatmasın: yalnız öğenin kendi katmanı ya da sayfası en üstteyse kapatılır
  E.katmanimiKapat = function (el) {
    var ust = E.katmanlar[E.katmanlar.length - 1];
    if (!ust || !el || !ust.contains(el)) return false;
    E.katmanKapat(); return true;
  };
  E.sayfamiKapat = function (el) {
    var ust = E.yigin[E.yigin.length - 1];
    if (!ust || !el || !ust.el || !ust.el.contains(el)) return false;
    E.sayfaKapat(); return true;
  };
  E.tumKatmanlariKapat = function () { while (E.katmanlar.length) E.katmanKapat(true); };

  // Üç noktanın yanında açılan küçük pencere. el: basılan düğme; satirlar: hazır düğmeler
  E.acilirMenu = function (el, html) {
    var p = E.katmanAc(html, 'acm'), k = p.previousElementSibling.getBoundingClientRect(), r = el && el.isConnected ? el.getBoundingClientRect() : { right: k.right - 8, top: k.top + 56, bottom: k.top + 100 };
    var h = p.offsetHeight, alt = r.bottom - k.top - 4, sigar = alt + h <= k.height - 12, y = Math.max(8, Math.min(sigar ? alt : r.top - k.top - h + 4, k.height - h - 12));
    p.style.top = y + 'px'; p.style.right = Math.max(10, k.right - r.right + 4) + 'px'; p.style.transformOrigin = '92% ' + (sigar ? '0' : '100%');
    p.setAttribute('role', 'menu');
    if (p.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) p.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 140, easing: 'cubic-bezier(.2,.8,.2,1)' });
    return p;
  };
  // Alttan seçim listesi. satirlar: { id, ikon, ad, on, kirmizi }; dokununca önce liste kapanır, sonra sec(id) çalışır
  E.secimAc = function (baslik, satirlar, sec) {
    var p = E.katmanAc('<div class="sc"><h3>' + E.esc(baslik) + '</h3>' + satirlar.map(function (x) {
      return '<button data-sc="' + E.esc(x.id) + '" class="' + (x.on ? 'on' : x.kirmizi ? 'kirmizi' : '') + '"' + (x.on ? ' aria-current="true"' : '') + '>' +
        E.ikon(x.ikon) + '<span>' + E.esc(x.ad) + '</span>' + (x.on ? E.ikon('check') : '') + '</button>';
    }).join('') + '</div>', 'yaprak kisa');
    p.addEventListener('click', function (o) {
      var b = o.target.closest('[data-sc]');
      if (b && E.katmanimiKapat(b)) sec(b.getAttribute('data-sc'));
    });
    return p;
  };
  // Yazı alanı içindekine göre uzar. tek: satır başı kabul etmeyen alan
  E.uzayanAlan = function (t, tek) {
    function boy() { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
    if (tek) t.addEventListener('keydown', function (o) { if (o.key === 'Enter') o.preventDefault(); });
    t.addEventListener('input', function () {
      if (tek && /[\r\n]/.test(t.value)) t.value = t.value.replace(/[\r\n]+/g, ' ');
      boy();
    });
    if (window.ResizeObserver) { var en = 0; new ResizeObserver(function () { if (t.clientWidth && t.clientWidth !== en) { en = t.clientWidth; boy(); } }).observe(t); }
    boy();
  };

  // evet/hayır penceresi
  E.sor = function (baslik, metin, evet, kirmizi) {
    return new Promise(function (coz) {
      var p = E.katmanAc('<h3>' + E.esc(baslik) + '</h3><p>' + E.esc(metin) + '</p><div class="dgm">' +
        '<button class="cerceve" data-c="0">İptal</button>' +
        '<button class="' + (kirmizi ? 'kirmizi' : 'dolu') + '" data-c="1">' + E.esc(evet) + '</button></div>', 'pencere');
      var bitti = false;
      p.parentNode._kapaninca = function () { if (!bitti) coz(false); };
      p.addEventListener('click', function (o) {
        var b = o.target.closest('[data-c]');
        if (!b) return;
        bitti = true; E.katmanKapat(); coz(b.getAttribute('data-c') === '1');
      });
    });
  };

  // ---------- tam ekran sayfalar ----------
  // tanim: { ad, html, kur(el), kapaninca() }
  E.sayfaAc = function (tanim) {
    var el = document.createElement('div');
    el.className = 'sayfa';
    el.dataset.sayfa = tanim.ad || '';
    el.innerHTML = tanim.html;
    E.$('#sayfalar').appendChild(el);
    tanim.el = el;
    E.sayfaHareket(el, false);
    E.yigin.push(tanim); E.fener.guncelle(); if (E.videoSec) requestAnimationFrame(E.videoSec);
    if (tanim.kur) tanim.kur(el);
    return el;
  };
  E.sayfaKapat = function () {
    var t = E.yigin.pop(); E.fener.guncelle(); if (E.videoSec) requestAnimationFrame(E.videoSec);
    if (!t) return;
    if (t.el && t.el.parentNode) E.sayfaHareket(t.el, true);
    if (t.kapaninca) t.kapaninca();
    var ust = E.yigin[E.yigin.length - 1], hesap = E.veri;
    // Alttaki ekran geçiş bitince tazelenir: geri dönüşün kareleri düşmez
    E.gecisSonra(function () {
      if (hesap !== E.veri || E.yigin[E.yigin.length - 1] !== ust) return;
      if (ust && ust.donunce) ust.donunce();
      else if (!ust && E.geriTazele) E.geriTazele();
    });
  };
  E.tumSayfalariKapat = function () {
    E.suruklemeIptal();
    while (E.yigin.length) {
      var t = E.yigin.pop(); E.fener.guncelle(); if (E.videoSec) requestAnimationFrame(E.videoSec);
      if (t.el && t.el._olcu) t.el._olcu.disconnect();
      if (t.el && t.el.parentNode) t.el.parentNode.removeChild(t.el);
      if (t.kapaninca) t.kapaninca();
    }
  };
  E.sayfaBasligi = function (ic, sag) {
    ic = ic.replace(/^(<div class="ad[^"]*">)([^<]+)(<\/div>)$/, '$1<span class="kes">$2</span>$3');   // sığmayan başlık üç noktayla biter
    return '<div class="ust"><button class="ikb yesil" data-is="geri" aria-label="Geri">' + E.ikon('arrow-left') + '</button>' +
      ic + (sag || '<span class="bos"></span>') + '</div>';
  };

  var sistemKlavye = false, indirildi = -1e4;      // telefon klavyeyi pencere küçülmeden önce bilir; indirirken de bir an daha açık der
  function yazilan() { var a = document.activeElement; return a && a.matches('input,textarea') ? a : null; }
  function klavyeAcik() { return (sistemKlavye && (!!yazilan() || performance.now() - indirildi > 700)) || (document.documentElement.classList.contains('klavyeli') && !!yazilan()); }
  // Android geri tuşu: true dönerse uygulama içinde bir şey kapandı
  window.handleBack = function (klavye) {
    sistemKlavye = klavye === true;
    var oldu = geriYap();
    sistemKlavye = false;
    if (window.E_geri) window.E_geri.vazgec();      // geri başka bir şeyi kapattıysa sürüklenen sayfa yerine döner
    return oldu;
  };
  // Geri, açık sayfadan önce klavyeyi ya da GIF panelini mi kapatacak?
  E.geriBaska = function () { return !!(klavyeAcik() || E.panelDur && E.panelDur()); };
  function geriYap() {
    if (E.$('.muhurlu')) return true;
    if (E.menuAcik) { E.katmanKapat(); return true; }                          // mesaj menüsü klavyenin üstünde durur, önce o kapanır
    if (klavyeAcik()) { indirildi = performance.now(); E.odakBirak = true; if (yazilan()) yazilan().blur(); E.odakBirak = false; try { Android.klavyeKapat(); } catch (h) { /* köprü yok */ } return true; }
    if (E.katmanlar.length) { E.katmanKapat(); return true; }
    if (E.gecisBitir) return E.gecisBitir();
    if (E.panelDur && E.panelDur()) { E.panelKapat(); return true; }          // yalnız büyütülmüş ya da aranan GIF paneli önce kapanır
    var em=E.$('.emn'); if(em && em._geri){ em._geri(); return true; }
    if (!E.$('#giris').hidden && E.girisGeri) return E.girisGeri();
    if (E.$('#cekmece-kok') && E.$('#cekmece-kok').firstChild && !E.cekmeceKapaniyor()) { E.cekmeceKapat(); return true; }
    if (E.fener && E.fener.kapat()) return true;
    if (E.tadilGeri && E.tadilGeri()) return true;
    if (!E.yigin.length && E.secimGeri && E.secimGeri()) return true;
    if (E.yigin.length) { E.sayfaKapat(); return true; }
    if ((E.oturum || E.misafir) && E.ekran !== 'sura') { E.git('sura'); return true; }
    return false;
  }

  // ---------- tıklama dağıtımı ----------
  E.is = {};
  E.TEMIZ_IKON = 'delete-sweep-outline';
  document.addEventListener('click', function (o) {
    var el = o.target.closest('[data-is]');
    if (!el || el.disabled || el._mesgul || !el.isConnected || el.closest('[inert]')) return;
    if (el.closest('#kabuk') && (E.yigin.length || E.katmanlar.length)) return;
    // Çift dokunuş: üstüne yeni ekran açılmış sayfa ve katman artık dokunuş almaz
    var sayfa = el.closest('#sayfalar > .sayfa');
    if (sayfa && (E.katmanlar.length || !E.yigin.length || E.yigin[E.yigin.length - 1].el !== sayfa)) return;
    var katman = el.closest('#katman');
    if (katman && !(E.katmanlar.length && E.katmanlar[E.katmanlar.length - 1].contains(el))) return;
    var f = E.is[el.getAttribute('data-is')];
    if (f) {
      try {
        var s = f(el, o);
        if (s && s.then) {                      // iş bitene kadar aynı düğme ikinci kez çalışmaz
          el._mesgul = true;
          s.then(function () { el._mesgul = false; }, function (h) { el._mesgul = false; E.tost(E.hataMetni(h), 'kotu'); });
        }
      } catch (h) { E.tost(E.hataMetni(h), 'kotu'); }
    }
  });
  E.is['katman-kapat'] = function (el, olay) {
    if (el && el.classList.contains('perde')) {
      var sar = el.parentNode;
      if (sar._erken || (olay ? olay.timeStamp : performance.now()) < sar._acilisBitis) return;
    }
    E.katmanKapat();
  };
  E.is.geri = function () { E.sayfaKapat(); };

  // beklenmeyen hatalar görünür olsun
  window.addEventListener('unhandledrejection', function (o) {
    try { console.error('ERKAM', o.reason); } catch (e) { /* yok */ }
  });
})();

// Kalıcı görünüm verisi. Yetki ve oturum kararları için kullanılmaz.
(function (E) {
  'use strict';
  var kok = 'erkam:v3:', anahtar = '', istek = new Map(), on = 0;
  E.yerelSil = function () {
    anahtar = ''; istek.clear();
    try { Object.keys(localStorage).filter(k => k.startsWith(kok)).forEach(k => localStorage.removeItem(k)); } catch (_) {}
  };
  E.yerelAc = function (id) {
    istek.clear(); anahtar = kok + id + ':';
    try { Object.keys(localStorage).filter(k => k.startsWith(kok) && !k.startsWith(anahtar)).forEach(k => localStorage.removeItem(k)); } catch (_) {}
  };
  // Kimlik ve sayaçlar HTML şablonlarında da kullanılır. Bozuk kayıtları hiç çizme.
  function dogrula(a,x) {
    if (a==='id' && x!=null && !/^[a-zA-Z0-9_-]+$/.test(String(x))) throw Error();
    if (/(?:_sayisi|^yuzde|^sure_dk|^okunmamis|^emanet_surum)$/.test(a) && x!=null && !Number.isFinite(+x)) throw Error();
    return x;
  }
  function uygun(k,v) {
    if (!v) return false;
    if (k === 'taslak') return typeof v.metin === 'string' && v.metin.length <= 600 &&
      Array.isArray(v.muhurler) && v.muhurler.length <= 5 && v.muhurler.every(m=>typeof m==='string' && m.length<=30);
    if (k.startsWith('taslak/')) return typeof v === 'string' && v.length <= 2000;
    if (k === 'bekleyen') return Array.isArray(v) && v.length > 0 && v.length <= 60 && v.every(x => x && typeof x.hedef === 'string' && typeof x.icerik === 'string' && typeof x.an === 'string');
    if (k === 'gifler') return Array.isArray(v) && v.length <= 40 && v.every(x => x && /^(gif|sesgif)$/.test(x.t) && typeof x.y === 'string');
    if (k.startsWith('meclis/')) return v.oda && Array.isArray(v.uyeler) && Array.isArray(v.mesajlar) && v.mesajlar.every(m => m && m.id != null && typeof m.icerik === 'string');
    if (k === 'ben') return v.id === (E.oturum && E.oturum.user.id) && typeof v.kunye === 'string' && !v.rol && !v.uzak && !v.uzlet;
    if (k.startsWith('detay/')) return v.kelam && String(v.kelam.id) === k.slice(6) && Array.isArray(v.cevaplar) && v.cevaplar.every(c=>c && c.id!=null);
    if (k.startsWith('oda/')) return Array.isArray(v) && v.every(m => m && m.id != null && typeof m.icerik === 'string');
    if (k==='sura') return Array.isArray(v) && v.every(x=>x && x.id!=null && x.yazar && typeof x.icerik==='string');
    return Array.isArray(v) && v.every(x => x && (k === 'sohbet' ? x.kisi && x.kisi.id : x.id != null));
  }
  E.yerel = function (k,v) {
    if (!anahtar || E.misafir && !['sura','suffe'].includes(k)) return;
    var ad = anahtar+k;
    try {
      if (arguments.length === 1) {
        var kayit = JSON.parse(localStorage.getItem(ad),dogrula);
        if (kayit && uygun(k,kayit.v) && (/^(taslak|gifler|bekleyen)/.test(k) || Date.now()-kayit.t < 86400000)) return kayit.v;
        localStorage.removeItem(ad); return;
      }
      if (k === 'ben' && v) {
        var b = {};
        'id isim kunye avatar_yol kapak_yol biyografi emanet_surum genc izole takip_edilen_sayisi takip_eden_sayisi'.split(' ').forEach(a => { b[a]=v[a]; });
        v = v.uzak || v.uzlet ? null : b;
      }
      if (!uygun(k,v)) { localStorage.removeItem(ad); return; }
      var ham = JSON.stringify({t:Date.now(),v:v}, (a,x) => /^(rol|yetki|yonetim|eposta|email|token|telefon)$/.test(a) ? undefined : x);
      if (ham.length > 180000) { localStorage.removeItem(ad); return; }
      var boy = ham.length, eski = [];
      Object.keys(localStorage).forEach(a => {
        if (a === ad || !a.startsWith(anahtar)) return;
        var d = localStorage.getItem(a);
        boy += d.length;
        if (a.startsWith(anahtar+'taslak') || a===anahtar+'gifler' || a===anahtar+'bekleyen') return;
        eski.push({a:a,n:d.length,t:Number(d.slice(6,19))||0});
      });
      eski.sort((a,b)=>a.t-b.t);
      function at(x) { localStorage.removeItem(x.a); boy-=x.n; eski.splice(eski.indexOf(x),1); }
      var grup = k.split('/')[0], ayni = eski.filter(x=>x.a.startsWith(anahtar+grup+'/'));
      if (ayni.length >= (grup === 'oda'?20:30)) at(ayni[0]);
      while (boy > 1200000 && eski.length) at(eski[0]);
      for (;;) {
        try { localStorage.setItem(ad,ham); break; }
        catch (_) { if (!eski.length) break; at(eski[0]); }
      }
    } catch (_) { try { localStorage.removeItem(ad); } catch (_) {} }
  };
  E.erisimKes = function (id,engel) {
    if (!id || !E.ben) return;
    var h=E.veri;
    if (!h.gizli) h.gizli=new Set();
    h.gizli.add(id); h.profil=null; h.hazirSohbet=null;
    E.fener.temizle();
    var reddet=k=>k && (k.yazar && k.yazar.id===id || k.nakleden && k.nakleden.id===id);
    Object.values(E._kelamVeri).filter(reddet).forEach(k=>{
      delete E._kelamVeri[k.id]; delete E._medya[k.id];
    });
    if (E._suraListe) E._suraListe.gizle(reddet);
    if (engel) {
      E.yerel('oda/'+id,null);
      h.sohbetler=(h.sohbetler||[]).filter(s=>s.kisi && s.kisi.id!==id);
      E.yerel('sohbet',h.sohbetler);
      if (E.ekran==='mesajlar' && E._mesajCiz) E._mesajCiz();
    }
    try {
      Object.keys(localStorage).filter(a=>a.startsWith(anahtar+'detay/')).forEach(a=>{
        var k=a.slice(anahtar.length), d=E.yerel(k);
        if (d && (reddet(d.kelam) || d.cevaplar.some(reddet))) E.yerel(k,null);
      });
    } catch (_) {}
  };
  E.rpcTek = function (ad,p) {
    var k = ad+JSON.stringify(p||{});
    if (!istek.has(k)) {
      var sonuc = E.rpc(ad,p).finally(function () { if (istek.get(k) === sonuc) istek.delete(k); });
      istek.set(k,sonuc);
    }
    return istek.get(k);
  };
  E.bosta = function (f) {
    var hesap = E.veri;
    function calis() { if (E.veri === hesap) f(); }
    if (window.requestIdleCallback) requestIdleCallback(calis,{timeout:1200}); else setTimeout(calis,80);
  };
  E.onden = function (ad,p,k) {
    if (on>=2 || E.misafir || !E.ben) return;
    var hesap=E.veri;
    on++;
    E.rpcTek(ad,p).then(function (v) {
      if (hesap !== E.veri) return;
      if (k) { E.yerel(k,v); if (k==='suffe' && v) E.bosta(E.suffeHazirla); }
      else if (v && v.gorebilir && !v.uzlet) hesap.profil = v;
    }).catch(function () {}).finally(function () { on--; });
  };
  document.addEventListener('touchstart', function (o) {
    if (E.misafir || o.touches.length!==1) return;
    var b=o.target.closest('[data-is]');
    if (!b || b.closest('[inert],.sakli-akis') || E.$('.muhurlu')) return;
    var id=b.dataset.id;
    if (b.dataset.is==='kelam-ac') E.onden('kelam_detay',{p_id:id},'detay/'+id);
    if (b.dataset.is==='yoldas') E.onden('profil_getir',{p_kunye:b.dataset.kunye});
    if (b.dataset.is==='sohbet-ac') E.veri.hazirSohbet={id:id,l:E.yerel('oda/'+id)};
  },{passive:true});
})(window.E);
