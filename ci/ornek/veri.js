// ERKAM tasarım denemesi: sunucu yerine örnek veri. Uygulamaya girmez.
(function () {
  'use strict';
  var E = window.E;
  window.ERKAM_AYAR = { url: 'https://ornek.invalid', anahtar: 'ornek' };
  try { localStorage.setItem('erkam_ornek_deneme', '1'); } catch (e) {}
  var dk = 60000, sa = 60 * dk, gun = 24 * sa;
  function once(ms) { return new Date(Date.now() - ms).toISOString(); }
  function kisi(id, isim, kunye, r1, r2, ek) {
    var h = isim.split(' ').map(function (x) { return x[0]; }).slice(0, 2).join('');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="' + r1 + '"/><stop offset="1" stop-color="' + r2 + '"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><text x="48" y="61" font-family="Roboto,Arial,sans-serif" font-weight="700" font-size="36" fill="#fff" text-anchor="middle">' + h + '</text></svg>';
    var o = { id: id, isim: isim, kunye: kunye, avatar_yol: 'data:image/svg+xml,' + encodeURIComponent(svg), biyografi: '', takip_edilen_sayisi: 24, yoldas_sayisi: 61, gorebilir: true };
    for (var k in ek || {}) o[k] = ek[k];
    return o;
  }
  E.gorselUrl = function (y) { return y || ''; };
  var P = {
    erkam: kisi('u0', 'ERKAM', 'erkam', '#0b7a57', '#043b2c', { onayli: true, rozet: 'resmi', biyografi: 'Meclisin resmî hesabı.' }),
    zeynep: kisi('u1', 'Zeynep Aydın', 'zeynep_a', '#7c5cbf', '#3f2b73', { biyografi: 'Yazılım okuyor, öğrendiğini yazıyor.' }),
    mert: kisi('u2', 'Mert Kaya', 'mertkaya', '#2f6fb0', '#173a66', { biyografi: 'Ağ güvenliği. Önce izin, sonra tarama.' }),
    elif: kisi('u3', 'Elif Şahin', 'elifsahin', '#c06a45', '#7a3621', {}),
    yusuf: kisi('u4', 'Yusuf Demir', 'yusufd', '#4b7f52', '#234a2b', {}),
    hatice: kisi('u5', 'Hatice Er', 'hatice_er', '#b0567a', '#6a2a48', {})
  };
  var ben = kisi('ben', 'Deneme Yoldaş', 'deneme', '#10936b', '#064e3b', {
    biyografi: 'İlim paylaşıldıkça çoğalır.', takip_edilen_sayisi: 38, yoldas_sayisi: 112, okunmamis_mesaj: 3, okunmamis_bildirim: 4, okunmamis_oda: 2, emanet_surum: 99999, izole: false, rol: 'uye', eposta: 'ornek@erkam.app'
  });
  function kelam(id, y, metin, m, sure, ek) {
    var o = { id: id, yazar: y, icerik: metin, muhurler: m, kategori: 'ilim', olusturma: once(sure), tasdik_sayisi: 0, cevap_sayisi: 0, nakil_sayisi: 0, gorulme: 0, tasdikledim: false };
    for (var k in ek || {}) o[k] = ek[k];
    return o;
  }
  var K = [
    kelam('k1', P.erkam, 'Hoş geldin yoldaş. Burada akışı algoritma değil, paylaşılan ilim belirler.\n\nBir kelam oku, bir kelam bırak. #meclis', ['meclis'], 2 * sa, { tasdik_sayisi: 48, cevap_sayisi: 9, nakil_sayisi: 6, gorulme: 312 }),
    kelam('k2', P.mert, 'Ev ağında ilk bakılacak üç şey: modemin varsayılan şifresi, uzaktan yönetim ayarı ve WPS. Üçü de beş dakikada kapanır.', ['agguvenligi'], 34 * dk, { tasdik_sayisi: 21, cevap_sayisi: 4, nakil_sayisi: 3, gorulme: 140, tasdikledim: true }),
    kelam('k3', P.zeynep, 'Bu hafta Suffe\'de hangi dersi birlikte okuyalım?', ['suffe'], 5 * sa, { tasdik_sayisi: 17, cevap_sayisi: 11, nakil_sayisi: 1, gorulme: 205,
      istisare: { id: 'i1', secenekler: ['Sızma testi temelleri', 'Termux ve Python', 'Meclis adabı'], sayilar: [18, 26, 9], toplam: 53, benim: null, bitis: new Date(Date.now() + 20 * sa).toISOString() } }),
    kelam('k4', P.elif, 'İki adımlı doğrulamayı SMS yerine uygulamadan açtım. Kurulumu on dakika sürdü, içim rahatladı. Yapmayan kaldıysa bugün yapsın.', ['tecrube'], 9 * sa, { tasdik_sayisi: 33, cevap_sayisi: 6, nakil_sayisi: 8, gorulme: 260 }),
    kelam('k5', P.yusuf, 'Bilmediğini söylemek de adaptandır.', ['adap'], 26 * sa, { tasdik_sayisi: 57, cevap_sayisi: 3, nakil_sayisi: 12, gorulme: 418 }),
    kelam('k6', P.hatice, 'Python\'da ilk küçük aracımı yazdım: klasördeki yinelenen fotoğrafları buluyor. Kodu isteyen yoldaşa gönderirim.', ['yazilim'], 2 * gun, { tasdik_sayisi: 29, cevap_sayisi: 14, nakil_sayisi: 5, gorulme: 330 })
  ];
  var benK = [
    kelam('b1', ben, 'Bugün ilk kelamımı yazıyorum, hayırlısı olsun.', ['yolculuk'], 3 * sa, { tasdik_sayisi: 64, cevap_sayisi: 12, nakil_sayisi: 9, gorulme: 502 }),
    kelam('b2', ben, 'Bugün okuduğum ders: Sızma Testi Temelleri. İzin almadan tarama yapılmaz, ilk satırı bu olmalı.', ['suffe'], 3 * gun, { tasdik_sayisi: 22, cevap_sayisi: 2, nakil_sayisi: 1, gorulme: 171 })
  ];
  var C = [
    kelam('c1', P.elif, 'Uzaktan yönetimi kapatmayı unutmuşum, sayende baktım. Allah razı olsun.', [], 20 * dk, { ust_id: 'k2', tasdik_sayisi: 5 }),
    kelam('c2', P.yusuf, 'WPS için model farkı var mı, yoksa hepsinde kapatmak mı lazım?', [], 12 * dk, { ust_id: 'k2', tasdik_sayisi: 2 }),
    kelam('c3', P.mert, 'Hepsinde kapat, kullanmadığın kapıyı açık bırakma.', [], 8 * dk, { ust_id: 'k2', tasdik_sayisi: 9 })
  ];
  var DERS = [
    { id: 1, kategori: 'siber', baslik: 'Sızma Testi Temelleri', ikon: 'shield-lock', sure_dk: 12, yuzde: 62, ozet: 'İzin, kapsam ve rapor: testin üç ayağı.' },
    { id: 2, kategori: 'yazilim', baslik: 'Termux ve Python', ikon: 'console', sure_dk: 9, yuzde: 100, ozet: 'Telefonunda küçük araçlar yazmaya başla.' },
    { id: 3, kategori: 'adap', baslik: 'Meclis Adabı', ikon: 'handshake', sure_dk: 5, yuzde: 0, ozet: 'Söz almanın, dinlemenin ve itiraz etmenin usulü.' },
    { id: 4, kategori: 'siber', baslik: 'Güçlü Şifre, Sağlam Kasa', ikon: 'shield-key-outline', sure_dk: 7, yuzde: 20, ozet: 'Şifre yöneticisi seçmek ve kullanmak.' },
    { id: 5, kategori: 'yazilim', baslik: 'Git ile Çalışmak', ikon: 'file-document-edit-outline', sure_dk: 10, yuzde: 0, ozet: 'Yaptığın işi kaybetmeden ilerlemek.' }
  ];
  var ICERIK = '## İzin olmadan başlama\nSızma testi, sahibinin yazılı izniyle yapılan bir denemedir. İzin yoksa iyi niyet de olsa test değildir. Kapsamı, tarihini ve kimin haberdar olduğunu yazıya dök.\n\n## Önce tanı\nHangi sistemlerin kapsamda olduğunu listele. Açık kapıları saymak, onlardan girmek demek değildir. Bu aşamada yalnızca bakar ve not alırsın.\n\n## Bulduğunu ispatla, zarar verme\nBir açık bulduğunda en az etkiyle göster. Veriyi kopyalama, sistemi durdurma. Amaç kapıyı kırmak değil, kilidin tutmadığını göstermektir.\n\n## Raporu herkes anlasın\nHer bulguya bir başlık, bir etki ve bir çözüm yaz. Teknik olmayan biri okuduğunda ne yapması gerektiğini bilmeli.\n\n## Kapanış\nTest bittiğinde açtığın her şeyi kapat, notlarını güvenle sakla ve düzeltmeden sonra yeniden dene.';
  function m(id, benden, metin, ms, ok) { return { id: id, benden: benden, icerik: metin, olusturma: once(ms), okundu: ok }; }
  var SOH = {
    u2: [m(1, false, 'Selamün aleyküm, dersi bitirdin mi?', 26 * sa), m(2, true, 'Aleyküm selam. Yarısındayım, rapor kısmı kaldı.', 25 * sa, true), m(3, false, 'Orası en önemlisi, acele etme.', 50 * dk), m(4, true, 'Akşam bitirip özetini Şûra\'ya yazacağım.', 40 * dk, true), m(5, false, 'Güzel, tasdiklerim :)', 6 * dk), m(6, false, 'Bir de WPS konusunu eklersen iyi olur.', 5 * dk)]
  };
  var LISTE = [
    { kisi: P.mert, son: 'Bir de WPS konusunu eklersen iyi olur.', zaman: once(5 * dk), okunmamis: 2 },
    { kisi: P.zeynep, son: 'Oyumu Termux\'a verdim.', zaman: once(3 * sa), okunmamis: 1 },
    { kisi: P.hatice, son: 'Kodu gönderdim, bakarsın.', zaman: once(28 * sa), okunmamis: 0, benden: false },
    { kisi: P.yusuf, son: 'Eyvallah yoldaş.', zaman: once(3 * gun), okunmamis: 0, benden: true }
  ];
  var ODA = [
    { id: 'o1', ad: 'Ağ Güvenliği Halkası', uye_sayisi: 12, son: 'Mert: Yarın akşam dokuzda.', zaman: once(20 * dk), okunmamis: 2, rol: 'uye' },
    { id: 'o2', ad: 'Python Çalışma Odası', uye_sayisi: 7, son: 'Hatice: İlk ödev hazır.', zaman: once(6 * sa), okunmamis: 0, rol: 'kurucu' }
  ];
  var BIL = [
    { id: 1, tur: 'tasdik', kimden: P.zeynep, metin: 'Bugün ilk kelamımı yazıyorum.', kelam_id: 'b1', olusturma: once(4 * dk), okundu: false },
    { id: 2, tur: 'cevap', kimden: P.mert, metin: 'Helal olsun, devam.', kelam_id: 'b1', olusturma: once(18 * dk), okundu: false },
    { id: 3, tur: 'istek', kimden: P.hatice, olusturma: once(1 * sa), okundu: false },
    { id: 4, tur: 'duyuru', metin: 'Suffe\'ye iki yeni ders eklendi.', olusturma: once(5 * sa), okundu: false },
    { id: 5, tur: 'yoldas', kimden: P.elif, olusturma: once(2 * gun), okundu: true },
    { id: 6, tur: 'nakil', kimden: P.yusuf, metin: 'Bugün okuduğum ders', kelam_id: 'b2', olusturma: once(3 * gun), okundu: true }
  ];
  function bul(id) { return K.concat(benK, C).filter(function (k) { return k.id === id; })[0]; }
  function kunyeBul(k) { if (k === ben.kunye) return ben; for (var a in P) if (P[a].kunye === k) return P[a]; return null; }
  var sayac = 100;
  var R = {
    ben: function () { return ben; },
    kelam_listesi: function (p) {
      if (p.p_once) return [];
      if (p.p_kaynak === 'sura') return K;
      if (p.p_kaynak === 'yazar') return p.p_yazar === 'ben' ? benK : K.filter(function (k) { return k.yazar.id === p.p_yazar; });
      if (p.p_kaynak === 'heybe') return K.filter(function (k) { return k.heybemde; });
      if (p.p_kaynak === 'muhur') return K.concat(benK).filter(function (k) { return k.muhurler.indexOf(p.p_metin) >= 0; });
      if (p.p_kaynak === 'cevap') return C.filter(function (k) { return k.yazar.id === p.p_yazar; });
      return [];
    },
    misafir_sura: function (p) { return p.p_once ? [] : K; }, misafir_suffe: function () { return DERS; },
    misafir_ders: function (p) { return R.ders_getir(p); },
    kelam_detay: function (p) { var k = bul(p.p_id); return k ? { kelam: k, cevaplar: C.filter(function (c) { return c.ust_id === k.id; }) } : null; },
    tasdik_degistir: function (p) { var k = bul(p.p_kelam); k.tasdikledim = !k.tasdikledim; k.tasdik_sayisi += k.tasdikledim ? 1 : -1; return { tasdikledim: k.tasdikledim, tasdik_sayisi: k.tasdik_sayisi }; },
    heybe_degistir: function (p) { var k = bul(p.p_kelam); k.heybemde = !k.heybemde; return k.heybemde; },
    kelam_nakil: function (p) { var k = bul(p.p_kelam || p.p_id); k.nakledildi = !k.nakledildi; k.nakil_sayisi += k.nakledildi ? 1 : -1; return { nakledildi: k.nakledildi, nakil_sayisi: k.nakil_sayisi }; },
    kelam_nakset: function (p) {
      var k = kelam('y' + (++sayac), ben, p.p_icerik, p.p_muhurler || [], 0, { ust_id: p.p_ust || undefined });
      if (p.p_ust) C.push(k); else { K.unshift(k); benK.unshift(k); }
      return k;
    },
    istisare_oyla: function (p) { var i = K.filter(function (k) { return k.istisare; })[0].istisare, n = p.p_secim; if (i.benim == null) { i.benim = n; i.sayilar[n]++; i.toplam++; } return i; },
    suffe_listesi: function () { return DERS; },
    ders_getir: function (p) { var d = DERS.filter(function (x) { return x.id === p.p_id; })[0], o = {}; for (var k in d) o[k] = d[k]; o.icerik = ICERIK; return o; },
    ders_ilerlet: function () { return true; },
    sohbet_listesi: function () { return LISTE; },
    sohbet_getir: function (p) { var k = LISTE.filter(function (s) { return s.kisi.id === p.p_kisi; })[0]; if (k) k.okunmamis = 0; return { kisi: k && k.kisi, mesajlar: (SOH[p.p_kisi] = SOH[p.p_kisi] || [m(1, false, k ? k.son : 'Selam', 3 * sa)]).slice() }; },
    mesaj_gonder: function (p) { var y = m(++sayac, true, p.p_icerik, 0, false); (SOH[p.p_alici] = SOH[p.p_alici] || []).push(y);
      var k = LISTE.filter(function (l) { return l.kisi.id === p.p_alici; })[0];
      if (k) { k.son = p.p_icerik; k.benden = true; k.zaman = once(0);
        setTimeout(function () { SOH[p.p_alici].forEach(function (x) { x.okundu = true; }); if (E.yaziyor) E.yaziyor(k.kisi.id, true); }, 1500);
        setTimeout(function () { if (E.yaziyor) E.yaziyor(k.kisi.id, false); yeniMesaj(k.kisi, CEVAP[sayac % 3]); }, 4200); }
      return y; },
    odalarim: function () { return ODA; },
    oda_getir: function () { return null; },
    bildirim_listesi: function () { return BIL; },
    bildirimleri_okundu: function () { return true; }, bildirim_sil: function () { return true; },
    istek_cevapla: function () { BIL.forEach(function (b) { if (b.tur === 'istek') b.tur = 'yoldas'; }); return true; },
    profil_getir: function (p) { return kunyeBul(p.p_kunye); },
    profil_guncelle: function (p) { ben.isim = p.p_isim; ben.biyografi = p.p_biyografi; return ben; },
    yoldas_degistir: function (p) { for (var a in P) if (P[a].id === p.p_kisi) P[a].iliski = P[a].iliski ? null : 'onayli'; return true; },
    yoldas_listesi: function () { return [P.mert, P.zeynep, P.elif, P.yusuf]; },
    ara: function (p) { var q = (p.p_q || '').toLocaleLowerCase('tr'), y = []; for (var a in P) if ((P[a].isim + P[a].kunye).toLocaleLowerCase('tr').indexOf(q) >= 0) y.push(P[a]); return { yoldaslar: y, muhurler: [], kelamlar: K.filter(function (k) { return k.icerik.toLocaleLowerCase('tr').indexOf(q) >= 0; }) }; },
    revacta: function () { return { pencere: '7 gün', liste: [{ muhur: 'agguvenligi', sayi: 14, yoldas: 8 }, { muhur: 'suffe', sayi: 11, yoldas: 7 }, { muhur: 'adap', sayi: 9, yoldas: 6 }, { muhur: 'yazilim', sayi: 6, yoldas: 4 }] }; },
    muhur_gundemi: function () { return [{ muhur: 'suffe', sayi: 11 }, { muhur: 'adap', sayi: 9 }, { muhur: 'yazilim', sayi: 6 }]; },
    kunye_musait: function () { return true; }, izole_ayarla: function (p) { ben.izole = !ben.izole; return ben; }
  };
  E.rpc = function (ad, p) {
    return new Promise(function (coz, red) {
      if (window.ORNEK_HATA && window.ORNEK_HATA === ad) { setTimeout(function () { red(new Error('Bağlantı yok')); }, 200); return; }
      var gec = /goruldu|kaydet|okundu|ilerlet|^ben$/.test(ad) ? 40 : 420;   // yükleniyor hâli de görünsün
      setTimeout(function () { var v = R[ad] ? R[ad](p || {}) : null; coz(v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v); }, gec);
    });
  };
  // ---- canlı olaylar: gezerken kendiliğinden gelir ----
  var KANAL = [];
  function yay(tur, suz, yuk) {
    KANAL.forEach(function (k) { k.d.forEach(function (d) {
      if (d.tur !== tur) return;
      if (suz.table && d.suz.table !== suz.table) return;
      if (suz.event && d.suz.event && d.suz.event !== '*' && d.suz.event !== suz.event) return;
      try { d.f(yuk || {}); } catch (e) { console.error(e); }
    }); });
  }
  function yeniKelam(y, metin, m) { K.unshift(kelam('c' + (++sayac), y, metin, m, 0)); yay('broadcast', { event: 'yeni' }, { payload: {} }); }
  function yeniMesaj(y, metin) {
    var x = m(++sayac, false, metin, 0); (SOH[y.id] = SOH[y.id] || []).push(x);
    var s = LISTE.filter(function (l) { return l.kisi.id === y.id; })[0];
    s.son = metin; s.zaman = once(0); s.benden = false; s.okunmamis = (s.okunmamis || 0) + 1; ben.okunmamis_mesaj++;
    LISTE.sort(function (a, b) { return new Date(b.zaman) - new Date(a.zaman); });
    yay('postgres_changes', { table: 'mesajlar', event: 'INSERT' }, { eventType: 'INSERT', new: { id: x.id, gonderen: y.id, alici: 'ben', icerik: metin, olusturma: x.olusturma } });
  }
  function yeniBildirim(tur, y, metin, kid) {
    var b = { id: ++sayac, tur: tur, kimden: y, metin: metin, kelam_id: kid, olusturma: once(0), okundu: false };
    BIL.unshift(b); ben.okunmamis_bildirim++;
    yay('postgres_changes', { table: 'bildirimler', event: 'INSERT' }, { eventType: 'INSERT', new: { id: b.id, alici: 'ben', tur: tur, kimden: y.id, kelam_id: kid, metin: metin } });
  }
  window.ORNEK = { kelam: function () { yeniKelam(P.mert, 'Bugün modemin yönetim sayfasını telefondan kapattım. Üç dakika sürdü.', ['agguvenligi']); }, mesaj: function () { yeniMesaj(P.zeynep, 'Bu akşam dersi birlikte bitirelim mi?'); }, tasdik: function () { yeniBildirim('tasdik', P.elif, benK[0].icerik.slice(0, 60), 'b1'); } };
  var sen = [[11000, ORNEK.kelam], [21000, ORNEK.mesaj], [32000, ORNEK.tasdik],
    [44000, function () { yeniKelam(P.elif, 'Suffe\'deki yeni ders tam ihtiyacım olan yerden başlıyor.', ['suffe']); }],
    [47000, function () { yeniKelam(P.yusuf, 'Dinlemek de bir cevaptır.', ['adap']); }],
    [60000, function () { yeniBildirim('cevap', P.yusuf, 'Hayırlı olsun yoldaş.', 'b1'); }]];
  if (window.ORNEK_CANLI !== false) sen.forEach(function (x) { setTimeout(x[1], x[0]); });
  window.ERKAM_AYAR.yaziyor = true;
  var CEVAP = ['Eline sağlık yoldaş.', 'Tamamdır, akşam bakarım.', 'Güzel fikir, Şûra\'ya da yaz bence.'];
  var dinleyen = null, oturum = { user: { id: 'ben' } }, giris = /[?#&]giris/.test(location.href);
  window.supabase = { createClient: function () { return {}; } };
  E.baglan = function () {
    E.ayar = window.ERKAM_AYAR;
    function gir() { setTimeout(function () { dinleyen('SIGNED_IN', oturum); }, 700); return Promise.resolve({ data: { session: oturum } }); }
    E.sb = {
      auth: {
        onAuthStateChange: function (f) { dinleyen = f; }, getSession: function () { return new Promise(function (c) { setTimeout(function () { c({ data: { session: giris ? null : oturum } }); }, window.ORNEK_BEKLE == null ? 1500 : window.ORNEK_BEKLE); }); },
        signInWithPassword: gir, signUp: gir, signOut: function () { setTimeout(function () { dinleyen('SIGNED_OUT', null); }, 50); return Promise.resolve({}); }
      },
      channel: function (ad) {
        var k = { ad: ad, d: [], on: function (tur, suz, f) { k.d.push({ tur: tur, suz: suz || {}, f: f }); return k; },
          subscribe: function (f) { KANAL.push(k); if (f) setTimeout(function () { f('SUBSCRIBED'); }, 60); return k; },
          send: function () { return Promise.resolve('ok'); }, track: function () { return Promise.resolve('ok'); },
          unsubscribe: function () { KANAL = KANAL.filter(function (x) { return x !== k; }); return Promise.resolve('ok'); } };
        return k;
      },
      removeChannel: function (k) { KANAL = KANAL.filter(function (x) { return x !== k; }); return Promise.resolve('ok'); }
    };
    return E.sb;
  };
})();
