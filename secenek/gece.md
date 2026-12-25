# ERKAM Mobil Arayüz ve Dayanıklılık İncelemesi

- **[önem: yüksek]** `css/app.css` (`#uyg`, `.giris`, `.acilis`, `#kabuk`, `.sayfa`, `.perde`, `.nesir`, `.muhurlu`, `.naks`, `.km-v video`, `.tv`, `.izle`, `.emn`, `.bl-menu-kok` — satır 54, 57, 82, 88, 336, 353, 414, 444, 486, 515, 534, 548, 961, 1554), `css/premium.css` (`#govde`, `.sakli-akis` — satır 358, 360), `css/giris.css` (`.acilis-isik`, `.g-form` — satır 10, 26); CSS `inset` kısaltması yok sayılır ve ana kapsayıcılar 0 genişlik/yüksekliğe çöküp ekran boş kalır; Chrome 87'den eski Android WebView'larda (Android 8 minSdk 26 dahil, `inset` Chrome 87'de geldi); en küçük düzeltme:
  ```css
  /* inset: 0 yerine */
  top: 0; right: 0; bottom: 0; left: 0;
  /* #govde ve .sakli-akis için inset: 62px 0 0 yerine */
  top: 62px; right: 0; bottom: 0; left: 0;
  ```

- **[önem: yüksek]** `js/ekranlar.js` (`E.kelamListe`, `E.bellekTemizle`, `E.git` — satır 183, 294, 305), `js/hareket.js` (`topla` — satır 775), `js/baslat.js` (`iceriAl` — satır 354), `js/misafir.js` (`E.misafirAc` — satır 38); `TypeError: ...replaceChildren is not a function` hatasıyla uygulama açılışında, sekme değişiminde, akış ilk yüklemesinde ve çekmece kapanışında kilitlenir; Chrome 86'dan eski WebView'larda (`Element.prototype.replaceChildren` Chrome 86'da geldi); en küçük düzeltme:
  ```js
  // el.replaceChildren() yerine
  el.innerHTML = '';
  ```

- **[önem: yüksek]** `js/cekirdek.js` (`E.rpcTek`, `E.onden` — satır 445, 459), `js/hareket.js` (`birak` — satır 315), `js/sayfalar.js` (`dersSayfa` — satır 343); açılışta `profiliBekle` -> `E.rpcTek('ben')` çağrısı `TypeError: ...finally is not a function` fırlatır ve uygulama açılış ekranında takılır; Android 8.0 fabrika WebView'ında (Chrome 61–62; `Promise.prototype.finally` Chrome 63'te geldi); en küçük düzeltme:
  ```js
  // js/cekirdek.js başına
  if (!Promise.prototype.finally) {
    Promise.prototype.finally = function (fn) {
      return this.then(
        function (v) { return Promise.resolve(fn()).then(function () { return v; }); },
        function (e) { return Promise.resolve(fn()).then(function () { throw e; }); }
      );
    };
  }
  ```

- **[önem: yüksek]** `css/premium.css` (satır 48, 53–55, 211, 217, 224, 226, 228, 355, 371, 421, 448, 500) ve `css/giris.css` (satır 17, 34, 52, 69–71, 108, 129, 134, 143–144); bu seçicileri içeren tüm kurallar tamamen atılır: koyu temada düğme yazı rengi (`--kontra` / `#04231B`) bozulur, kayıt/tanıtım ilerleme çubuğu (`.k-cizgi`, `.tn-cizgi`) görünmez olur, klavye açılınca `.alt` ve `.yuzen` gizlenmez, sohbet yazı kutusu `.yaz.sb` bozulur; Chrome 88'den eski WebView'larda (`:is()`, `:where()` ve `:not(a, b)` seçici listesi Chrome 88'de geldi); en küçük düzeltme:
  ```css
  /* :is(...) kurallarını düz virgüllü seçiciye aç, örn. premium.css:371 */
  .klavyeli .alt, .klavyeli .yuzen { visibility: hidden; }
  /* giris.css:143–144: :not(.cizgili,.misafir-dugme) yerine */
  html body .giris .dugme:not(.cizgili):not(.misafir-dugme) { color: #04231B; }
  ```

- **[önem: yüksek]** `js/hareket.js` (`kaldir`, `cikis`, `birak`, `ciz`, `fotograf`, `git` — satır 132, 158, 290, 465, 709, 780), `js/sayfalar.js` (satır 24, 38, 353, 370, 376, 718, 922, 927, 938, 954), `js/cekirdek.js` (satır 317, 463), `js/emanet.js` (satır 194); `el.inert = true` yalnızca JS özelliği yazar, HTML `inert` özniteliğine yansımaz; `css/premium.css:251` (`[inert] { pointer-events: none }`) ve `closest('[inert]')` çalışmaz, kapanan katmanlar tıklamaları yutar ve çekmece açıkken `#kabuk` tıklanabilir kalır; Chrome 102'den eski WebView'larda (`HTMLElement.prototype.inert` Chrome 102'de geldi); en küçük düzeltme:
  ```js
  // js/cekirdek.js içine ekle ve tüm .inert = / closest('[inert]') yerlerinde kullan
  E.dondur = function (el, acik) {
    if (!el) return;
    el.inert = !!acik;
    if (acik) el.setAttribute('inert', ''); else el.removeAttribute('inert');
  };
  ```

- **[önem: yüksek]** `css/premium.css` (`.yaz:has(textarea)`, `.yk-hap:has(form)`, `body:has(.yaz textarea:focus)`, `.yaz.sb:has(.yaz-ist)` — satır 367, 371, 373–376, 449) ve `css/giris.css` (`h2:has(+p)` — satır 33); `:has()` kuralları düşer: cevap/sohbet yazı alanı çok satırda hiç büyümez (üstelik satır 376'daki `:has()` dışındaki `.yaz textarea { height: 100% }` flex yerleşimini bozar), fenerden hızlı cevap açınca form tek satırda taşar, odadaki istişare düğmesi yazı alanının üstüne biner; Chrome 105'ten eski WebView'larda (`:has()` Chrome 105'te geldi); en küçük düzeltme:
  ```css
  /* :has() yerine JS ile .oto / .cevapli / .istli sınıfı ver */
  .yaz.oto { display: grid; grid-template-columns: minmax(0, 1fr) 48px; align-items: end; }
  .yaz.oto textarea { height: 100%; align-self: stretch; }
  .yk-hap.cevapli { flex-wrap: wrap; width: 90%; border-radius: 24px; }
  ```

- **[önem: yüksek]** `css/app.css` (`.vi-l span`, `.kb-tur button.on`, `.kb-ust em.cevaplandi`, `.kb-cevap b`, `.oc-bu`, `.oc-tek`, `.ep-adim`, `.ys-secili button`, `.obl-d button` — satır 1110, 1125, 1136, 1141, 1176, 1186, 1203, 1344, 1377) ve `css/premium.css` (`html[data-tema=koyu]` — satır 18–22); koyu temada `--vurgu-koyu` koyu renkte (`#075C44`, Çini `#084F65`, Mürdüm `#502E6F`) kaldığından koyu `--vurgu-zemin` üstündeki metinler ~1,5:1 kontrastla okunmaz hâle gelir; koyu tema (Fecr Modu kapalı) etkin olduğunda bu ekranların herhangi birinde; en küçük düzeltme:
  ```css
  /* css/premium.css sonuna */
  html[data-tema="koyu"] .vi-l span,
  html[data-tema="koyu"] .kb-tur button.on,
  html[data-tema="koyu"] .kb-ust em.cevaplandi,
  html[data-tema="koyu"] .kb-cevap b,
  html[data-tema="koyu"] .oc-bu,
  html[data-tema="koyu"] .oc-tek,
  html[data-tema="koyu"] .ep-adim,
  html[data-tema="koyu"] .ys-secili button,
  html[data-tema="koyu"] .obl-d button { color: var(--vurgu); }
  ```

- **[önem: yüksek]** `css/app.css` (`.uzl .uzl-d` — satır 1278), `css/premium.css` (satır 53) ve `js/nakil.js` (`E.is['uzlet-ac']` — satır 167); `premium.css:53` kuralındaki `html body :is(..., button.dolu, ...)` özgüllüğü `(0,3,2)` olduğu için `.uzl .uzl-d` `(0,2,0)` içindeki `color: #fde68a` rengini `--kontra` (`#071513`, siyaha yakın) ile ezer ve koyu lacivert düğme üstünde siyah yazı (~1,3:1 kontrast) okunmaz olur; koyu temada Nizam › Uzlete Çekil yaprağı açıldığında; en küçük düzeltme:
  ```css
  /* css/premium.css sonuna */
  html body .uzl button.dolu.uzl-d { color: #fde68a; }
  ```

- **[önem: yüksek]** `js/hareket.js` (`E_klavye` / `uygula` — satır 735–752) ve `css/app.css` (`.yaprak`, `.pencere`, `.nesir` — satır 376, 405, 414); `E_klavye` yalnızca `.sayfa > .yaz` ve `.sayfa > .yaz-kap` alanlarını `--klavye` kadar kaydırır; `.nesir` araç çubuğu (`.araclar`), `.yaprak.kisa` içindeki formlar (`kelam-tadil`, `odaIstisare`, `yoldasSec`), `.pencere` (`sifre-guncelle`) ve `.g-form`/`.ep`/`.kb` düğmeleri klavyenin altında kalır; Android köprüsü `E_klavye` ile klavyeyi bindirdiğinde (`adjustNothing` / `WindowInsets`); en küçük düzeltme:
  ```css
  /* css/premium.css içine */
  .nesir, .yaprak { padding-bottom: var(--klavye, 0px); }
  .klavyeli .pencere { top: calc((100% - var(--klavye, 0px)) / 2); max-height: calc(100% - var(--klavye, 0px) - 24px); }
  .g-form, .ep, .kb { padding-bottom: calc(30px + var(--guven) + var(--klavye, 0px)); }
  ```

- **[önem: yüksek]** `css/app.css` (`.ust`, `.yaz`, `.nesir .nb`, `.nesir .araclar`, `.tv-alt`, `.izle-x`, `.izle-sayi`, `.ist-oda` — satır 89, 229, 415, 434, 538, 551, 553, 1447), `css/premium.css` (`.ust`, `#govde`, `.cm-bas`, `.yaz.sb` — satır 64, 358, 360, 395, 447), `css/giris.css` (`.g-geri`, `.k-cizgi` — satır 30, 67); `index.html:5` `viewport-fit=cover` ayarladığı hâlde üst bar ve tam ekran kapatma düğmeleri `safe-area-inset-top` almaz (çentik/durum çubuğuna biner; kayıt ekranında `.g-geri` ile `.k-cizgi` çakışır), alt tarafta `.yaz`, `.nesir .araclar`, `.tv-alt` ve `.yaprak.kisa .yi` `safe-area-inset-bottom` (`--guven`) almadığı için hareket çubuğunun altına biner; çentikli veya uçtan uca (edge-to-edge) hareket çubuklu Android telefonlarda; en küçük düzeltme:
  ```css
  html:root { --ust-guven: env(safe-area-inset-top, 0px); }
  .ust { height: calc(62px + var(--ust-guven)); padding-top: var(--ust-guven); }
  #govde, .sakli-akis { top: calc(62px + var(--ust-guven)); }
  .nesir .nb { height: calc(68px + var(--ust-guven)); padding-top: var(--ust-guven); }
  .cm-bas { padding-top: calc(20px + var(--ust-guven)); }
  .izle-x { top: calc(14px + var(--ust-guven)); }
  .g-geri { top: calc(28px + var(--ust-guven)); }
  .yaz, .nesir .araclar, .tv-alt, .yaprak.kisa .yi { padding-bottom: calc(16px + var(--guven)); }
  ```

- **[önem: yüksek]** `js/baslat.js` (`iceriAl` — satır 353) ve `js/hareket.js` (`fener` -> `ciz` — satır 458); `document.activeElement` `null` (veya eski WebView'da `.blur` yöntemi olmayan SVG öğesi) olduğunda `document.activeElement.blur()` giriş akışını `TypeError` ile yarım bırakır, `document.activeElement.matches(...)` ise fener bildirim çizimini çökertir; odak WebView dışındayken ya da giriş geçişi anında; en küçük düzeltme:
  ```js
  // baslat.js:353
  if (!E.$('#giris').hidden) { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); E.gecisPerdesi(false); }
  // hareket.js:458
  var ae = document.activeElement;
  var engel = document.hidden || E.katmanlar.length || $('.muhurlu,.emn,.cekmece') ||
    !$('#kabuk') || $('#kabuk').hidden || !!(ae && ae.matches && ae.matches('input,textarea'));
  ```

- **[önem: yüksek]** `js/ekranlar.js` (`E.is.tasdik` — satır 229–232) ve `js/nakil.js` (`E.is.nakil` — satır 47–50); `tasdik_degistir` yanıtı `null`/eksik alanlı gelirse `r.tasdikledim` `TypeError` fırlatır ve `.then(onOk, onErr)` yapısı yüzünden `onErr` çalışmaz, iyimser sayaç geri alınmaz ve tasdik düğmesi kalıcı olarak `disabled = true` kalır; `kelam_nakil` yanıtı boşsa `nakilGuncelle(id, r)` `r.nakledildi` okurken çöker; sunucudan boş/eksik RPC yanıtı döndüğünde; en küçük düzeltme:
  ```js
  // ekranlar.js:229
  return E.rpc('tasdik_degistir', { p_kelam: id }).then(function (r) {
    if (!r || typeof r.tasdikledim === 'undefined') throw new Error('islem_gecersiz');
    yansit(r.tasdikledim, r.tasdik_sayisi || 0, false);
  }).catch(function (h) { E.sondur(el); yansit(once, sayi, false); throw h; });
  // nakil.js:47
  if (!r || typeof r.nakledildi === 'undefined') throw new Error('islem_gecersiz');
  ```

- **[önem: yüksek]** `js/hesap.js` (`yukle` — satır 61), `js/emanet.js` (`kvkk-basvurularim` — satır 450), `js/sayfalar.js` (`kelamSayfa` -> `ciz`, `yukle`, `gonder` — satır 16, 25, 72); `oturumlarim` veya `basvurularim` `null` dönerse `l.filter`/`l.length` `TypeError` atar; `kelam_detay` yanıtında `cevaplar` eksikse `d.cevaplar.some` ve `veri.cevaplar.length` çöker; `kelam_nakset` boş yanıt verirse `c.id` çöker; sunucu boş veya eksik alanlı JSON döndürdüğünde; en küçük düzeltme:
  ```js
  // hesap.js:61 ve emanet.js:450
  l = Array.isArray(l) ? l : [];
  // sayfalar.js:25
  if (d && d.kelam) d.cevaplar = Array.isArray(d.cevaplar) ? d.cevaplar : [];
  // sayfalar.js:72
  if (!c || c.id == null) throw new Error('islem_gecersiz');
  ```

- **[önem: yüksek]** `js/hareket.js` (`fener` -> `hap.ontouchstart` / `ontouchmove` / `ontouchend` — satır 505–518); 4500 ms otomatik kapanma zamanlayıcısı (`saat`, satır 524) parmak değdiğinde durdurulmaz; kullanıcı fener bildirim hapını sürüklerken süre dolarsa `bitir(false)` `aktif = null` yapar ve bir sonraki `touchmove`/`touchend` olayı `aktif.tur` okurken `TypeError` atar; fener bildirimine 4,5. saniyede dokunup sürüklerken; en küçük düzeltme:
  ```js
  hap.ontouchstart = function (o) {
    if (!hap || hap._cevap || !aktif) return;
    if (o.touches.length !== 1) return hap.ontouchcancel();
    clearTimeout(saat);
    dokun = { y: o.touches[0].clientY, t: performance.now(), d: 0 };
  };
  // ontouchmove ve ontouchend başına ekle:
  if (!dokun || !hap || !aktif) return;
  ```

- **[önem: yüksek]** `js/emanet.js` (`verilerim-hazirla`, `kvkk-basvuru` — satır 399, 434), `js/ekranlar.js` (`kunye-kaydet`, `sifre-kaydet` — satır 574, 806), `js/nakil.js` (`kelam-tadil`, `uzlet-onay` — satır 83, 173), `js/istisare.js` (`odaIstisare` — satır 128), `js/engel.js` (`engel-yap`, `engel-kaldir` — satır 34, 48–52); istek bitmeden kullanıcı sayfa/katmanı kapatıp yenisini açarsa geç dönen yanıt koşulsuz `E.sayfaKapat()` / `E.katmanKapat()` veya `E.git('profil')` çağırarak yanlış ekranı kapatır; ayrıca `engel-kaldir` "Meclis Huzuru" sayfasında `t.yukle()`'yi iki kez (satır 51 ve `yenile()` satır 8) çağırır; yavaş ağda gönderim yapıp hemen geri çıkıldığında; en küçük düzeltme:
  ```js
  // Örnek: emanet.js:432 (diğer katmanlar için E.katmanlar[E.katmanlar.length - 1] === sar)
  var sayfa = E.yigin[E.yigin.length - 1];
  E.rpc('kvkk_basvur', { p_tur: secili, p_metin: t.value }).then(function () {
    if (E.yigin[E.yigin.length - 1] === sayfa) E.sayfaKapat();
    E.tost('Başvurun alındı. En geç 30 gün içinde cevaplanacak.', 'iyi');
  });
  // engel.js:50–52: yalnızca yenile() bırak, fazladan t.yukle() satırını sil
  ```

- **[önem: orta]** `css/app.css` (flex `gap` satırları — ör. 150, 196, 221, 229, 256, 409, 654, 465, 488) ve `css/premium.css` (satır 122, 170, 192, 351–352, 437, 472); eski WebView'da olmayan CSS özellikleri yüzünden düzen ve göstergeler bozulur: Flexbox `gap` (Chrome 84) yokluğunda pencere/profil düğmeleri ve balonlar yapışır, `conic-gradient` (Chrome 69) yokluğunda `.halka`/`.ring`/`.naks-halka` görünmez olur, `padding-inline`/`margin-inline` (Chrome 87) yokluğunda 320–370 px kelam girintisi çalışmaz, `aspect-ratio` (Chrome 88) yokluğunda `.gf .ek` yüksekliği 0'a çöker, `color-mix` (Chrome 111) `app.css:654` `.nk-m`'de yedeksiz olduğu için mühür rozeti zeminsiz kalır; Chrome 61–110 arası Android WebView sürümlerinde; en küçük düzeltme:
  ```css
  .nk-m { background: var(--vurgu-zemin); background: color-mix(in srgb, var(--vurgu) 12%, transparent); }
  .halka, .ring, .naks-halka { background: var(--cizgi); } /* conic-gradient önüne yedek */
  @media (max-width: 370px) { .kart.kelam { padding-left: 62px; padding-right: 12px; } }
  .gf .ek { height: 0; padding-top: 100%; }
  .dgm > * + *, .profil-dgm > * + * { margin-left: 10px; }
  ```

- **[önem: orta]** `css/giris.css` (`.g-form.karsila`, `.k-ad`, `.ter` — satır 58–61, 116, 122, 145) ve `css/premium.css` (`.giris` — satır 58); 621–660 px yükseklikteki (veya büyük yazı ayarlı) telefonlarda `@media (max-height: 620px)` devreye girmez ve `position: absolute` olan `.k-ad` alttaki "Meclise katıl" düğmesinin üstüne biner; ayrıca `min()` ve `clamp()` (Chrome 79'da geldi) desteklenmeyen Chrome 61–78 WebView'da `.k-ad`'ın `top` kuralı tamamen düşüp başlık üstteki hilal simgesine biner; kısa/orta boy ekranlarda, büyük yazıda veya Chrome < 79 WebView'da; en küçük düzeltme:
  ```css
  /* giris.css:58–61 yerine tüm ekranlarda akış içi yerleşim */
  .g-form.karsila { justify-content: flex-start; padding: 44vh 24px calc(26px + var(--guven)); }
  .k-ad { position: static; margin-bottom: 16px; text-align: center; }
  .k-alt { margin-top: auto; display: flex; flex-direction: column; }
  ```

- **[önem: orta]** `js/ekranlar.js` (`E.kelamKart` — satır 27–32, 44–49) ve `css/premium.css` (`.kelam .bas`, `.kelam .alt-satir` — satır 89–100, 191–197); 320–360 px genişlikte `.kz` (`· 11 Kas 2025 · tadil edildi`, `flex: none; white-space: nowrap`) + `.tur-muhur` + `.bas-menu` (`44px`) yazar adını (`<b>`) 0 px'e sıkıştırıp tamamen yok eder; alt satırda `gorulme` `E.sayiKisa` kullanırken `tasdik_sayisi`, `cevap_sayisi`, `nakil_sayisi` ham yazılır ve 1000+ sayıda (ör. `12450`) ya da büyük yazıda 4. öğe alt satıra sarkarak satırı bozar; 320 px ekranda, tadil edilmiş/eski tarihli kelamda veya 1000+ etkileşimde; en küçük düzeltme:
  ```js
  // ekranlar.js:45–48
  E.sayiKisa(k.tasdik_sayisi || 0) /* cevap_sayisi ve nakil_sayisi için de aynı */
  ```
  ```css
  /* premium.css içine */
  .kelam .bas .kim b { min-width: 48px; }
  .kelam .bas .kz { flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; }
  ```

- **[önem: orta]** `css/app.css` (`.sayilar`, `.sayfa .ust .ad`, `.yl-o b`, `.yl-o span` — satır 262, 339, 630–632), `css/premium.css` (`.ust .marka.isim`, `.yk-hap` — satır 67, 275) ve `js/sayfalar.js` (`yoldasListeSayfa` — satır 977); `display: flex` kapsayıcısında `text-overflow: ellipsis` çalışmadığı için `.yl-o b` ve `.sayfa .ust .ad` uzun isimde onay rozetini keser, `yoldasListeSayfa`'da isim ile `@kunye` alt alta değil yan yana dizilip taşar; `.yl-o span` 320 px'te "İstek Gönderildi" düğmesinin altına girer; `.ust .marka.isim`'de `text-overflow: ellipsis` ve `.yk-hap b`'de `min-width: 0` eksiktir; `.sayilar` 10000+ sayıda/büyük yazıda taşar; uzun isim, uzun künye, 320 px veya 1000+ takipçide; en küçük düzeltme:
  ```css
  .yl-o span { flex-wrap: wrap; gap: 4px 8px; }
  .sayilar { flex-wrap: wrap; padding: 14px 16px; }
  .ust .marka.isim { text-overflow: ellipsis; }
  .yk-hap b { min-width: 0; }
  .sayfa .ust .ad > div { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  ```

- **[önem: orta]** `css/app.css` (`.ders .ad b`, `.ders p`, `.profil-bas h3`, `.profil-bas .bio`, `.kb-tur button`, `.ist-s`, `.balon.anketli`, `.bl-orta b`, `.bl-orta p` — satır 184, 188, 250–252, 1123, 1397, 1435, 1535–1537) ve `css/premium.css` (`.renkler.satir`, `.alt button` — satır 252, 499); boşluksuz uzun kelime profil başlığını/biyografisini, Suffe ders kartını, bildirim alıntısını ve anket seçeneğini (`.ist-s` grid `1fr` -> `minmax(auto, 1fr)`) yatayda taşırır; `.balon.anketli { min-width: 250px }` 320 px'te `.oda-m` içinde (242 px alan) ekrandan taşar; `.kb-tur button { height: 46px }` büyük yazıda "Zararın giderilmesi" yazısını keser; `.renkler.satir` ve `.alt button` (5 sekme, `13px`) 320 px + büyük yazıda komşu sekmeye biner; 320 px genişlikte, boşluksuz uzun kelimede veya büyük yazı ayarında; en küçük düzeltme:
  ```css
  .profil-bas h3, .profil-bas .bio span, .ders .ad b, .ders p,
  .bl-orta b, .bl-orta p, .ist-et { min-width: 0; overflow-wrap: anywhere; word-break: break-word; }
  .balon.anketli { min-width: 0; width: 100%; max-width: 280px; }
  .kb-tur button { height: auto; min-height: 46px; padding: 8px 12px; }
  .renkler.satir { flex-wrap: wrap; }
  .alt button { min-width: 0; overflow: hidden; white-space: nowrap; font-size: 11.5px; }
  ```

- **[önem: orta]** `js/ekranlar.js` (`E.is['ayar-izole']`, `E.is['ayar-biyometrik']`, `E.is['hesap-sil']` — satır 772, 779, 814), `js/engel.js` (`E.is['engel-yap']`, `E.is['engel-kaldir']` — satır 29, 45), `js/hesap.js` (`ic.onclick` — satır 76–92), `js/sayfalar.js` (`bildirimler` `[data-istek]` — satır 596); tıklama anında kilit (`disabled`) konmadığından çift dokunuşta `izole_ayarla`, `engelle`, `engel_kaldir`, `oturum_kapat` iki kez çalışır veya iki onay penceresi üst üste açılır; `[data-istek]` yalnızca basılan düğmeyi kilitleyip yanındaki "Reddet"/"Tasdik Et" düğmesini açık bırakır (eşzamanlı çelişkili istek); `ayar-biyometrik` çift dokunuşta tekil `biyoGeri` geri çağırımını ezer; hızlı çift dokunuşta; en küçük düzeltme:
  ```js
  // ekranlar.js:772 (ayar-izole) ve engel.js:29, 45 için ortak kalıp
  E.is['ayar-izole'] = function (el) {
    if (el.disabled) return;
    el.disabled = true;
    return E.rpc('izole_ayarla', { p_acik: !E.ben.izole }).then(function (r) {
      E.ben.izole = !!r; E.kabukYenile(true);
    }).finally(function () { el.disabled = false; });
  };
  // sayfalar.js:596 ([data-istek])
  var grup = ist.parentNode.querySelectorAll('button');
  [].forEach.call(grup, function (x) { x.disabled = true; });
  ```

- **[önem: orta]** `js/cekirdek.js` (tıklama dağıtımı — satır 318) ve `js/nakil.js` (`E.is.nakil` — satır 35–56); `cekirdek.js:318` yalnızca `#kabuk` içindeki tıklamaları engeller; açık bir `.sayfa` (`araSayfa`, `yoldasSayfa`, `muhurSayfa`, `emanet-ac`) içindeki kelam, yoldaş veya `⋮` düğmesine çift dokunulursa yığına aynı sayfa/katman iki kez açılır; ayrıca `kelam_nakil` isteği sürerken karta tekrar basılırsa ikinci nakil isteği ters durumla yarışır; alt sayfa içinde çift dokunuşta; en küçük düzeltme:
  ```js
  // cekirdek.js:284 (E.sayfaAc başına)
  var ust = E.yigin[E.yigin.length - 1];
  if (ust && ust.ad === tanim.ad && ust.kelamId === tanim.kelamId && Date.now() - (ust._an || 0) < 350) return ust.el;
  tanim._an = Date.now();
  // nakil.js:35 (E.is.nakil başına)
  if (k._nakilBekle) return;
  ```

- **[önem: orta]** `js/sayfalar.js` (`E.is.bildirimler` -> `yukle` — satır 538–546); bildirim yaprağı açılıp yanıt gelmeden hemen kapatılırsa veya hesap değiştirilirse `bildirim_listesi` döndüğünde `y.isConnected` ve `hesap === E.veri` denetlenmez: kullanıcı görmediği hâlde `bildirimleri_okundu` RPC'si gider ve çıkış yapılmışsa `E.ben.okunmamis_bildirim = 0` satırı `TypeError` atar; bildirim yaprağını açıp anında kapatınca ya da çıkış yaparken; en küçük düzeltme:
  ```js
  var hesap = E.veri;
  // yukle() .then başına:
  if (hesap !== E.veri || !y.isConnected || y.parentNode.hasAttribute('inert')) return;
  // okundu .then içine:
  if (hesap === E.veri && E.ben) { E.ben.okunmamis_bildirim = 0; E.rozetCiz(); }
  ```

- **[önem: orta]** `js/sayfalar.js` (`yoldasSec`, `araSayfa`, `yoldasListeSayfa` — satır 278–294, 439, 1006–1025) ve `js/hesap.js` (`cihazlar-ac`, `eposta-degistir` — satır 60, 129, 152); `yoldasSec` (`bekle`), `araSayfa` (`bekle`) ve `yoldasListeSayfa` (`aramaZ`) arama zamanlayıcıları sayfa/katman kapandığında `clearTimeout` edilmez ve 300 ms sonra gereksiz RPC atar; kapanma/çıkış sonrası geç dönen yanıtlarda `E.ben.id`, `E.ben.takip_edilen_sayisi` çökebilir veya `eposta-degistir` `E.oturum.user` alanını yanlış oturuma yazabilir; arama kutusuna yazıp hemen geri çıkıldığında veya ağ yavaşken; en küçük düzeltme:
  ```js
  // Örnek: sayfalar.js:275 (yoldasSec)
  var hesap = E.veri;
  y.parentNode._kapaninca = function () { clearTimeout(bekle); sayac++; };
  // .then başında:
  if (s !== sayac || !kap.isConnected || hesap !== E.veri || !E.ben) return;
  ```

- **[önem: orta]** `js/nakil.js` (`gorulmeIzle`, `gonder` — satır 111–137); `setInterval(gonder, 6000)` oturum yokken ve uygulama arka plandayken bile sürekli çalışır; `gonderildi`, `bekleyen` zamanlayıcıları ve `IntersectionObserver` (`gozcu`) çıkışta (`E.bellekTemizle`) temizlenmez, bu yüzden aynı cihazda ikinci bir hesap açılınca önceki hesabın gördüğü kelamların görülmesi sayılmaz ve `gozcu` görülmüş kartları izlemeye devam eder; uzun oturumda veya hesap değiştirildiğinde; en küçük düzeltme:
  ```js
  // nakil.js içine temizleyici ekle ve E.bellekTemizle'den çağır
  E.gorulmeSifirla = function () {
    Object.keys(bekleyen).forEach(function (k) { clearTimeout(bekleyen[k]); });
    sira = {}; gonderildi = {}; bekleyen = {};
    if (gozcu) gozcu.disconnect();
  };
  // bekleyen[id] zamanlayıcısı içinde sira[id] = 1 sonrası:
  if (gozcu) gozcu.unobserve(g.target);
  ```

- **[önem: orta]** `js/ekranlar.js` (`E.kelamListe` -> `goz` — satır 87–90, `E.profilSekmeleri` — satır 495–512); her `kelamListe` çağrısı yeni bir `IntersectionObserver` (`goz`) kurar ancak profil sekmesi değiştirildiğinde veya yoldaş/mühür sayfası kapatıldığında `goz.disconnect()` hiç çağrılmaz; çok kez sekme/profil değiştiren uzun oturumlarda gözlemci sızıntısı birikir; profil sekmeleri veya yoldaş/mühür sayfaları arasında sık dolaşıldığında; en küçük düzeltme:
  ```js
  // E.kelamListe dönüş nesnesine ekle:
  kapat: function () { if (goz) goz.disconnect(); }
  // E.profilSekmeleri başına ekle:
  if (kap._liste && kap._liste.kapat) kap._liste.kapat();
  ```

- **[önem: orta]** `js/cekirdek.js` (`E.dosyaSec` — satır 240–247), `js/medya.js` (`E.dosyalarSec`, `tarayicidaVideo` — satır 21–31, 138–156) ve `js/sayfalar.js` (`nesret` -> `sar._kapaninca`, `fotoIsle`, `oz.onclick` — satır 704–714, 785, 845); `<input type="file">` `'cancel'` olayı Chrome 113'te geldiği için Chrome 61–112 WebView'da dosya seçici iptal edilince olay tetiklenmez, gizli `<input>` DOM'da birikir ve Promise hiç çözülmez; ayrıca `sayfalar.js:785`'te üretilen `URL.createObjectURL(r.blob)` hiç `URL.revokeObjectURL` edilmez ve `tarayicidaVideo`'daki XHR `E.videoIptal` ile durdurulmaz; Chrome < 113 WebView'da dosya seçimi iptal edildiğinde veya çok fotoğraf eklenip çıkarıldığında; en küçük düzeltme:
  ```js
  // dosyaSec / dosyalarSec içinde click öncesi:
  window.addEventListener('focus', function () {
    setTimeout(function () { if (!bitti) son([]); }, 400);
  }, { once: true });
  // sayfalar.js:704 (sar._kapaninca) ve 845 (silme) içinde:
  if (m.onizleme && m.onizleme.indexOf('blob:') === 0) URL.revokeObjectURL(m.onizleme);
  ```

- **[önem: düşük]** `js/cekirdek.js` (`E.saat`, `E.once`, `E.tamZaman`, `E.kisaZaman`, `E.gunAdi` — satır 39–67), `js/ekranlar.js` (`E.cekmeceCiz`, `EKRAN.mesajlar` — satır 343, 468) ve `js/sayfalar.js` (`bildirimler` — satır 518); `E.kelamSure` dışında hiçbir tarih işlevi `isNaN(d.getTime())` denetlemez, eksik/bozuk tarihte ekranda `NaN:NaN` veya `NaN undefined` yazar; ayrıca sohbet satırındaki `s.okunmamis`, çekmecedeki `bekleyen` ve bildirim çipindeki `yeniSayi` üst sınırsız olduğundan 1000+ değerde rozet genişleyip satırı sıkıştırır; eksik tarihli kayıtta veya 1000+ okunmamış bildirim/mesajda; en küçük düzeltme:
  ```js
  // cekirdek.js tarih işlevlerinin başına:
  if (!t || isNaN(d.getTime())) return '';
  // ekranlar.js:468 (ve 343, sayfalar.js:518):
  (s.okunmamis > 99 ? '99+' : s.okunmamis)
  ```

- **[önem: düşük]** `css/app.css` (`.kb-ust em`, `.obl-r` — satır 1135, 1381), `js/ekranlar.js` (`E.kelamListe` -> `ciz`, `E.profilSekmeleri` — satır 134, 503) ve `js/sayfalar.js` (`kelamSayfa` -> `gonder` — satır 74–80); koyu temada `.kb-ust em` ("İnceleniyor") ve `.obl-r` koyu kahve `#b45309` kalır (~2,6:1 kontrast); seçkin kelamı olup normal akışı 0 dönen profilde `bos: ''` nedeniyle metinsiz boş simge kutusu çizilir; 0 cevaplı kelama 1. cevap eklendiğinde kart `.yanitlar` dışına ve "Cevaplar" başlığı olmadan eklenir; koyu temada KVKK/oda ekranında veya 0/1 ögeli profil ve kelam detayında; en küçük düzeltme:
  ```css
  html[data-tema="koyu"] .kb-ust em, html[data-tema="koyu"] .obl-r { color: var(--kandil); }
  ```
  ```js
  // ekranlar.js:134
  if (!liste.length) kap.innerHTML = o.bos ? '<div class="bos-not">' + ikon(o.bosIkon || 'star-crescent') + esc(o.bos) + '</div>' : '';
  ```

- **[önem: düşük]** `js/hareket.js` (`E.fotograf` — satır 686, 702), `js/baslat.js` (`sahneYerles` — satır 51), `js/emanet.js` (`muhurle`, `kapat` — satır 273–322) ve `js/medya.js` (`sonra` — satır 244–245); *(olası)* Chrome 61 öncesi WebView'da `r.x`/`r.y` (`DOMRect.x/y` Chrome 61'de geldi) `undefined` olup `translate(NaNpx, NaNpx)` üretir ve yakınlaştırılan fotoğraf sınırlandırılmadığı için ekran dışına sürüklenebilir; `baslat.js:51` `#g-sifre` yokken `resize` gelirse `E.$('#g-sifre').value` `TypeError` atar; `emanet.js:316` (`kapat`) giriş filmi sırasında zorunlu çıkış olursa müzik/zamanlayıcıyı durdurmaz; `medya.js:244` capture `scroll` dinleyicisi video yokken bile her kaydırmada zamanlayıcı kurar; en küçük düzeltme:
  ```js
  // hareket.js:686: r.x / r.y yerine r.left / r.top
  // baslat.js:51
  var sf = E.$('#g-sifre');
  E.sahne.oran(girisModu === 'kod' ? kodPay() : girisModu === 'kayit' && kayitAdim === 3 ? .1 + gucPuan(sf ? sf.value : '') * .225 : 1).bicim(simgeSec());
  // medya.js:244
  function sonra() { if (!gorunur.size && !aktif) return; clearTimeout(bekle); bekle = setTimeout(sec, 120); }
  ```

Not: Güvenlik açısından ek gözden geçirme için yalnızca şu dosya adları not edilmiştir: `app/src/main/assets/www/js/ekranlar.js`, `app/src/main/assets/www/js/emanet.js`, `app/src/main/assets/www/js/istisare.js`.
