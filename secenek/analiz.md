# ERKAM Ürün ve Ön Yüz Analizi

## 1. Güçlü yanlar

- `js/cekirdek.js` (`E.yerel`, `E.rpcTek`, `E.onden`) önbellekleme, istek birleştirme ve dokunmada önden çekme sağlıyor.
- `js/ekranlar.js` (`E.git`, `.sakli-akis`) Şûra ve Suffe DOM ağaçlarını saklayarak sekme geçişlerinde yeniden çizimi önlüyor.
- `js/sohbet.js` (`E.kuyruk`, `E.anahtar`) mesajları sayfadan bağımsız sırada gönderip çevrimdışı kalanları yeniden deniyor.
- `js/hareket.js` (`E.yay`, `cikis`, `E.fener`) yay fiziği, yarıda yakalanan geçişler ve `prefers-reduced-motion` uyumu sunuyor.
- `css/premium.css` tema paletleri, `content-visibility:auto` ve 44px dokunma hedefleriyle tutarlı bir dil kuruyor.

## 2. Hız ve akıcılık

1. **Nerede:** `js/ekranlar.js` (`E.kelamListe`: `ciz`, `yukle`). **Ne yapılmalı:** Kartlarda `JSON.stringify(k)` yerine alan bazlı kısa imza (`id`, `tadil`, sayaçlar) üret; yenilemede ardışık `await` yerine ilk sayfayı üstten birleştir. **Beklenen etki:** Ana iş parçacığı ve ağ yükü azalır. **Emek:** küçük.
2. **Nerede:** `js/cekirdek.js` (`E.yerel`). **Ne yapılmalı:** Her kayıtta `Object.keys(localStorage)` taramak yerine bellek içi boyut/zaman dizini tut; `taslak/` ve `oda/` yazmalarını `E.bosta` içine ertele. **Beklenen etki:** Mesajlaşmada senkron depolama takılmaları azalır. **Emek:** küçük.
3. **Nerede:** `js/sohbet.js` (`E.cikartma`, `dondur`, `kucult`). **Ne yapılmalı:** `pn-ic.cik` açılınca 12 kanvası birden oynatma, durağan kare (`kare(o, 2.4)`) çizip dokunulanı canlandır; `kucult` kaydını Android köprüsüne (`E.videoBaslat` deseni) devret. **Beklenen etki:** GPU/CPU sıçraması ve video beklemesi düşer. **Emek:** orta.
4. **Nerede:** `css/premium.css` (`@font-face`) ve `index.html`. **Ne yapılmalı:** Dört `@font-face` kuralında `font-display: block` yerine `swap` kullan; 24 `<script>` ve 3 CSS dosyasını birleştirip `defer` ekle. **Beklenen etki:** İlk boyama gecikmesi ve ayrıştırma yükü düşer. **Emek:** orta.
5. **Nerede:** `js/sayfalar.js` (`E.is.nesret`), `js/sohbet.js` (`yokla`), `js/oda.js` (`zamanlayici`), `js/baslat.js` (`nabiz`, `isikBaslat`). **Ne yapılmalı:** `E.is.nesret` içindeki 150 ms `setInterval` yerine `medyaGuncelle` olayını kullan; `E.canli` açıkken çalışan ayrı yoklamaları tek koordinatörde topla. **Beklenen etki:** Gereksiz DOM yazımları ve çakışan RPC'ler azalır. **Emek:** orta.
6. **Nerede:** `js/hareket.js` (`damla`, `E.fener`). **Ne yapılmalı:** `getBoundingClientRect`/`getComputedStyle` okumalarını `style.minWidth` yazımından önce bitir; `sade` cihazlarda `clip-path` ve `.iz-isik` yerine `transform`/`opacity` uygula. **Beklenen etki:** Düşük donanımlı cihazlarda bildirim geçişi akıcılaşır. **Emek:** küçük.

## 3. Kullanım ve tasarım

