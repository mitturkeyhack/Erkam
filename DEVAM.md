# ERKAM — Devam Notu (17 Aralık 2026)

Bu dosya, Claude ile yapılan çalışmanın son durumunu özetler. Antigravity'de (ya da başka bir asistanla) kaldığın yerden devam etmek için önce bunu oku.

> Bu depo herkese açık. Bu dosyaya şifre, API anahtarı, testçi e-postaları veya telefon numarası yazma.

---

## 1. Google Play — kapalı test durumu

- **Uygulama:** ERKAM — paket adı `com.mitturkeyhack.erkam`
- **Geliştirici hesabı:** ERKAM YAZILIM (Play Console'a `erkamsocialmedya` hesabıyla girilir)
- **Kanal:** Kapalı test — Alpha (son sürüm 41 / 0.1.41)
- **Test linki:** https://play.google.com/apps/testing/com.mitturkeyhack.erkam
- **Testçi yönetimi:** Kanal "Google Grupları" yöntemiyle çalışıyor. Ekli gruplar:
  - `erkam-testcler@googlegroups.com` (kendi grubumuz)
  - `erkam-imece@googlegroups.com`
  - `developers-community-official@googlegroups.com`
  - `tester-grubu@googlegroups.com` (WhatsApp "12 User 14 days" test grubunun ortak grubu, 17 Ara'da eklendi ve onaylandı)
- **Önemli:** Play Console bir kanalda ya e-posta listesi ya Google Grubu kullanır, ikisi birden olmaz. Yeni testçi eklemek için kişiyi `erkam-testcler` grubuna ekle; kanaldaki ayarı değiştirme.

### Üretime geçiş şartları (12 testçi / 14 gün)
- ✅ Kapalı test sürümü yayında
- ✅ En az 12 testçi kayıtlı — **17 Aralık 2026'da tamamlandı**
- ⏳ 12 testçiyle 14 gün kesintisiz test — sayaç 17 Aralık'ta başladı. Sayı 12'nin altına düşmezse **en erken ~31 Aralık 2026** "Üretime başvur" butonu açılır.

### 14 gün boyunca yapılacaklar
1. Testçi sayısını koru: WhatsApp grubuna haftada bir "uygulamayı silmeyin, arada açın" hatırlatması.
2. Testçilerden gelen her yorumu ve hatayı not al (başvuruda sorulacak).
3. Bu süre içinde kapalı teste **1-2 güncelleme** yükle (geri bildirimle geliştirildiğinin en iyi kanıtı).
4. Play Console > "Test geri bildirimleri" bölümünü takip et.
5. İndirme istatistikleri (cihaz edinme / ilk açılış) 17 Ara'da henüz boştu; Google 1-2 gün gecikmeyle gösteriyor.

### Üretim başvurusunda sorulanlar (yazılı anket, dosya yüklenmez)
- Testçileri nasıl buldun? → Türk Android tester grubu üzerinden karşılıklı test.
- Testçiler uygulamayı nasıl kullandı, hangi özellikleri denedi?
- Ne geri bildirim aldın, neleri değiştirdin?
- Uygulama yayına hazır mı?
Testçilerin uygulamaya kayıt olması zorunlu değil; ama birkaç kişinin hesap açıp kelam paylaşması başvuruyu güçlendirir.

---

## 2. Google Grubu — ERKAM TESTCİLER (`erkam-testcler`)

- 17 Ara'da test grubundaki 32 e-posta gruba eklendi (Google tek seferde en fazla 10 kişi ekletiyor, her turda captcha istiyor).
- Durum: **34 üye**, **2 bekleyen davet** (bu iki kişi Google'dan gelen daveti kabul etmeli).
- Grup yönetimi: groups.google.com → ERKAM TESTCİLER → İnsanlar → Üyeler / Bekleyen üyeler.

---

## 3. Supabase

- **Proje:** `erkam` (id `xzbprcsiwaoxcmzklayu`, bölge eu-central-1) — durum: aktif ve sağlıklı.
- Web sitesi için ayrı proje: `erkam-web` (İmece). Karıştırma.
- **Ücretsiz plan uyarısı:** 7 gün kimse kullanmazsa proje uykuya alınır. Uygulama "bağlanamıyor" derse Supabase panelinden **Restore**. Veriler silinmez.
- **Hesaplar (17 Ara):** 7 kayıtlı hesap (resmî @erkam yönetim hesabı + test/aile hesapları + 2 yeni testçi).
- **17 Ara'da yapılan temizlik:**
  - Tüm mesajlar silindi (`mesajlar` ve `oda_mesajlari` boş). Grup odası ve üyeleri duruyor.
  - Şûra sıfırlandı: tüm eski kelamlar (ve bağlı tasdik/heybe/görenler) silindi. @erkam hesabından yeni bir **hoş geldin / tanıtım kelamı** paylaşıldı ve profilde öne çıkarıldı (`profiller.seckin`).

### Güvenlik taramasındaki uyarılar (acil değil, sıkılaştırılabilir)
- 7 `SECURITY DEFINER` fonksiyon giriş yapmamış kişilerce (`anon`) çağrılabiliyor: `firebase_ayar`, `istisare_gorebilir`, `istisare_json`, `istisare_kelam`, `kunye_musait`, `oda_kanal_izni`, `oda_mesaj_json`. Gerçekten herkese açık olması gerekmeyenlerin `anon` yetkisi kaldırılabilir (`kunye_musait` kayıt ekranında gerekli olabilir, kontrol et).
- 12 tabloda RLS açık ama politika yok (bunlar zaten sadece fonksiyonlar üzerinden erişiliyorsa sorun değil).
- Sızdırılmış şifre koruması (HaveIBeenPwned) kapalı — Auth ayarlarından açılabilir.

---

## 4. Misafir girişi ve açılış sayacı (17 Ara 2026 — KODLANDI)

Tasarım (onaylı): https://claude.ai/artifact/E5YJ9TBKwL3WPnPiw2hHST — 4 ekran: Giriş, Misafir Şûra, "Yoldaş ol" yaprağı, Yönetim › Açılışlar.

### Yapılanlar (uygulama, `app/src/main/assets/www/`)
- `js/misafir.js` (YENİ): misafir modu + açılış sayacı.
  - `E.misafirAc()` / `E.misafirKapat()`; misafirken `E.ben = null`, `E.misafir = true`.
  - Misafir yalnızca Şûra ve Suffe sekmelerini, Suffe çiplerini ve ders okumayı kullanabilir. Diğer HER `data-is` tıklaması (tasdik, cevap, nakil, kelam aç, yoldaş, mühür, menü, arama, Neşret, Mesajlar, Katıl) yakalanır ve **"Yoldaş ol"** yaprağı açılır (`E.yoldasOl()`).
  - Yaprakta "Meclise Katıl" → kayıt ekranı, "Meclise Gir" → giriş ekranı (`E.girisGoster`).
  - `E.cihazKodu()`: localStorage'da `erkam_cihaz` (rastgele UUID). `E.acilisKaydet()`: her açılışta ve girişten sonra `acilis_kaydet` RPC'si; hata uygulamayı durdurmaz.
- `js/baslat.js`: giriş ekranına "ya da" + **Misafir olarak gez** butonu; `E.girisGoster(mod)`; girişte misafir modu kapanır; açılış kaydı çağrıları.
- `js/ekranlar.js`: misafirken üst çubukta zil yerine **Katıl**, Şûra'da misafir şeridi, alt menüde Neşret gri, Profil yerine Katıl; Şûra `misafir_sura`, Suffe `misafir_suffe` ile yüklenir. `E.kelamListe` artık `arg.rpc` alabiliyor.
- `js/sayfalar.js`: misafir ders sayfası `misafir_ders` kullanır, ilerleme kaydetmez.
- `js/yonetim.js`: Yönetim Merkezi'ne **Açılışlar** sekmesi (Bugün / 7 gün / 30 gün; açan cihaz, misafir, yoldaş, misafirden yoldaşa oran, 7 günlük grafik, son açılışlar).
- `js/hesap.js`: `E.buCihaz` ve `E.modelAdi` dışarı açıldı.
- `css/app.css`: sonuna misafir ve Açılışlar stilleri eklendi.

### Sunucu: `supabase/migrations/019_misafir_acilis.sql`
- Tablo `acilislar` (cihaz kodu, varsa kullanıcı, marka/model/android/sürüm, zaman). RLS açık, politika yok; 90 günden eski kayıtlar silinir.
- RPC'ler: `acilis_kaydet` (anon+authenticated, aynı cihaz 10 dk'da bir), `misafir_sura`, `misafir_suffe`, `misafir_ders` (anon; yalnız herkese açık hesapların ana kelamları ve yayındaki dersler), `yonetim_acilislar` (yalnız yönetim).
- ⚠️ **DURUM: Henüz Supabase'e UYGULANMADI.** Claude'un otomatik modu veritabanı değişikliğini engelledi. Uygulamak için: Supabase paneli → `erkam` projesi → SQL Editor → `019_misafir_acilis.sql` içeriğini yapıştır → Run. Uygulanmadan misafir Şûra'sı "hata" gösterir, sayaç yazmaz (uygulamanın geri kalanı etkilenmez).

### Kalan işler
- [ ] Migration 019'u Supabase'e uygula (yukarıda).
- [ ] APK'yı emülatörde dene: giriş → Misafir olarak gez → Şûra/Suffe okunuyor mu, tasdik/neşret/mesaj "Yoldaş ol" açıyor mu, Meclise Katıl kayıt ekranına gidiyor mu; yönetim hesabıyla Yönetim › Açılışlar dolu mu.
- [ ] `ci/deneme.js`'e misafir akışı adımı eklenebilir.
- [ ] Play Console › Uygulama içeriği › **Veri güvenliği** formu: "Uygulama etkinliği" ve "Cihaz veya diğer kimlikler" (amaç: analiz) eklenmeli; `docs/gizlilik` ve `docs/kvkk` metinlerine açılış sayacı cümlesi eklenmeli.

## 5. Hatırlatmalar
- APK, GitHub Releases'tan doğrudan indirme linkiyle verilir (Actions zip değil).
- Yeni sürümü vermeden önce emülatörde açıp dene.
- Testçi grubu: Pazartesi, Çarşamba, Cuma günleri test edilen uygulamaların ekran görüntüleri SS grubuna atılmalı (grup kuralı).