1. **Özel kavramlar (`js/ekranlar.js` `SEKME`, `EKRAN.heybe`; `js/sayfalar.js` `kelamMenu`):** Şûra, Suffe, Neşret, Heybe, Tadil, İktibas ve Uzlet yeni üyeyi duraksatıyor. **Çözüm:** İlk oturumda kısa kavram rehberi ve boş ekranlarda düz karşılıklar ("Heybe · Kaydedilenler", "Tadil Et · Düzenle") göster.
2. **Neşret kategori eksiği (`js/sayfalar.js` `E.is.nesret`; `js/ekranlar.js` `E.KATEGORI_AD`):** `kategori` `'ilim'` sabitinde kalıyor, İlim/Tecrübe/İnfak/Adap seçilemiyor; mühür ekleme şekli belirsiz. **Çözüm:** Tek satırlık kategori çipleri ekle, yer tutucuyu `"#konu yazıp boşluğa bas"` yap.
3. **Gizli Heybe düğmesi (`js/ekranlar.js` `E.kelamKart`, `E.is.heybe`; `js/sayfalar.js` `kelamMenu`):** Kaydetme `bas-menu` altında; yalnız üç nokta renkleniyor (`.kelam.heybede .bas-menu`) ve `E.is.heybe` olmayan `.alt-satir .heybe` öğesini arıyor. **Çözüm:** Heybe düğmesini alt satıra al, görülme sayacını yalnız detayda (`o.acik`) göster.
4. **Suffe kod ve tamamlama (`js/sayfalar.js` `E.dersSayfa`):** Ayrıştırıcı yalnız `## ` ve `<p>` üretiyor; kod örnekleri bozuluyor, ilerleme yalnız kaydırmaya (`ic.scrollTop / toplam`) bağlı. **Çözüm:** Kod bloğu, satır içi kod ve liste ekle; sona "Tamamladım" düğmesi koy.
5. **Şifre kuralı çelişkisi (`js/baslat.js` `kayitCiz`, `kayitDenetle`, `gucCiz`, `girisYap`; `js/ekranlar.js` `sifre-kaydet`):** Arayüz 8, denetim 6 karakter istiyor; `girisYap` hatada `girisCiz` ile formu sıfırdan çiziyor. **Çözüm:** Alt sınırı tüm denetim ve metinlerde eşitle; hatada `hataYaz` çağır.
6. **Meclis Odaları erişimi (`js/ekranlar.js` `EKRAN.mesajlar`; `js/oda.js` `E.is['oda-kur']`, `yoldasSecici`):** Odalar üçüncü çipte gizli; yeni üye oda adını yazdıktan sonra "önce yoldaş edinmelisin" uyarısına takılıyor. **Çözüm:** Birebir/Odalar ayrımını üst sekmeye al; oda kurmadan önce yoldaş durumunu denetle.

## 4. Erişilebilirlik ve küçük/eski telefonlar

1. **Yakınlaştırma kilidi (`index.html`):** `viewport` içindeki `maximum-scale=1, user-scalable=no` büyütmeyi engelliyor; kaldırılmalı, yazı boyutları `rem` ile sistem ölçeğine uymalı.
2. **Ekran okuyucu semantiği (`js/ekranlar.js` `E.kelamKart`, `EKRAN.nizam`; `js/cekirdek.js` `E.katmanAc`, `E.tost`):** İlk çizimde `aria-pressed`, `.anahtar` için `role="switch"`/`aria-checked`, katmanlarda `role="dialog"`/odak tuzağı ve `#tost` için `aria-live` eksik; kelam metni tıklanabilir `<div>`.
3. **Eski WebView CSS (`css/premium.css`, `css/app.css`):** `.yaz:has(textarea)`, `body:has(.yaz textarea:focus)`, `.sayfa:has(.okuma)` ve `color-mix()` eski WebView'da desteklenmezse yazma ızgarası bozulur; kritik yerleşimler JS sınıflarına taşınmalı.
4. **Dar/kısa ekran taşması (`css/premium.css`, `css/app.css`, `js/sohbet.js` `E.ekEl`, `E.yazAlani`):** Yalnız `max-width:370px` kırılımı var; 250px GIF, 70px kelam boşluğu, 292px emoji paneli ve klavye açıkken ortalanan `.pencere` modalları küçük ekranlarda sıkışır; göreceli genişlik ve kaydırılabilir modal gerekir.
5. **Düşük RAM koruması (`js/sohbet.js` `kucult`, `E.cikartma`; `js/hareket.js` `E.fotograf`):** `captureStream` ile `MediaRecorder` eski cihazlarda kararsız; `E.fotograf` sürüklemesi rAF kısıtsız çalışıyor. `sade` bayrağı küreselleştirilip kanvas DPR düşürülmeli, sürükleme rAF'a alınmalı.

## 5. Yeni özellik önerileri

1. **Kod ve terminal bloğu:** **Ne:** Neşret'te dil seçilebilir, kopyalanabilir monospace kod kutusu. **Neden:** Komut ve hata çıktıları `.kelam .metin` içinde bozuluyor. **Tablo/ekran:** `kelamlar`; `js/sayfalar.js` (`E.is.nesret`), `js/ekranlar.js` (`E.metinHtml`), `css/premium.css`. **Emek:** küçük.
2. **Suffe ders altı soru-cevap:** **Ne:** Ders sonunda o derse bağlı soru/çözüm akışı. **Neden:** Tek yönlü okuma yerine bağlamlı akran öğrenimi sağlar. **Tablo/ekran:** `kelamlar.ders_id`, `ders_sorulari` RPC; `js/sayfalar.js` (`E.dersSayfa`). **Emek:** orta.
3. **Savunma alıştırmaları:** **Ne:** Ders sonunda oltalama başlığı, hatalı log veya güvensiz kod satırını işaretleme pratiği. **Neden:** Siber güvenlikte teoriye ek savunma refleksi kazandırır. **Tablo/ekran:** `suffe_alistirmalar`, `alistirma_cevaplar`; `js/sayfalar.js` (`E.dersSayfa`). **Emek:** orta.
4. **Meclis ders halkası gündemi:** **Ne:** Kurucunun odaya Suffe dersi/konu, saat ve "okudum/katılıyorum" yoklaması sabitlemesi. **Neden:** `js/oda.js` "Ders Halkası" gruplarında gündem mesajlarda kayboluyor. **Tablo/ekran:** `oda_halkalar`, `oda_halka_katilim`; `js/oda.js` (`E.odaSayfa`, `oda-bilgi`). **Emek:** orta.
5. **Heybe çalışma rafları:** **Ne:** Kaydedilen kelam ve dersleri kullanıcı tanımlı teknik raflara ("Linux", "Ağ", "Python") ayırma ve arama. **Neden:** `EKRAN.heybe` tek düz liste olduğundan teknik notlar bulunmuyor. **Tablo/ekran:** `heybe_raflar`, `heybeler.raf_id`; `js/ekranlar.js` (`EKRAN.heybe`, `E.is.heybe`). **Emek:** orta.
6. **Sükûnet saatleri:** **Ne:** Seçilen çalışma veya gece saatlerinde `E.fener` hapını ve push bildirimlerini susturma. **Neden:** `EKRAN.nizam` yalnız tam aç/kapa sunuyor; odaklananlar için saatlik sessizlik gerekir. **Tablo/ekran:** `profiller`/`bildirim_tercihleri` saat alanları; `js/ekranlar.js` (`EKRAN.nizam`), `js/hareket.js` (`E.fener`). **Emek:** küçük.
7. **Süreli çalışma ve CTF ilanı:** **Ne:** Alan, seviye ve kontenjanlı, süresi dolunca kapanan takım arkadaşı ilanı. **Neden:** Ortak değerlere sahip güvenilir çalışma arkadaşı bulmayı kolaylaştırır. **Tablo/ekran:** `ekip_ilanlari`, `ekip_basvurular`; `js/sayfalar.js` (`E.is.nesret`), `js/ekranlar.js` (`E.kelamKart`). **Emek:** büyük.
8. **Çevrimdışı Suffe arşivi:** **Ne:** Seçilen dersleri cihaza indirip internetsiz okuma, bağlantı gelince `ders_ilerlet` eşitleme. **Neden:** `E.yerel('suffe')` yalnız listeyi saklıyor; `E.dersSayfa` çevrimdışı açılmıyor. **Tablo/ekran:** Yeni tablo gerekmez; `js/cekirdek.js`, `js/sayfalar.js` (`E.dersSayfa`), `js/ekranlar.js` (`EKRAN.suffe`). **Emek:** küçük.

## 6. Kod sağlığı

1. **Büyük dosyalar ve dağınık Suffe:** `js/sayfalar.js` (1054 satır), `js/ekranlar.js` (842), `js/hareket.js` (839), `js/baslat.js` (754) ve `css/app.css` (1608) tek `window.E` altında aşırı sorumluluk taşıyor; `js/suffe.js` yok, Suffe `ekranlar.js` ile `sayfalar.js` arasında bölünmüş. Özellik bazlı ayrılmalı.
2. **CSS ezme ve ölü kurallar (`css/app.css`, `css/premium.css`):** `premium.css` temel bileşenleri (`.kart`, `.ust`, `.alt`, `.anahtar`, `.bl-on`, `.emn`) yeniden yazıyor; `app.css` içinde `@keyframes don` üç kez tekrarlanmış, `.nesir .onizleme` ve `.alt-satir .heybe` ölü kalmış.
3. **Tekrarlı sohbet ve medya kodları (`js/sohbet.js`, `js/oda.js`, `js/cekirdek.js`, `js/ekranlar.js`):** `sohbetSayfa` ve `odaSayfa` eski mesaj çekme, `kopuk` birleştirme ve kuyruk dinlemeyi tekrarlıyor; `sohbet.js` içinde ikinci `yerel()` işlevi var; `E.is.heybe` ölü `.alt-satir .heybe` arıyor; `E.gorselHazirla`/`E.dosyaSec` ile `sayfalar.js` akışı çiftlenmiş.
4. **Küresel durum, sızıntı ve güvenlik notu (`js/sohbet.js`, `js/oda.js`, `js/ekranlar.js`, `js/cekirdek.js`):** `E.sohbetKaydir` içindeki `ResizeObserver` kapanışta `disconnect()` edilmiyor; `oda.js` tek küresel `E._istisareDinle` kullanıyor; DOM üzerindeki `_imza`, `_m`, `_yay` bakımı zorlaştırıyor. Ayrıca `js/cekirdek.js`, `js/ekranlar.js`, `js/sayfalar.js` ve `js/sohbet.js` için güvenlik notu var.
5. **Test eksikliği:** Derleme, linter ve test yok; `E.kuyruk`, `E.kelamListe`, `E.yerel`, `baslat.js` OTP akışı ve RPC sözleşmeleri için birim testleri yazılmalı.

## 7. Senin önceliğin

1. **`js/cekirdek.js`, `js/ekranlar.js`, `js/sayfalar.js` ve `js/sohbet.js` güvenlik notlarını kapatmak:** Depo herkese açık olduğundan kapalı test büyümeden güvenlik sağlamlaştırması ilk sıradadır.
2. **Eski WebView ve erişilebilirlik kırılmalarını gidermek (`index.html`, `css/premium.css`, `js/ekranlar.js`, `js/cekirdek.js`):** Yakınlaştırma kilidini açmak, `:has()` bağımlılığını kaldırmak ve `aria-*` rollerini eklemek düşük/eski cihazlarda kırılmayı önler.
3. **İlk kullanım takılmalarını çözmek (`E.is.nesret`, `E.kelamKart`, `baslat.js`):** Kategori seçimi, görünür Heybe düğmesi, tutarlı şifre kuralı ve kavram ipuçları yeni üyelerin ilk oturumda takılmasını engeller.
4. **Yüksek getirili hız işlerini yapmak (`E.kelamListe`, `E.yerel`, `@font-face`, `E.cikartma`):** Küçük emekle en sık kullanılan Şûra ve Mesajlar ekranlarında akıcılık hissedilir biçimde artar.
5. **Suffe'yi `js/suffe.js` olarak ayırıp kod bloğu ile çevrimdışı okuma eklemek:** Topluluğun yazılım ve siber güvenlik odaklı günlük ihtiyacını karşılarken kod tabanını modülerleştirmeye başlatır.
